const crypto = require('crypto');

const knexfile = require('../knexfile');
const environment = process.env.NODE_ENV || 'development';
const knex = require('knex')(knexfile[environment]);

const TEST_PASSWORD = 'Testpass1!';
const FIXED_ZIP = process.env.SEED_ZIP || null;
const RSVP_FEE_PERCENTAGE = 0.01;

const STRIPE_CUSTOMER_IDS = {
    struvesBurgs: 'cus_VSCLlEYHVwX0wD',
    oakwoodClimbing: 'cus_VMDaHqX1qJ7hG8',
    lakesideBowling: 'cus_V7EPyxL5XUETge',
    cornerBakery: 'cus_VMVzZyGlw1raMG',
    hopyardTaproom: 'cus_VMWFWH9Ypci8TL',
    timberAxe: 'cus_VMWPgLpFPxNg1a',
};

const ROLE = { MEMBER: 1, CREATOR: 2, ADMIN: 3, OWNER: 4 };
const INVITE_STATUS = { PENDING: 1, ACCEPTED: 2, REJECTED_BY_GROUP: 3, REJECTED_BY_USER: 4 };
const RSVP_STATUS = { PENDING: 1, ACCEPTED: 2, REJECTED: 3, MAYBE: 4 };
const REPETITION = { NONE: 1, ANNUALLY: 2, MONTHLY: 3, WEEKLY: 4 };
const PAYMENT_STATUS = { GOOD_STANDING: 1, BLOCKED: 2 };
const CAMPAIGN_STATUS = { DRAFT: 1, ACTIVE: 2, COMPLETED: 3, CANCELLED: 4 };
const INVITATION_RESPONSE = { PENDING: 1, ACCEPTED: 2, DECLINED: 3 };
const TERMS_VERSION = '1.0';
const TRANSACTION_HISTORY_STATUS = { PENDING: 1, APPROVED: 2, REJECTED: 3 };

const SEED_USERNAMES = ['maya.chen', 'owen.baxter', 'priya.nair', 'diego.ramos', 'sasha.kowalski'];

