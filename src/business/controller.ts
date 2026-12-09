import jwt from 'jsonwebtoken';

import {Request, Response} from 'express';
import {
    getBusinessByEmail,
    getBusinessInvitationsByBusinessId,
    postBusiness,
    postBusinessInvitation,
    selectAnalytics,
    selectCompareIds,
    demoteActiveInvitations,
    gatherUsers,
    gatherCampaigns,
    getUserBeenInvited,
    getEligibleGroupsForUser,
    createBusinessInvitationRecipient,
    isUserWithinInvitationRadius, getPushSlotRecipients, cancelBusinessInvitation, getBusinessPaymentStatus,
    updateBusinessStripeCustomerId, getBusinessBySosFilingNumber, getBusinessTypeById, getBusinessTypes,
    postBusinessInvitationForReview, editBusinessInvitation, getBusinessGateState, acceptBusinessTerms
} from "./repository";
import {encryptPassword} from "../auth/controller";
import {
    Analytics,
    Business, CampaignMatch, DbAnalytics, groupAnalyticsByInvitation,
    mapDbBusinessInvitationToBusinessInvitation, mapDbBusinessTypeToBusinessType,
    mapRequestBodyToBusinessInvitation, mapToAnalytics
} from "./types";
import {sendPushNotification} from "../notifications";
import {BusinessPaymentStatus} from "../common/enums/businessPaymentStatus";
import {selectOpenInvoiceForBusiness} from "../billing/repository";
import {mapBusinessInvoiceFromDb} from "../billing/types";
import {createSetupCheckoutSession, createStripeCustomer} from "../billing/stripe";
import {BUSINESS_TERMS_VERSION} from "../common/constants/BusinessTerms";
import {calculateAge} from "../common/utils/age";
import {CONTENT_REJECTED_CODE, findProfanity} from "../common/utils/profanity";
import {NOT_APPROVED_CODE, TERMS_OUTDATED_CODE} from "../common/constants/BusinessGateCodes";

const ALLOWED_MIN_AGES = [18, 21];
const MAX_REVIEW_EXPLANATION_LENGTH = 1000;

export const generateBusinessAccessToken = (businessId: number, contactEmail: string) =>
    jwt.sign({ type: 'business', businessId, contactEmail }, process.env.HASH_SECRET as string, { expiresIn: '24h' });

export const verifyBusinessAccessToken = (accessToken: string) => {
    try {
        const decoded = jwt.verify(accessToken, process.env.HASH_SECRET as string) as any;

        if (decoded.type !== 'business') {
            return null;
        }

        return decoded as { type: 'business', businessId: number, contactEmail: string };
    } catch (err) {
        console.log('verify error:', err);
        return null;
    }
}

