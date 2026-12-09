import knex from 'knex';
import {
    BusinessInvitation, DbBusinessInvitation, DbBusinessType,
    mapBusinessInvitationToDbBusinessInvitation,
    mapDbBusinessInvitationToBusinessInvitation, MatchableCampaign,
    NewBusiness
} from "./types";
import {BusinessInvitationStatus} from "../common/enums/businessInvitationStatus";
import {getDateBy, Timeframe} from "../common/enums/timeframe";
import {DateTime} from "luxon";
import {RsvpStatus} from "../common/enums/rsvpStatus";
import {milesBetween} from "../common/utils/haversineCalculator";
import {BusinessInvitationResponse} from "../common/enums/businessInvitationResponse";
import {BusinessPaymentStatus} from "../common/enums/businessPaymentStatus";

const connection = require('../knexfile')[process.env.NODE_ENV || 'development'];

const database = knex(connection);

export const getBusinessByEmail = async (contactEmail: string) => {
    const [business] = await database
        .table('business')
        .select('*')
        .where('contact_email', contactEmail);

    return business;
}

export const getBusinessPaymentStatus = async (businessId: number): Promise<number | undefined> => {
    const row = await database('business')
        .where('id', businessId)
        .first('payment_status');

    return row?.payment_status;
}

export const getBusinessBySosFilingNumber = async (sosFilingNumber: string) => {
    return database
        .table('business')
        .where('sos_filing_number', sosFilingNumber)
        .first();
}

export const getBusinessTypes = async (): Promise<DbBusinessType[]> => {
    return database
        .table('business_type')
        .select('*')
        .orderBy('description');
}

export const getBusinessTypeById = async (id: number) => {
    return database
        .table('business_type')
        .where('id', id)
        .first();
}

export const postBusiness = async (business: NewBusiness) => {
    return database.transaction(async (trx) => {
        const [acceptance] = await trx('business_terms_acceptance')
            .insert({
                accepted: true,
                version: business.termsVersion
            })
            .returning('id');

        const [response] = await trx('business')
            .insert({
                name: business.name,
                legal_name: business.legalName,
                sos_filing_number: business.sosFilingNumber,
                business_type_id: business.businessTypeId,
                min_age: business.minAge,
                terms_acceptance_id: acceptance.id,
                contact_email: business.contactEmail,
                contact_phone: business.contactPhone,
                password_hash: business.passwordHash,
                payment_status: BusinessPaymentStatus.blocked
            })
            .returning([
                'id',
                'name',
                'legal_name',
                'sos_filing_number',
                'business_type_id',
                'min_age',
                'contact_email',
                'contact_phone',
                'average_cost',
                'verified',
                'stripe_customer_id'
            ]);

        return response;
    });
}

export const updateBusinessStripeCustomerId = async (businessId: number, stripeCustomerId: string) => {
    const [response] = await database
        .table('business')
        .where({id: businessId})
        .update({stripe_customer_id: stripeCustomerId})
        .returning(['id', 'stripe_customer_id']);

    return response;
}

export const getBusinessByStripeCustomerId = async (stripeCustomerId: string) => {
    return database
        .table('business')
        .where({stripe_customer_id: stripeCustomerId})
        .first();
}

export const postBusinessInvitation = async (invitation: BusinessInvitation) => {
    return database
        .table('business_invitation')
        .insert(mapBusinessInvitationToDbBusinessInvitation(invitation))
        .returning('*');
}

export const getBusinessInvitationsByBusinessId = async (businessId: number, status?: number) => {
    const query = database
        .table('business_invitation')
        .leftJoin('business_content_review', 'business_content_review.id', 'business_invitation.content_review_id')
        .select('business_invitation.*', 'business_content_review.rejection_reason')
        .where('business_invitation.business_id', businessId)
        .orderBy('business_invitation.id', 'desc');

    if (status) {
        query.andWhere('business_invitation.status', status);
    }

    return query;
}

export const activateStartingInvitations = async () => {
    return database
        .table('business_invitation')
        .where('status', BusinessInvitationStatus.draft)
        .whereNull('content_review_id')
        .andWhere('date_start', '<=', DateTime.now().toSQLDate())
        .update({ status: BusinessInvitationStatus.active });
}

export const completeEndingInvitations = async () => {
    return database
        .table('business_invitation')
        .where('status', BusinessInvitationStatus.active)
        .andWhere('date_end', '<', DateTime.now().toSQLDate())
        .update({ status: BusinessInvitationStatus.completed });
}

export const selectCompareIds = async (invitationId: number, timeframe: Timeframe) => {
    const query = database('business_invitation as i')
        .select('id')
        .where('i.id', '<>', invitationId);

    if ([Timeframe.Last6Months, Timeframe.LastYear, Timeframe.AllTime].includes(timeframe)) {
        query
            .andWhere('i.date_end', '>', getDateBy(timeframe))
            .andWhere('i.date_start', '<=', DateTime.now().toSQLDate());
    } else if (Timeframe.JustPrevious === timeframe) {
        query.orderBy('i.date_end').limit(1);
    } else if (Timeframe.Last5Campaigns === timeframe) {
        query.orderBy('i.date_end').limit(5);
    }

    return query;
}