const BUSINESS_DEFS = [
    {
        key: 'struvesBurgs',
        name: "Struve's Burgs",
        legalName: 'Struve Burgers LLC',
        sosFilingNumber: 'SEED-1001',
        businessTypeId: 1,
        minAge: null,
        contactEmail: 'struvesburgs@example.com',
        contactPhone: '555-555-0101',
        averageCost: 75,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
    },
    {
        key: 'oakwoodClimbing',
        name: 'Oakwood Climbing Gym',
        legalName: 'Oakwood Climbing Gym Inc',
        sosFilingNumber: 'SEED-1002',
        businessTypeId: 29,
        minAge: null,
        contactEmail: 'oakwoodclimbing@example.com',
        contactPhone: '555-555-0102',
        averageCost: 100,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
    },
    {
        key: 'lakesideBowling',
        name: 'Lakeside Bowling',
        legalName: 'Lakeside Bowling LLC',
        sosFilingNumber: 'SEED-1003',
        businessTypeId: 14,
        minAge: null,
        contactEmail: 'lakesidebowling@example.com',
        contactPhone: '555-555-0103',
        averageCost: 60,
        paymentStatus: PAYMENT_STATUS.BLOCKED,
    },
    {
        key: 'cornerBakery',
        name: 'Corner Bakery',
        legalName: 'Corner Bakery Co',
        sosFilingNumber: 'SEED-1004',
        businessTypeId: 8,
        minAge: null,
        contactEmail: 'cornerbakery@example.com',
        contactPhone: '555-555-0104',
        averageCost: 25,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
    },
    {
        key: 'hopyardTaproom',
        name: 'Hopyard Taproom',
        legalName: 'Hopyard Taproom LLC',
        sosFilingNumber: 'SEED-1005',
        businessTypeId: 6,
        minAge: 21,
        contactEmail: 'hopyardtaproom@example.com',
        contactPhone: '555-555-0105',
        averageCost: 40,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
    },
    {
        key: 'timberAxe',
        name: 'Timber Axe Throwing',
        legalName: 'Timber Axe Throwing LLC',
        sosFilingNumber: 'SEED-1006',
        businessTypeId: 20,
        minAge: 18,
        contactEmail: 'timberaxe@example.com',
        contactPhone: '555-555-0106',
        averageCost: 35,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
    },
    {
        key: 'unverifiedCafe',
        name: 'Maple Unverified Cafe',
        legalName: 'Maple Cafe LLC',
        sosFilingNumber: 'SEED-1007',
        businessTypeId: 8,
        minAge: null,
        contactEmail: 'mapleunverified@example.com',
        contactPhone: '555-555-0107',
        averageCost: 20,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
        verified: false,
    },
    {
        key: 'pendingRecords',
        name: 'Riverside Pending Records',
        legalName: 'Riverside Dining LLC',
        sosFilingNumber: 'SEED-1008',
        businessTypeId: 1,
        minAge: null,
        contactEmail: 'riversidepending@example.com',
        contactPhone: '555-555-0108',
        averageCost: 45,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
        historyStatus: TRANSACTION_HISTORY_STATUS.PENDING,
    },
    {
        key: 'staleTerms',
        name: 'Old Terms Bistro',
        legalName: 'Old Terms Bistro Inc',
        sosFilingNumber: 'SEED-1009',
        businessTypeId: 1,
        minAge: null,
        contactEmail: 'oldtermsbistro@example.com',
        contactPhone: '555-555-0109',
        averageCost: 50,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
        termsVersion: '0.9',
    },
    {
        key: 'optInDinner',
        name: 'Harbor Grill',
        legalName: 'Harbor Grill LLC',
        sosFilingNumber: 'SEED-1010',
        businessTypeId: 1,
        minAge: 21,
        contactEmail: 'harborgrill@example.com',
        contactPhone: '555-555-0110',
        averageCost: 55,
        paymentStatus: PAYMENT_STATUS.GOOD_STANDING,
    },
];

