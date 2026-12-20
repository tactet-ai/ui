import type { SearchModel } from "@/orval/tactet.schemas";

export type SearchOptions = {
    tag: string;
};

export const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
    tag: "",
};

const TAG_PATTERN = /^(?:|[a-z0-9]+(?:_[a-z0-9]+)*)$/;
const TAG_MAX = 16;

export function readSearchOptions(
    raw: unknown,
    fallback: SearchOptions = DEFAULT_SEARCH_OPTIONS,
): SearchOptions {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...fallback };
    const { tag } = raw as Record<string, unknown>;
    if (tag === undefined) return { ...fallback };
    if (typeof tag === "string" && tag.length <= TAG_MAX && TAG_PATTERN.test(tag)) return { tag };

    console.warn(`Tactet: search setting tag=${JSON.stringify(tag)} is not valid and was ignored.`);
    return { ...fallback };
}

export function searchRequest(request: string, options: SearchOptions): SearchModel {
    return { request, tag: options.tag };
}
