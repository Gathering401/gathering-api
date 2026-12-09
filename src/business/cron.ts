import cron from 'node-cron';
import {activateStartingInvitations, completeEndingInvitations} from './repository';
import {createInvitations} from './controller';
import {settleCompletedEvents} from '../billing/controller';
import {sendNightlyDigest} from "../notifications";

const TIMEZONE = 'America/Chicago';

export function startInvitationStatusCron() {
    cron.schedule('0 0 * * *', async () => {
        await activateStartingInvitations();
        await completeEndingInvitations();
        await settleCompletedEvents();
    }, {timezone: TIMEZONE});

    cron.schedule('0 10 * * *', async () => {
        await createInvitations();
    }, {timezone: TIMEZONE});

    cron.schedule('0 19 * * *', async () => {
        await sendNightlyDigest();
    }, {timezone: TIMEZONE});
}