const CAMPAIGN_DEFS = [
    {
        key: 'taproomNight',
        business: 'hopyardTaproom',
        name: 'Taproom Group Night',
        description: 'A reserved table and a tasting flight for your group.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 2,
        address: '30 Brewer Lane',
        start: -7,
        end: 30,
    },
    {
        key: 'axeSession',
        business: 'timberAxe',
        name: 'Axe Throwing Group Session',
        description: 'A coached group session with a private lane.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 2,
        address: '45 Timber Road',
        start: -7,
        end: 30,
    },
    {
        key: 'burgerNight',
        business: 'struvesBurgs',
        name: 'Burger Night Special',
        description: 'Gather your group for burgers and shakes at a reserved table, with a discounted group platter.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 3,
        address: '100 Main Street',
        start: -7,
        end: 30,
    },
    {
        key: 'sliderMeetup',
        business: 'struvesBurgs',
        name: 'Sunday Slider Meetup',
        description: 'Slider flights and a private booth for larger groups on Sunday afternoons.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 4,
        sizeMax: null,
        radius: 10,
        offsetMiles: 3,
        address: '100 Main Street',
        start: -7,
        end: 30,
    },
    {
        key: 'springPromo',
        business: 'struvesBurgs',
        name: 'Completed Spring Promo',
        description: 'A past promotion that has already run its course.',
        status: CAMPAIGN_STATUS.COMPLETED,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 3,
        address: '100 Main Street',
        start: -60,
        end: -30,
    },
    {
        key: 'fallPreview',
        business: 'struvesBurgs',
        name: 'Draft Fall Menu Preview',
        description: 'An unpublished draft for an upcoming fall menu tasting.',
        status: CAMPAIGN_STATUS.DRAFT,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 3,
        address: '100 Main Street',
        start: 10,
        end: 40,
    },
    {
        key: 'bouldering',
        business: 'oakwoodClimbing',
        name: 'Intro to Bouldering',
        description: 'A guided intro session for small groups, gear included.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: 3,
        radius: 15,
        offsetMiles: 4,
        address: '250 Oakwood Avenue',
        start: -7,
        end: 30,
    },
    {
        key: 'climbNight',
        business: 'oakwoodClimbing',
        name: 'Group Climb Night',
        description: 'Open climbing with a reserved area for your group.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 5,
        offsetMiles: 60,
        address: '900 Distant Road',
        start: -7,
        end: 30,
    },
    {
        key: 'belayClass',
        business: 'oakwoodClimbing',
        name: 'Cancelled Belay Class',
        description: 'A cancelled class whose date range still overlaps today, to confirm cancelled campaigns are excluded.',
        status: CAMPAIGN_STATUS.CANCELLED,
        sizeMin: 2,
        sizeMax: null,
        radius: 15,
        offsetMiles: 4,
        address: '250 Oakwood Avenue',
        start: -7,
        end: 30,
    },
    {
        key: 'leagueNight',
        business: 'lakesideBowling',
        name: 'League Sign-Up Night',
        description: 'Sign your group up for the fall league with a free practice game.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 2,
        address: '75 Lakeshore Drive',
        start: -7,
        end: 30,
    },
    {
        key: 'cosmicBowling',
        business: 'lakesideBowling',
        name: 'Cosmic Bowling Friday',
        description: 'Glow-in-the-dark bowling with a group lane package.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 2,
        address: '75 Lakeshore Drive',
        start: -7,
        end: 30,
    },
    {
        key: 'pastryTasting',
        business: 'cornerBakery',
        name: 'Pastry Tasting',
        description: 'A guided pastry tasting with coffee for your group.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 1,
        address: '12 Baker Street',
        start: -7,
        end: 30,
    },
    {
        key: 'unverifiedSpecial',
        business: 'unverifiedCafe',
        name: 'Unverified Cafe Special',
        description: 'An active campaign from an unverified business, to confirm it is never delivered.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 1,
        address: '5 Maple Street',
        start: -7,
        end: 30,
    },
    {
        key: 'pendingSpecial',
        business: 'pendingRecords',
        name: 'Pending Records Special',
        description: 'An active campaign from a business whose transaction history is not approved, to confirm it is never delivered.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 1,
        address: '8 Riverside Way',
        start: -7,
        end: 30,
    },
    {
        key: 'lateSeating',
        business: 'optInDinner',
        name: 'Late Seating Group Dinner',
        description: 'A group dinner from a restaurant that opted into a 21+ restriction.',
        status: CAMPAIGN_STATUS.ACTIVE,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 2,
        address: '60 Harbor Drive',
        start: -7,
        end: 30,
    },
    {
        key: 'underReviewDraft',
        business: 'struvesBurgs',
        name: 'Draft Under Content Review',
        description: 'A draft campaign with an open content review, for the edit and review lifecycle tests.',
        status: CAMPAIGN_STATUS.DRAFT,
        review: true,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 3,
        address: '100 Main Street',
        start: 10,
        end: 40,
    },
    {
        key: 'reviewIdActive',
        business: 'struvesBurgs',
        name: 'Active With Review Id Should Not Match',
        description: 'An active campaign that still carries a content review id, to confirm the review id alone blocks delivery.',
        status: CAMPAIGN_STATUS.ACTIVE,
        review: true,
        sizeMin: 2,
        sizeMax: null,
        radius: 10,
        offsetMiles: 3,
        address: '100 Main Street',
        start: -7,
        end: 30,
    },
];

const { ACCEPTED, MAYBE, REJECTED } = RSVP_STATUS;