export const selectAnalytics = async (invitationIds: number[]) => {
    return database('business_invitation as bi')
        .leftJoin('business_invitation_recipient as r', 'r.business_invitation_id', 'bi.id')
        .leftJoin('event as e', function () {
            this.on('e.business_invitation_id', '=', 'r.business_invitation_id')
                .andOn('e.group_id', '=', 'r.group_id');
        })
        .leftJoin('event_invitation as i', function () {
            this.on('i.event_id', '=', 'e.id').andOn('i.rsvp_status', '=', database.raw(RsvpStatus.accepted));
        })
        .select('bi.id as business_invitation_id', 'bi.name', 'r.as_push_notification', 'r.response')
        .countDistinct('r.id as count')
        .countDistinct('i.id as rsvpsAccepted')
        .whereIn('bi.id', invitationIds)
        .groupBy('bi.id', 'bi.name', 'r.as_push_notification', 'r.response')
        .orderBy(['bi.id', 'r.as_push_notification', 'r.response']);
}

export const zipCodeExists = async (zipCode: string) => {
    return database('zip_code')
        .where('zip_code', zipCode);
}

export const getZipCodeLatLng = async (zipCode: string) => {
    return database('zip_code')
        .where('zip_code', zipCode)
        .select('latitude', 'longitude')
        .first();
}

export const isUserWithinInvitationRadius = async (
    userId: number,
    invitationId: number
) => {
    const user = await database('user')
        .join('zip_code', 'zip_code.zip_code', 'user.zip_code')
        .select('zip_code.latitude', 'zip_code.longitude')
        .where('user.id', userId)
        .first();

    if (!user) {
        return false;
    }

    const invitation = await database('business_invitation')
        .select('location_lat', 'location_lng', 'location_radius_miles')
        .where('id', invitationId)
        .first();

    const distance = milesBetween(
        user.latitude,
        user.longitude,
        invitation.location_lat,
        invitation.location_lng
    );

    return distance <= invitation.location_radius_miles;
}

export const demoteActiveInvitations = async () => {
    await database('business_invitation_recipient')
        .where('response', BusinessInvitationResponse.Pending)
        .whereIn('slot_position', [3, 4, 5])
        .update({ response: BusinessInvitationResponse.Declined, slot_position: 0 });

    await database('business_invitation_recipient')
        .where('slot_position', 2)
        .update({ slot_position: 5 });

    await database('business_invitation_recipient')
        .where('slot_position', 1)
        .update({ slot_position: 4 });
}

export const gatherUsers = async (): Promise<{ id: number, birthdate: Date | string }[]> => {
    return database('user')
        .select('id', 'birthdate');
}

export const gatherCampaigns = async (): Promise<MatchableCampaign[]> => {
    const today = new Date();
    const rows = await database('business_invitation')
        .join('business', 'business.id', 'business_invitation.business_id')
        .where('business_invitation.date_start', '<=', today)
        .andWhere('business_invitation.date_end', '>=', today)
        .andWhere('business_invitation.status', BusinessInvitationStatus.active)
        .andWhere('business.payment_status', BusinessPaymentStatus.goodStanding)
        .andWhere('business.verified', true)
        .whereNull('business_invitation.content_review_id')
        .orderBy('business_invitation.id')
        .select('business_invitation.*', 'business.min_age');
    return rows.map((row) => ({
        ...mapDbBusinessInvitationToBusinessInvitation(row),
        minAge: row.min_age
    }));
}

export const getUserBeenInvited = async (campaignId: number, userId: number): Promise<boolean> => {
    const result = await database.raw(
        `select exists (
            select id from business_invitation_recipient
            where business_invitation_id = ? and user_id = ?
        ) as "alreadyBeenInvited"`,
        [campaignId, userId]
    );
    return result.rows[0].alreadyBeenInvited;
}

export const getEligibleGroupsForUser = async (userId: number, campaign: BusinessInvitation): Promise<number> => {
    const query = database('group as g')
        .leftJoin('group_user as gu', 'g.id', 'gu.group_id')
        .where('gu.user_id', userId)
        .whereIn('gu.role', [2, 3, 4])
        .whereRaw(
            '(select count(inner_gu.id) from group_user as inner_gu where inner_gu.group_id = g.id) >= ?',
            [campaign.groupSizeMin]
        );

    if (campaign.groupSizeMax !== null) {
        query.whereRaw(
            '(select count(inner_gu.id) from group_user as inner_gu where inner_gu.group_id = g.id) <= ?',
            [campaign.groupSizeMax]
        );
    }

    const result = await query.count('g.id as count').first();
    return Number(result?.count ?? 0);
}

export const createBusinessInvitationRecipient = async (
    businessInvitationId: number,
    userId: number,
    slotPosition: number
): Promise<void> => {
    await database('business_invitation_recipient').insert({
        business_invitation_id: businessInvitationId,
        user_id: userId,
        slot_position: slotPosition
    });
}