export const signupBusiness = async (req: Request, res: Response) => {
    try {
        const {name, legalName, sosFilingNumber, businessTypeId, minAge, termsAccepted, contactEmail, contactPhone, password} = req.body as Business;

        if (!termsAccepted) {
            return res.status(400).json({success: false, message: 'The terms of service must be accepted'});
        }

        const normalizedLegalName = legalName?.trim();
        const normalizedFilingNumber = sosFilingNumber?.trim().toUpperCase();

        if (!normalizedLegalName || !normalizedFilingNumber) {
            return res.status(400).json({success: false, message: 'Legal business name and Secretary of State filing number are required'});
        }

        if (!Number.isInteger(businessTypeId)) {
            return res.status(400).json({success: false, message: 'A valid business type is required'});
        }

        const businessType = await getBusinessTypeById(businessTypeId);

        if (!businessType) {
            return res.status(400).json({success: false, message: 'A valid business type is required'});
        }

        const requestedMinAge = minAge ?? null;

        if (requestedMinAge !== null && !ALLOWED_MIN_AGES.includes(requestedMinAge)) {
            return res.status(400).json({success: false, message: 'Minimum age must be 18 or 21'});
        }

        const typeMinAge: number | null = businessType.default_min_age;

        if (typeMinAge !== null && (requestedMinAge === null || requestedMinAge < typeMinAge)) {
            return res.status(400).json({success: false, message: `This business type requires an age restriction of at least ${typeMinAge}`});
        }

        const existing = await getBusinessByEmail(contactEmail);

        if (existing) {
            return res.status(409).json({success: false, message: 'A business with this email already exists'});
        }

        const existingFiling = await getBusinessBySosFilingNumber(normalizedFilingNumber);

        if (existingFiling) {
            return res.status(409).json({success: false, message: 'A business with this filing number already exists'});
        }

        const passwordHash = encryptPassword(password);

        const business = await postBusiness({
            name,
            legalName: normalizedLegalName,
            sosFilingNumber: normalizedFilingNumber,
            businessTypeId,
            minAge: requestedMinAge,
            contactEmail,
            contactPhone: contactPhone ?? null,
            passwordHash,
            termsVersion: BUSINESS_TERMS_VERSION
        });

        const stripeCustomer = await createStripeCustomer(name, contactEmail);
        await updateBusinessStripeCustomerId(business.id, stripeCustomer.id);

        const frontendUrl = process.env.FRONTEND_URL as string;
        const checkoutSession = await createSetupCheckoutSession(stripeCustomer.id, frontendUrl, frontendUrl);

        const accessToken = generateBusinessAccessToken(business.id, business.contact_email);

        res.status(201).json({
            success: true,
            response: business,
            accessToken,
            checkoutUrl: checkoutSession.url
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const loginBusiness = async (req: Request, res: Response) => {
    try {
        const {contactEmail, password} = req.body;

        const business = await getBusinessByEmail(contactEmail);

        if (!business) {
            return res.status(401).json({success: false, message: 'Invalid email or password'});
        }

        const passwordHash = encryptPassword(password);

        if (passwordHash !== business.password_hash) {
            return res.status(401).json({success: false, message: 'Invalid email or password'});
        }

        const accessToken = generateBusinessAccessToken(business.id, business.contact_email);

        res.status(200).json({
            success: true,
            response: {
                id: business.id,
                name: business.name,
                businessTypeId: business.business_type_id,
                minAge: business.min_age,
                contactEmail: business.contact_email,
                contactPhone: business.contact_phone
            },
            accessToken
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

const findCampaignGateFailure = async (businessId: number) => {
    const gateState = await getBusinessGateState(businessId);

    if (!gateState || !gateState.verified) {
        return {
            status: 403,
            body: {
                success: false,
                error: 'Your business has not been approved yet. You will be able to create campaigns once verification is complete.',
                code: NOT_APPROVED_CODE
            }
        };
    }

    if (gateState.termsVersion !== BUSINESS_TERMS_VERSION) {
        return {
            status: 403,
            body: {
                success: false,
                error: 'Our terms of service have changed. Please review and accept the updated terms to continue.',
                code: TERMS_OUTDATED_CODE
            }
        };
    }

    return null;
}

export const createInvitation = async (req: Request, res: Response) => {
    try {
        const businessId = res.locals.businessId;
        const paymentStatus = await getBusinessPaymentStatus(businessId);

        if (paymentStatus === BusinessPaymentStatus.blocked) {
            const openInvoice = await selectOpenInvoiceForBusiness(businessId);

            res.status(402).json({
                success: false,
                error: 'Account is blocked pending payment. Please resolve your account balance to create new campaigns.',
                invoiceId: openInvoice?.id ?? null,
                hostedInvoiceUrl: openInvoice?.hosted_invoice_url ?? null
            });
            return;
        }

        const gateFailure = await findCampaignGateFailure(businessId);

        if (gateFailure) {
            res.status(gateFailure.status).json(gateFailure.body);
            return;
        }

        const businessInvitation = mapRequestBodyToBusinessInvitation(businessId, req.body);

        const findings = findProfanity({
            name: req.body.name,
            description: req.body.description
        });

        if (findings.length === 0) {
            const [invitation] = await postBusinessInvitation(businessInvitation);

            res.status(201).json({
                success: true,
                response: mapDbBusinessInvitationToBusinessInvitation(invitation)
            });
            return;
        }

        console.warn(JSON.stringify({
            severity: 'WARNING',
            message: 'content_rejected',
            businessId,
            findings
        }));

        const explanation = typeof req.body.contentReviewExplanation === 'string'
            ? req.body.contentReviewExplanation.trim()
            : '';

        if (!explanation) {
            res.status(400).json({
                success: false,
                error: 'Your campaign contains language that is not allowed. Please revise it and try again.',
                code: CONTENT_REJECTED_CODE,
                fields: findings.map(finding => finding.field)
            });
            return;
        }

        if (explanation.length > MAX_REVIEW_EXPLANATION_LENGTH) {
            res.status(400).json({
                success: false,
                error: `Explanation must be ${MAX_REVIEW_EXPLANATION_LENGTH} characters or fewer`
            });
            return;
        }

        const [invitation] = await postBusinessInvitationForReview(businessInvitation, explanation);

        console.warn(JSON.stringify({
            severity: 'NOTICE',
            message: 'content_review_requested',
            businessId,
            invitationId: invitation.id,
            contentReviewId: invitation.content_review_id
        }));

        res.status(201).json({
            success: true,
            response: mapDbBusinessInvitationToBusinessInvitation(invitation)
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const listBusinessTypes = async (_: Request, res: Response) => {
    try {
        const types = await getBusinessTypes();

        res.status(200).json({
            success: true,
            response: types.map(mapDbBusinessTypeToBusinessType)
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const listInvitations = async (req: Request, res: Response) => {
    try {
        const businessId = res.locals.businessId;
        const status = req.query.status ? Number(req.query.status) : undefined;

        const invitations = await getBusinessInvitationsByBusinessId(businessId, status);

        res.status(200).json({
            success: true,
            response: invitations.map(mapDbBusinessInvitationToBusinessInvitation)
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const getAnalytics = async (req: Request, res: Response) => {
    try {
        const { invitationId, timeframe } = req.query;

        if (!invitationId) {
            return res.status(400).json({
                success: false,
                error: 'Missing invitation ID'
            });
        }

        const currentRows = await selectAnalytics([Number(invitationId)]) as any as DbAnalytics[];

        if (currentRows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Invitation not found'
            });
        }

        let previous: Analytics[] = [];
        if (timeframe) {
            const previousIds = (await selectCompareIds(Number(invitationId), Number(timeframe))).map(({ id }) => id);
            const previousRows = await selectAnalytics(previousIds) as any as DbAnalytics[];
            previous = groupAnalyticsByInvitation(previousRows, previousIds).map(mapToAnalytics);
        }

        res.status(200).json({
            success: true,
            response: {
                current: mapToAnalytics(currentRows),
                previous
            }
        });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export const createInvitations = async () => {
    await demoteActiveInvitations();

    const users = await gatherUsers();
    const campaigns = await gatherCampaigns();

    const matchingCampaigns = new Map<number, CampaignMatch[]>();

    for (const user of users) {
        const currentMatches = matchingCampaigns.get(user.id) ?? [];
        const userAge = calculateAge(user.birthdate);

        for (const campaign of campaigns) {
            if (campaign.minAge !== null && userAge < campaign.minAge) continue;

            const alreadyBeenInvited = await getUserBeenInvited(campaign.id!, user.id);
            if (alreadyBeenInvited) continue;

            const groupCount = await getEligibleGroupsForUser(user.id, campaign);
            if (!groupCount) continue;

            const isDistanceEligible = await isUserWithinInvitationRadius(user.id, campaign.id!);
            if (!isDistanceEligible) continue;

            currentMatches.push({ id: campaign.id!, groupCount });
        }

        currentMatches.sort((a, b) => b.groupCount - a.groupCount);
        matchingCampaigns.set(user.id, currentMatches);
    }

    const sortedUsers = Array.from(matchingCampaigns).sort((a, b) => a[1].length - b[1].length);

    for (const [userId, matches] of sortedUsers) {
        if (!matches.length) continue;

        const topMatches = matches.slice(0, 3);
        for (const [index, match] of topMatches.entries()) {
            await createBusinessInvitationRecipient(match.id, userId, index + 1);
        }
    }

    const pushRecipients = await getPushSlotRecipients();

    for (const recipient of pushRecipients) {
        try {
            await sendPushNotification(
                recipient.expo_push_token,
                recipient.name,
                recipient.description,
                {invitationId: recipient.invitation_id}
            );
        } catch (err) {
            console.error('push send failed', err);
        }
    }
}

export const cancelInvitation = async (req: Request, res: Response) => {
    try {
        const {invitationId} = req.query;
        const businessId = res.locals.businessId;

        const updated = await cancelBusinessInvitation(Number(invitationId), businessId);

        if (!updated) {
            return res.status(404).json({ success: false, error: 'Invitation not found' });
        }

        res.status(200).json({ success: true });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export const getPaymentStatus = async (_: Request, res: Response) => {
    try {
        const businessId = res.locals.businessId;

        const [paymentStatus, gateState] = await Promise.all([
            getBusinessPaymentStatus(businessId),
            getBusinessGateState(businessId)
        ]);

        if (!gateState) {
            res.status(404).json({success: false, error: 'Business not found'});
            return;
        }

        res.status(200).json({
            success: true,
            response: {
                paymentStatus,
                approved: gateState.verified,
                termsCurrent: gateState.termsVersion === BUSINESS_TERMS_VERSION
            }
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const getOpenInvoice = async (_: Request, res: Response) => {
    try {
        const invoice = await selectOpenInvoiceForBusiness(res.locals.businessId);

        res.status(200).json({
            success: true,
            response: invoice ? mapBusinessInvoiceFromDb(invoice) : null
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const updateInvitation = async (req: Request, res: Response) => {
    try {
        const businessId = res.locals.businessId;
        const invitationId = Number(req.query.invitationId);

        if (!Number.isInteger(invitationId)) {
            res.status(400).json({success: false, error: 'A valid invitationId is required'});
            return;
        }

        const gateFailure = await findCampaignGateFailure(businessId);

        if (gateFailure) {
            res.status(gateFailure.status).json(gateFailure.body);
            return;
        }

        const businessInvitation = mapRequestBodyToBusinessInvitation(businessId, req.body);

        const findings = findProfanity({
            name: req.body.name,
            description: req.body.description
        });

        if (findings.length > 0) {
            console.warn(JSON.stringify({
                severity: 'WARNING',
                message: 'content_rejected',
                businessId,
                invitationId,
                findings
            }));
        }

        const explanation = typeof req.body.contentReviewExplanation === 'string'
            ? req.body.contentReviewExplanation.trim()
            : '';

        if (explanation.length > MAX_REVIEW_EXPLANATION_LENGTH) {
            res.status(400).json({
                success: false,
                error: `Explanation must be ${MAX_REVIEW_EXPLANATION_LENGTH} characters or fewer`
            });
            return;
        }

        const result = await editBusinessInvitation(
            invitationId,
            businessId,
            businessInvitation,
            findings.length > 0,
            explanation || null
        );

        if (result.outcome === 'not_found') {
            res.status(404).json({success: false, error: 'Invitation not found'});
            return;
        }

        if (result.outcome === 'not_editable') {
            res.status(409).json({success: false, error: 'Only invitations that have not started can be edited'});
            return;
        }

        if (result.outcome === 'explanation_required') {
            res.status(400).json({
                success: false,
                error: 'Your campaign contains language that is not allowed. Please revise it and try again.',
                code: CONTENT_REJECTED_CODE,
                fields: findings.map(finding => finding.field)
            });
            return;
        }

        if (result.reviewChange === 'created') {
            console.warn(JSON.stringify({
                severity: 'NOTICE',
                message: 'content_review_requested',
                businessId,
                invitationId,
                contentReviewId: result.invitation.content_review_id
            }));
        }

        res.status(200).json({
            success: true,
            response: mapDbBusinessInvitationToBusinessInvitation(result.invitation)
        });
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}

export const acceptTerms = async (_: Request, res: Response) => {
    try {
        await acceptBusinessTerms(res.locals.businessId, BUSINESS_TERMS_VERSION);

        res.status(200).json({success: true});
    } catch (err: any) {
        res.status(500).json({success: false, error: err.message});
    }
}