const BILLING_EVENT_DEFS = [
    {
        campaign: 'burgerNight',
        name: 'Burger Night Special Meetup',
        offsetDays: -5,
        hour: 18,
        host: 'maya.chen',
        group: 'large',
        cost: 15,
        rsvps: {
            'maya.chen': ACCEPTED,
            'owen.baxter': ACCEPTED,
            'priya.nair': ACCEPTED,
            'diego.ramos': MAYBE,
            'sasha.kowalski': REJECTED,
        },
    },
    {
        campaign: 'burgerNight',
        name: 'Burger Night Special Follow-Up',
        offsetDays: -12,
        hour: 19,
        host: 'owen.baxter',
        group: 'large',
        cost: 15,
        rsvps: {
            'owen.baxter': ACCEPTED,
            'maya.chen': ACCEPTED,
        },
    },
    {
        campaign: 'bouldering',
        name: 'Intro to Bouldering Outing',
        offsetDays: -8,
        hour: 17,
        host: 'priya.nair',
        group: 'large',
        cost: 25,
        rsvps: {
            'priya.nair': ACCEPTED,
            'owen.baxter': MAYBE,
        },
    },
    {
        campaign: 'leagueNight',
        name: 'League Sign-Up Night Outing',
        offsetDays: -6,
        hour: 19,
        host: 'diego.ramos',
        group: 'small',
        cost: 10,
        rsvps: {
            'diego.ramos': ACCEPTED,
            'sasha.kowalski': ACCEPTED,
        },
    },
    {
        campaign: 'pastryTasting',
        name: 'Pastry Tasting Morning',
        offsetDays: -4,
        hour: 10,
        host: 'sasha.kowalski',
        group: 'small',
        cost: 12,
        rsvps: {
            'sasha.kowalski': ACCEPTED,
            'diego.ramos': ACCEPTED,
        },
    },
    {
        campaign: 'burgerNight',
        name: 'Burger Night Special Upcoming',
        offsetDays: 5,
        hour: 18,
        host: 'diego.ramos',
        group: 'small',
        cost: 15,
        rsvps: {
            'diego.ramos': ACCEPTED,
            'sasha.kowalski': MAYBE,
        },
    },
];

const RECIPIENT_DEFS = [
    { username: 'maya.chen', campaign: 'burgerNight', group: 'large', slot: 1 },
    { username: 'maya.chen', campaign: 'sliderMeetup', group: 'large', slot: 2 },
    { username: 'maya.chen', campaign: 'pastryTasting', group: 'large', slot: 3 },
    { username: 'owen.baxter', campaign: 'sliderMeetup', group: 'large', slot: 1 },
    { username: 'owen.baxter', campaign: 'pastryTasting', group: 'large', slot: 2 },
    { username: 'diego.ramos', campaign: 'bouldering', group: 'small', slot: 1 },
    { username: 'diego.ramos', campaign: 'pastryTasting', group: 'small', slot: 2 },
];

const encryptPassword = (password) =>
    crypto.createHash('sha256').update(password).digest('hex');

const daysFromNow = (offsetDays, hour = 18) => {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    date.setHours(hour, 0, 0, 0);
    return date;
};

const isoDate = (offsetDays) => {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
};

const offsetLatitude = (latitude, miles) => Number((latitude + miles / 69).toFixed(6));

const isAttending = (rsvpStatus) => rsvpStatus === ACCEPTED || rsvpStatus === MAYBE;

async function assertNotSeeded(trx) {
    const existing = await trx('business')
        .whereIn('contact_email', BUSINESS_DEFS.map((b) => b.contactEmail))
        .select('contact_email');

    if (existing.length > 0) {
        const emails = existing.map((row) => row.contact_email).join(', ');
        throw new Error(`These seeded businesses already exist: ${emails}. Reset the database before re-running this seed.`);
    }
}

async function loadUsers(trx) {
    const rows = await trx('user').whereIn('username', SEED_USERNAMES).select('id', 'username');
    const byUsername = {};
    rows.forEach((row) => {
        byUsername[row.username] = row;
    });

    const missing = SEED_USERNAMES.filter((username) => !byUsername[username]);
    if (missing.length > 0) {
        throw new Error(`Missing users: ${missing.join(', ')}. Run the first seed file before this one.`);
    }

    return byUsername;
}

