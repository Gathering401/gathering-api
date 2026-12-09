import {englishDataset, englishRecommendedTransformers, RegExpMatcher} from 'obscenity';

export const CONTENT_REJECTED_CODE = 'content_rejected';

export interface ProfanityFinding {
    field: string;
    matches: string[];
}

const matcher = new RegExpMatcher({
    ...englishDataset.build(),
    ...englishRecommendedTransformers
});

export const findProfanity = (fields: Record<string, unknown>): ProfanityFinding[] =>
    Object.entries(fields).flatMap(([field, value]) => {
        if (typeof value !== 'string') {
            return [];
        }

        const matches = matcher
            .getAllMatches(value, true)
            .map(match => value.slice(match.startIndex, match.endIndex + 1));

        return matches.length > 0 ? [{field, matches}] : [];
    });
