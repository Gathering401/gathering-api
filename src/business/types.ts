import {BusinessInvitationStatus} from "../common/enums/businessInvitationStatus";
import {BusinessInvitationResponse} from "../common/enums/businessInvitationResponse";

export interface Business {
    name: string;
    legalName: string;
    sosFilingNumber: string;
    businessTypeId: number;
    minAge: number | null;
    termsAccepted: boolean;
    contactEmail: string;
    contactPhone: string | null;
    password: string;
}

export interface NewBusiness {
    name: string;
    legalName: string;
    sosFilingNumber: string;
    businessTypeId: number;
    minAge: number | null;
    contactEmail: string;
    contactPhone: string | null;
    passwordHash: string;
    termsVersion: string;
}

export interface BusinessType {
    id: number;
    description: string;
    defaultMinAge: number | null;
}

export interface DbBusinessType {
    id: number;
    description: string;
    default_min_age: number | null;
}

export interface BusinessInvitation {
    id?: number;
    name: string;
    description: string;
    businessId: number;
    status?: BusinessInvitationStatus;
    groupSizeMin: number;
    groupSizeMax: number | null;
    locationRadiusMiles: number | null;
    locationLat: number;
    locationLng: number;
    locationAddress: string;
    dateStart: string | null;
    dateEnd: string | null;
    daysOfWeek: number[] | null;
    keywords: string[] | null;
    groupTypeSignal: string | null;
    contentReviewId?: number | null;
    rejectionReason?: string | null;
}

export interface DbBusinessInvitationPost {
    business_id: number;
    name: string;
    description: string;
    group_size_min: number;
    group_size_max: number | null;
    location_radius_miles: number | null;
    location_lat: number;
    location_lng: number;
    location_address: string;
    date_start: string | null;
    date_end: string | null;
    days_of_week: string | null;
    keywords: string | null;
    group_type_signal: string | null;
}

export interface DbBusinessInvitation extends DbBusinessInvitationPost {
    id: number;
    status: BusinessInvitationStatus;
    content_review_id: number | null;
}

export interface Analytics {
    id: number;
    name: string;
    pushNotificationsCreated: InvitationDetails;
    calendarInvitationsCreated: InvitationDetails;
}

export interface InvitationDetails {
    usersReached: number;
    eventsCreated: number;
    usersRejected: number;
    rsvpsAccepted: number;
    totalCost?: number;
    totalProjectedCost?: number;
}

export interface DbAnalytics {
    business_invitation_id: number;
    name: string;
    as_push_notification: boolean | null;
    response: number | null;
    count: number;
    rsvpsAccepted: number;
}

export interface CampaignMatch {
    id: number;
    groupCount: number;
}

export interface ActiveInvitation {
    id: number;
    name: string;
    description: string;
    businessName: string;
    locationAddress: string;
    averageCost: number;
    dateStart: string | null;
    dateEnd: string | null;
    slotPosition: number;
    asPushNotification: boolean;
    response: BusinessInvitationResponse;
}

export interface DbActiveInvitation {
    id: number;
    name: string;
    description: string;
    business_name: string;
    location_address: string;
    average_cost: number;
    date_start: string | null;
    date_end: string | null;
    slot_position: number;
    as_push_notification: boolean;
    response: BusinessInvitationResponse;
}

export interface MatchableCampaign extends BusinessInvitation {
    minAge: number | null;
}

export const mapDbBusinessTypeToBusinessType = (db: DbBusinessType): BusinessType => ({
    id: db.id,
    description: db.description,
    defaultMinAge: db.default_min_age
});

export const mapDbActiveInvitationToActiveInvitation = (db: DbActiveInvitation): ActiveInvitation => ({
    id: db.id,
    name: db.name,
    description: db.description,
    businessName: db.business_name,
    locationAddress: db.location_address,
    averageCost: Number(db.average_cost),
    dateStart: db.date_start,
    dateEnd: db.date_end,
    slotPosition: db.slot_position,
    asPushNotification: db.as_push_notification,
    response: db.response
});