async function resolveZip(trx) {
    const query = trx('zip_code').select('zip_code', 'latitude', 'longitude');
    const row = FIXED_ZIP
        ? await query.where({ zip_code: FIXED_ZIP }).first()
        : await query
            .whereRaw("latitude <> 'NaN' AND longitude <> 'NaN'")
            .whereNotNull('latitude')
            .whereNotNull('longitude')
            .orderBy('zip_code')
            .first();

    if (!row) {
        throw new Error(FIXED_ZIP
            ? `Zip code ${FIXED_ZIP} was not found in the zip_code table.`
            : 'The zip_code table has no rows with valid coordinates — make sure the zip_code seed has been run.');
    }

    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error(`Zip code ${row.zip_code} has invalid coordinates (${row.latitude}, ${row.longitude}). Fix the zip_code data before seeding.`);
    }

    return { zipCode: row.zip_code, latitude, longitude };
}

async function pinUsersToZip(trx, users, zip) {
    const ids = Object.values(users).map((user) => user.id);
    await trx('user').whereIn('id', ids).update({ zip_code: zip.zipCode });
    console.log(`Pinned ${ids.length} seeded users to zip ${zip.zipCode} (${zip.latitude}, ${zip.longitude})`);
}

async function insertGroup(trx, name, description, memberDefs) {
    const [group] = await trx('group')
        .insert({ name, description, public: true })
        .returning(['id', 'name']);

    await trx('group_user').insert(
        memberDefs.map(({ user, role }) => ({
            group_id: group.id,
            user_id: user.id,
            allow_notifications: true,
            invited_by_group: role !== ROLE.OWNER,
            invite_status: INVITE_STATUS.ACCEPTED,
            role,
        }))
    );

    return group;
}

async function seedBusinessTestGroups(trx, users) {
    const large = await insertGroup(
        trx,
        'Business Test Group Large',
        'Deterministic five-member group for verifying business invitation matching and billing.',
        [
            { user: users['maya.chen'], role: ROLE.OWNER },
            { user: users['owen.baxter'], role: ROLE.CREATOR },
            { user: users['priya.nair'], role: ROLE.ADMIN },
            { user: users['diego.ramos'], role: ROLE.MEMBER },
            { user: users['sasha.kowalski'], role: ROLE.MEMBER },
        ]
    );

    const small = await insertGroup(
        trx,
        'Business Test Group Small',
        'Deterministic two-member group for verifying group size targeting on business invitations.',
        [
            { user: users['diego.ramos'], role: ROLE.OWNER },
            { user: users['sasha.kowalski'], role: ROLE.CREATOR },
        ]
    );

    console.log(`Seeded business test groups: "${large.name}" (id ${large.id}, 5 members), "${small.name}" (id ${small.id}, 2 members)`);
    return { large, small };
}

