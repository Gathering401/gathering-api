import knex from 'knex';
import {BusinessInvitationStatus} from '../src/common/enums/businessInvitationStatus';
import {findProfanity} from '../src/common/utils/profanity';
import {sendContentRejectedEmail} from '../src/email';

const connection = require('../knexfile')[process.env.NODE_ENV || 'development'];

const database = knex(connection);

const MAX_REASON_LENGTH = 1000;

const printUsage = () => {
    console.log('Usage:');
    console.log('  npx ts-node scripts/reviewContent.ts list');
    console.log('  npx ts-node scripts/reviewContent.ts approve <reviewId>');
    console.log('  npx ts-node scripts/reviewContent.ts reject <reviewId> "<reason>"');
}

const listPendingReviews = async () => {
    const rows = await database('business_content_review as r')
        .join('business as b', 'b.id', 'r.business_id')
        .join('business_invitation as i', 'i.content_review_id', 'r.id')
        .whereNot('i.status', BusinessInvitationStatus.rejected)
        .select(
            'r.id as review_id',
            'r.explanation',
            'r.created_at',
            'b.name as business_name',
            'b.contact_email',
            'i.id as invitation_id',
            'i.name as invitation_name',
            'i.description as invitation_description'
        )
        .orderBy('r.id');

    if (rows.length === 0) {
        console.log('No pending content reviews.');
        return;
    }

    for (const row of rows) {
        const findings = findProfanity({
            name: row.invitation_name,
            description: row.invitation_description
        });

        const flagged = findings.length > 0
            ? findings
                .map(finding => `${finding.field}: ${finding.matches.map((match: string) => `"${match}"`).join(', ')}`)
                .join('; ')
            : 'nothing flagged by the current filter';

        console.log('----------------------------------------');
        console.log(`Review ${row.review_id} (requested ${new Date(row.created_at).toISOString()})`);
        console.log(`Business: ${row.business_name} <${row.contact_email}>`);
        console.log(`Campaign ${row.invitation_id}: ${row.invitation_name}`);
        console.log(`Description: ${row.invitation_description}`);
        console.log(`Flagged: ${flagged}`);
        console.log(`Business explanation: ${row.explanation}`);
    }

    console.log('----------------------------------------');
}

const approveReview = async (reviewId: number) => {
    await database.transaction(async (trx) => {
        const invitation = await trx('business_invitation')
            .where('content_review_id', reviewId)
            .forUpdate()
            .first();

        if (!invitation) {
            throw new Error(`No campaign is attached to review ${reviewId}`);
        }

        if (invitation.status === BusinessInvitationStatus.rejected) {
            throw new Error(`Review ${reviewId} was already rejected. The business has to edit and resubmit the campaign.`);
        }

        await trx('business_invitation')
            .where({id: invitation.id})
            .update({content_review_id: null, updated_at: trx.fn.now()});

        await trx('business_content_review')
            .where({id: reviewId})
            .del();

        console.log(`Approved review ${reviewId}. Campaign ${invitation.id} ("${invitation.name}") is no longer held for review.`);
    });
}

const rejectReview = async (reviewId: number, reason: string) => {
    const rejected = await database.transaction(async (trx) => {
        const invitation = await trx('business_invitation')
            .where('content_review_id', reviewId)
            .forUpdate()
            .first();

        if (!invitation) {
            throw new Error(`No campaign is attached to review ${reviewId}`);
        }

        if (invitation.status === BusinessInvitationStatus.rejected) {
            throw new Error(`Review ${reviewId} was already rejected.`);
        }

        await trx('business_content_review')
            .where({id: reviewId})
            .update({rejection_reason: reason});

        await trx('business_invitation')
            .where({id: invitation.id})
            .update({status: BusinessInvitationStatus.rejected, updated_at: trx.fn.now()});

        const business = await trx('business')
            .where({id: invitation.business_id})
            .first('contact_email');

        console.log(`Rejected review ${reviewId}. Campaign ${invitation.id} ("${invitation.name}") is now Rejected with the reason saved.`);

        return {
            invitationId: invitation.id as number,
            invitationName: invitation.name as string,
            contactEmail: business.contact_email as string
        };
    });

    try {
        await sendContentRejectedEmail(rejected.contactEmail, rejected.invitationName, reason, rejected.invitationId);
        console.log(`Rejection email sent to ${rejected.contactEmail}.`);
    } catch (err: any) {
        console.error(`The rejection was saved, but the email to ${rejected.contactEmail} failed: ${err.message}`);
        process.exitCode = 1;
    }
}

const run = async () => {
    const [command, idArgument, ...reasonParts] = process.argv.slice(2);

    if (command === 'list') {
        await listPendingReviews();
        return;
    }

    const reviewId = Number(idArgument);

    if ((command !== 'approve' && command !== 'reject') || !Number.isInteger(reviewId)) {
        printUsage();
        process.exitCode = 1;
        return;
    }

    if (command === 'approve') {
        await approveReview(reviewId);
        return;
    }

    const reason = reasonParts.join(' ').trim();

    if (!reason) {
        console.error('A rejection reason is required.');
        process.exitCode = 1;
        return;
    }

    if (reason.length > MAX_REASON_LENGTH) {
        console.error(`The rejection reason must be ${MAX_REASON_LENGTH} characters or fewer.`);
        process.exitCode = 1;
        return;
    }

    await rejectReview(reviewId, reason);
}

run()
    .catch((err) => {
        console.error('Review failed:', err.message);
        process.exitCode = 1;
    })
    .finally(() => database.destroy());