export const onEventCreatedFromInvitation = async (userId: number, businessInvitationId: number) => {
    const recipient = await database('business_invitation_recipient')
        .where({ user_id: userId, business_invitation_id: businessInvitationId })
        .select('slot_position')
        .first();

    await database('business_invitation_recipient')
        .where({ user_id: userId, business_invitation_id: businessInvitationId })
        .update({
            as_push_notification: recipient.slot_position === 1,
            response: BusinessInvitationResponse.Accepted
        });
}

export const getPushSlotRecipients = async () => {
    return database('business_invitation_recipient as r')
        .join('user as u', 'u.id', 'r.user_id')
        .join('business_invitation as b', 'b.id', 'r.business_invitation_id')
        .where('r.slot_position', 1)
        .whereNotNull('u.expo_push_token')
        .select(
            'u.expo_push_token',
            'b.id as invitation_id',
            'b.name',
            'b.description'
        );
}

export const cancelBusinessInvitation = async (invitationId: number, businessId: number): Promise<number> => {
    return database('business_invitation')
        .where({ id: invitationId, business_id: businessId })
        .update({ status: BusinessInvitationStatus.cancelled });
}

export const postBusinessInvitationForReview = async (invitation: BusinessInvitation, explanation: string) => {
    return database.transaction(async (trx) => {
        const [review] = await trx
            .table('business_content_review')
            .insert({business_id: invitation.businessId, explanation})
            .returning('*');

        return trx
            .table('business_invitation')
            .insert({
                ...mapBusinessInvitationToDbBusinessInvitation(invitation),
                content_review_id: review.id
            })
            .returning('*');
    });
}

export type EditBusinessInvitationResult =
    | {outcome: 'not_found'}
    | {outcome: 'not_editable'}
    | {outcome: 'explanation_required'}
    | {outcome: 'updated'; invitation: DbBusinessInvitation; reviewChange: 'none' | 'created' | 'kept' | 'cleared'};

const editableStatuses = [BusinessInvitationStatus.draft, BusinessInvitationStatus.rejected];

export const editBusinessInvitation = async (
    invitationId: number,
    businessId: number,
    invitation: BusinessInvitation,
    flagged: boolean,
    explanation: string | null
): Promise<EditBusinessInvitationResult> => {
    return database.transaction(async (trx): Promise<EditBusinessInvitationResult> => {
        const existing = await trx
            .table('business_invitation')
            .where({id: invitationId, business_id: businessId})
            .forUpdate()
            .first();

        if (!existing) {
            return {outcome: 'not_found'};
        }

        if (!editableStatuses.includes(existing.status)) {
            return {outcome: 'not_editable'};
        }

        const wasRejected = existing.status === BusinessInvitationStatus.rejected;
        const previousReviewId: number | null = existing.content_review_id;
        let contentReviewId: number | null = previousReviewId;
        let reviewChange: 'none' | 'created' | 'kept' | 'cleared' = 'none';

        if (!flagged) {
            contentReviewId = null;
            reviewChange = previousReviewId !== null ? 'cleared' : 'none';
        } else if (previousReviewId !== null && !wasRejected) {
            reviewChange = 'kept';
        } else {
            if (!explanation) {
                return {outcome: 'explanation_required'};
            }

            const [review] = await trx
                .table('business_content_review')
                .insert({business_id: businessId, explanation})
                .returning('*');

            contentReviewId = review.id;
            reviewChange = 'created';
        }

        const fields = mapBusinessInvitationToDbBusinessInvitation(invitation);

        const [updated] = await trx
            .table('business_invitation')
            .where({id: invitationId, business_id: businessId})
            .update({
                name: fields.name,
                description: fields.description,
                group_size_min: fields.group_size_min,
                group_size_max: fields.group_size_max,
                location_radius_miles: fields.location_radius_miles,
                location_lat: fields.location_lat,
                location_lng: fields.location_lng,
                location_address: fields.location_address,
                date_start: fields.date_start,
                date_end: fields.date_end,
                content_review_id: contentReviewId,
                status: BusinessInvitationStatus.draft,
                updated_at: trx.fn.now()
            })
            .returning('*');

        if (previousReviewId !== null && contentReviewId !== previousReviewId) {
            await trx.table('business_content_review').where({id: previousReviewId}).del();
        }

        return {outcome: 'updated', invitation: updated, reviewChange};
    });
}

export const getBusinessGateState = async (businessId: number) => {
    const row = await database('business')
        .leftJoin('business_terms_acceptance', 'business.terms_acceptance_id', 'business_terms_acceptance.id')
        .where('business.id', businessId)
        .first('business.verified', 'business_terms_acceptance.version as terms_version');

    if (!row) {
        return undefined;
    }

    return {
        verified: Boolean(row.verified),
        termsVersion: (row.terms_version ?? null) as string | null
    };
}

export const acceptBusinessTerms = async (businessId: number, version: string) => {
    await database.transaction(async (trx) => {
        const [acceptance] = await trx('business_terms_acceptance')
            .insert({
                accepted: true,
                version
            })
            .returning('id');

        await trx('business')
            .where('id', businessId)
            .update({terms_acceptance_id: acceptance.id});
    });
}