async function seedBusinesses(trx) {
    const passwordHash = encryptPassword(TEST_PASSWORD);
    const rows = [];

    for (const def of BUSINESS_DEFS) {
        const [acceptance] = await trx('business_terms_acceptance')
            .insert({ accepted: true, version: def.termsVersion || TERMS_VERSION })
            .returning('id');

        rows.push({
            name: def.name,
            legal_name: def.legalName,
            sos_filing_number: def.sosFilingNumber,
            business_type_id: def.businessTypeId,
            min_age: def.minAge,
            terms_acceptance_id: acceptance.id,
            verified: def.verified !== false,
            contact_email: def.contactEmail,
            contact_phone: def.contactPhone,
            average_cost: def.averageCost,
            password_hash: passwordHash,
            stripe_customer_id: STRIPE_CUSTOMER_IDS[def.key] || null,
            payment_status: def.paymentStatus,
        });
    }

    const inserted = await trx('business').insert(rows).returning(['id', 'contact_email']);

    const byKey = {};
    BUSINESS_DEFS.forEach((def) => {
        byKey[def.key] = inserted.find((row) => row.contact_email === def.contactEmail);
    });

    await trx('business_transaction_history').insert(
        BUSINESS_DEFS.map((def) => ({
            business_id: byKey[def.key].id,
            file_path: `seed/${def.key}-transactions.csv`,
            status_id: def.historyStatus || TRANSACTION_HISTORY_STATUS.APPROVED,
            average_order_value: def.averageCost,
            reviewer_notes: def.historyStatus === TRANSACTION_HISTORY_STATUS.PENDING
                ? 'Seeded as pending for testing'
                : 'Seeded as approved for testing',
        }))
    );

    console.log(`Seeded ${inserted.length} businesses (login with contact email, password for all: "${TEST_PASSWORD}")`);
    Object.keys(STRIPE_CUSTOMER_IDS).forEach((key) => {
        if (!STRIPE_CUSTOMER_IDS[key]) {
            console.log(`  WARNING: no Stripe customer ID set for ${key} — the invoice sweep will skip this business`);
        }
    });

    return byKey;
}

async function seedContentReviews(trx, businesses) {
    const reviewDefs = CAMPAIGN_DEFS.filter((def) => def.review);
    const byCampaignKey = {};

    for (const def of reviewDefs) {
        const [review] = await trx('business_content_review')
            .insert({
                business_id: businesses[def.business].id,
                explanation: `Seeded dispute for "${def.name}" so the review lifecycle can be tested.`,
            })
            .returning('id');

        byCampaignKey[def.key] = review;
    }

    console.log(`Seeded ${reviewDefs.length} content reviews`);
    return byCampaignKey;
}

async function seedCampaigns(trx, businesses, zip, reviews) {
    const rows = CAMPAIGN_DEFS.map((def) => ({
        business_id: businesses[def.business].id,
        name: def.name,
        description: def.description,
        status: def.status,
        content_review_id: def.review ? reviews[def.key].id : null,
        group_size_min: def.sizeMin,
        group_size_max: def.sizeMax,
        location_radius_miles: def.radius,
        location_lat: offsetLatitude(zip.latitude, def.offsetMiles),
        location_lng: Number(zip.longitude.toFixed(6)),
        location_address: def.address,
        date_start: isoDate(def.start),
        date_end: isoDate(def.end),
    }));

    const inserted = await trx('business_invitation').insert(rows).returning(['id', 'name']);

    const byKey = {};
    CAMPAIGN_DEFS.forEach((def) => {
        byKey[def.key] = inserted.find((row) => row.name === def.name);
    });

    console.log(`Seeded ${inserted.length} campaigns`);
    return byKey;
}

async function seedBillingEvents(trx, users, groups, campaigns) {
    const seeded = [];

    for (const def of BILLING_EVENT_DEFS) {
        const [event] = await trx('event')
            .insert({
                name: def.name,
                description: `Event created from the "${def.campaign}" business invitation for billing tests.`,
                location: CAMPAIGN_DEFS.find((c) => c.key === def.campaign).address,
                date: daysFromNow(def.offsetDays, def.hour),
                end_date: null,
                cost: def.cost,
                series_id: null,
                repetition: REPETITION.NONE,
                group_id: groups[def.group].id,
                host_id: users[def.host].id,
                business_invitation_id: campaigns[def.campaign].id,
            })
            .returning(['id']);

        await trx('event_invitation').insert(
            Object.entries(def.rsvps).map(([username, rsvpStatus]) => ({
                event_id: event.id,
                user_id: users[username].id,
                rsvp_status: rsvpStatus,
                notifications: isAttending(rsvpStatus),
            }))
        );

        seeded.push({ ...def, id: event.id });
    }

    console.log(`Seeded ${seeded.length} events created from business invitations`);
    return seeded;
}

