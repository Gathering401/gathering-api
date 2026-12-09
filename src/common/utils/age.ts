import {DateTime} from "luxon";

export const calculateAge = (birthdate: Date | string): number => {
    const birth = birthdate instanceof Date
        ? DateTime.fromJSDate(birthdate)
        : DateTime.fromISO(birthdate);

    return Math.floor(DateTime.now().diff(birth, 'years').years);
}
