import type { SearchModel } from "@/orval/tactet.schemas";

export const SearchBehavior = {
    executeTopMatch: "executeTopMatch",
    executeOnlyMatch: "executeOnlyMatch",
    showResults: "showResults",
} as const;
export type SearchBehavior = (typeof SearchBehavior)[keyof typeof SearchBehavior];

export const FollowupBehavior = {
    executeTopMatch: "executeTopMatch",
    executeOnlyMatch: "executeOnlyMatch",
    showResults: "showResults",
    executePrevious: "executePrevious",
} as const;
export type FollowupBehavior = (typeof FollowupBehavior)[keyof typeof FollowupBehavior];

export type SearchOptions = {
    tag: string;
    searchBehavior: SearchBehavior;
    followupBehavior: FollowupBehavior;
    rerank?: boolean;
    maxResults?: number;
};

export const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
    tag: "",
    searchBehavior: SearchBehavior.executeTopMatch,
    followupBehavior: FollowupBehavior.executeTopMatch,
};

const TAG_PATTERN = /^(?:|[a-z0-9]+(?:_[a-z0-9]+)*)$/;
const TAG_MAX = 16;
const MAX_RESULTS_LIMIT = 3;

function validMaxResults(value: unknown): value is number {
    return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= MAX_RESULTS_LIMIT
    );
}

function oneOf<T extends string>(allowed: Record<string, T>, value: unknown, fallback: T): T {
    return typeof value === "string" && Object.values(allowed).includes(value as T)
        ? (value as T)
        : fallback;
}

export function readSearchOptions(
    raw: unknown,
    fallback: SearchOptions = DEFAULT_SEARCH_OPTIONS,
): SearchOptions {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...fallback };
    const obj = raw as Record<string, unknown>;

    const options: SearchOptions = {
        tag:
            typeof obj.tag === "string" && obj.tag.length <= TAG_MAX && TAG_PATTERN.test(obj.tag)
                ? obj.tag
                : fallback.tag,
        searchBehavior: oneOf(SearchBehavior, obj.searchBehavior, fallback.searchBehavior),
        followupBehavior: oneOf(FollowupBehavior, obj.followupBehavior, fallback.followupBehavior),
    };
    const rerank = typeof obj.rerank === "boolean" ? obj.rerank : fallback.rerank;
    const maxResults = validMaxResults(obj.maxResults) ? obj.maxResults : fallback.maxResults;
    if (rerank !== undefined) options.rerank = rerank;
    if (maxResults !== undefined) options.maxResults = maxResults;

    const ignored = (
        ["tag", "searchBehavior", "followupBehavior", "rerank", "maxResults"] as const
    ).filter((key) => obj[key] !== undefined && obj[key] !== options[key]);
    if (ignored.length > 0) {
        console.warn(
            `Tactet: search setting ${ignored.map((k) => `${k}=${JSON.stringify(obj[k])}`).join(", ")} ` +
                `is not valid and was ignored.`,
        );
    }
    return options;
}

export function searchRequest(request: string, options: SearchOptions): SearchModel {
    return {
        request,
        tag: options.tag,
        ...(options.rerank !== undefined ? { rerank: options.rerank } : {}),
        ...(options.maxResults !== undefined ? { maxResults: options.maxResults } : {}),
    };
}