async function seedRecipients(trx, users, groups, campaigns) {
    const rows = RECIPIENT_DEFS.map((def) => ({
        business_invitation_id: campaigns[def.campaign].id,
        user_id: users[def.username].id,
        group_id: groups[def.group].id,
        slot_position: def.slot,
        response: INVITATION_RESPONSE.PENDING,
        responded_at: null,
        as_push_notification: def.slot === 1,
    }));

    await trx('business_invitation_recipient').insert(rows);
    console.log(`Seeded ${rows.length} pending invitation recipients (priya.nair and sasha.kowalski intentionally have none, so the daily allocation run has users to fill)`);
}

function logBillingExpectations(billingEvents) {
    console.log('Expected ledger rows after settleCompletedEvents runs (at the current fee percentage):');

    const totals = {};
    billingEvents.forEach((event) => {
        if (event.offsetDays >= 0) {
            console.log(`  ${event.name}: in the future — should NOT be settled`);
            return;
        }

        const campaign = CAMPAIGN_DEFS.find((c) => c.key === event.campaign);
        const business = BUSINESS_DEFS.find((b) => b.key === campaign.business);
        const accepted = Object.values(event.rsvps).filter((status) => status === ACCEPTED).length;
        const amount = accepted * business.averageCost * RSVP_FEE_PERCENTAGE;

        totals[business.name] = (totals[business.name] || 0) + amount;
        console.log(`  ${event.name}: ${accepted} accepted x $${(business.averageCost * RSVP_FEE_PERCENTAGE).toFixed(2)} = $${amount.toFixed(2)}`);
    });

    console.log('Expected per-business totals on the monthly sweep:');
    Object.entries(totals).forEach(([name, total]) => {
        console.log(`  ${name}: $${total.toFixed(2)}`);
    });
}

function logGateExpectations() {
    console.log('Expected gate and review behavior:');
    console.log('  Maple Unverified Cafe (unverified): its campaign must never be delivered, and it must not be able to create a campaign');
    console.log('  Riverside Pending Records (transaction history pending): same as above');
    console.log('  Old Terms Bistro (terms 0.9): must be asked to re-accept terms before creating a new campaign');
    console.log('  Harbor Grill (21+ opt-in on an unrestricted type): Late Seating Group Dinner must not reach priya.nair or sasha.kowalski, and its restriction cannot be lowered below 21');
    console.log('  Draft Under Content Review: editable, has an open review; saving clean text should delete the review and null the id');
    console.log('  Active With Review Id Should Not Match: must never be delivered while it carries a review id');
}

function logAgeFilterExpectations() {
    console.log('Expected age filtering after the daily allocation run:');
    console.log('  priya.nair (17): must receive neither Taproom Group Night (21+) nor Axe Throwing Group Session (18+)');
    console.log('  sasha.kowalski (19): may receive Axe Throwing Group Session, must not receive Taproom Group Night');
    console.log('  everyone else (23+): eligible for both, subject to the three-slot limit');
}

async function run() {
    console.log(`Seeding business data against NODE_ENV="${environment}" — make sure this is pointed at your local dev DB.`);

    await knex.transaction(async (trx) => {
        await assertNotSeeded(trx);

        const users = await loadUsers(trx);
        const zip = await resolveZip(trx);
        await pinUsersToZip(trx, users, zip);

        const groups = await seedBusinessTestGroups(trx, users);
        const businesses = await seedBusinesses(trx);
        const reviews = await seedContentReviews(trx, businesses);
        const campaigns = await seedCampaigns(trx, businesses, zip, reviews);
        const billingEvents = await seedBillingEvents(trx, users, groups, campaigns);
        await seedRecipients(trx, users, groups, campaigns);

        logBillingExpectations(billingEvents);
        logAgeFilterExpectations();
        logGateExpectations();
    });

    console.log('Done.');
}

run()
    .catch((err) => {
        console.error('Seed failed:', err);
        process.exitCode = 1;
    })
    .finally(() => knex.destroy());