export const mapBusinessInvitationToDbBusinessInvitation = (invitation: BusinessInvitation): DbBusinessInvitationPost => ({
    business_id: invitation.businessId,
    name: invitation.name,
    description: invitation.description,
    group_size_min: invitation.groupSizeMin,
    group_size_max: invitation.groupSizeMax,
    location_radius_miles: invitation.locationRadiusMiles,
    location_lat: invitation.locationLat,
    location_lng: invitation.locationLng,
    location_address: invitation.locationAddress,
    date_start: invitation.dateStart,
    date_end: invitation.dateEnd,
    days_of_week: invitation.daysOfWeek ? JSON.stringify(invitation.daysOfWeek) : null,
    keywords: invitation.keywords ? JSON.stringify(invitation.keywords) : null,
    group_type_signal: invitation.groupTypeSignal
});

export const mapDbBusinessInvitationToBusinessInvitation = (
    invitation: DbBusinessInvitation & {rejection_reason?: string | null}
): BusinessInvitation => ({
    id: invitation.id,
    name: invitation.name,
    description: invitation.description,
    businessId: Number(invitation.business_id),
    status: invitation.status,
    groupSizeMin: invitation.group_size_min,
    groupSizeMax: invitation.group_size_max,
    locationRadiusMiles: invitation.location_radius_miles,
    locationLat: Number(invitation.location_lat),
    locationLng: Number(invitation.location_lng),
    locationAddress: invitation.location_address,
    dateStart: invitation.date_start,
    dateEnd: invitation.date_end,
    daysOfWeek: invitation.days_of_week ? JSON.parse(invitation.days_of_week) : null,
    keywords: invitation.keywords ? JSON.parse(invitation.keywords) : null,
    groupTypeSignal: invitation.group_type_signal,
    contentReviewId: invitation.content_review_id,
    rejectionReason: invitation.rejection_reason ?? null
});

export const mapRequestBodyToBusinessInvitation = (businessId: number, body: any): BusinessInvitation => ({
    businessId,
    name: body.name,
    description: body.description,
    groupSizeMin: body.groupSizeMin,
    groupSizeMax: body.groupSizeMax,
    locationRadiusMiles: body.locationRadiusMiles ?? null,
    locationLat: body.locationLat,
    locationLng: body.locationLng,
    locationAddress: body.address,
    dateStart: body.dateStart ?? null,
    dateEnd: body.dateEnd ?? null,
    daysOfWeek: body.daysOfWeek ?? null,
    keywords: body.keywords ?? null,
    groupTypeSignal: body.groupTypeSignal ?? null
});

const emptyDetails = (): InvitationDetails => ({
    usersReached: 0,
    eventsCreated: 0,
    usersRejected: 0,
    rsvpsAccepted: 0
});

export const groupAnalyticsByInvitation = (rows: DbAnalytics[], orderedIds: number[]): DbAnalytics[][] => {
    const groups = new Map<number, DbAnalytics[]>();

    for (const row of rows) {
        const key = Number(row.business_invitation_id);
        const group = groups.get(key);
        if (group) {
            group.push(row);
        } else {
            groups.set(key, [row]);
        }
    }

    return orderedIds
        .map(id => groups.get(Number(id)))
        .filter((group): group is DbAnalytics[] => group !== undefined);
}

export const mapToAnalytics = (rows: DbAnalytics[]): Analytics => {
    const first = rows[0];
    if (!first) {
        throw new Error('Cannot map analytics without at least one row');
    }

    const pushNotificationsCreated = emptyDetails();
    const calendarInvitationsCreated = emptyDetails();

    for (const row of rows) {
        if (Number(row.count) === 0) {
            continue;
        }

        const target = row.as_push_notification ? pushNotificationsCreated : calendarInvitationsCreated;

        target.usersReached += Number(row.count);

        if (row.response === BusinessInvitationResponse.Accepted) {
            target.eventsCreated += Number(row.count);
            target.rsvpsAccepted += Number(row.rsvpsAccepted);
        } else if (row.response === BusinessInvitationResponse.Declined) {
            target.usersRejected += Number(row.count);
        }
    }

    return {
        id: first.business_invitation_id,
        name: first.name,
        pushNotificationsCreated,
        calendarInvitationsCreated
    }
}
