import type { SearchModel } from "@/orval/tactet.schemas";

export type SearchOptions = {
    tag: string;
    confirmRun: boolean;
};

export const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
    tag: "",
    confirmRun: false,
};

const TAG_PATTERN = /^(?:|[a-z0-9]+(?:_[a-z0-9]+)*)$/;
const TAG_MAX = 16;

function ignored(key: string, value: unknown) {
    console.warn(
        `Tactet: search setting ${key}=${JSON.stringify(value)} is not valid and was ignored.`,
    );
}

export function readSearchOptions(
    raw: unknown,
    fallback: SearchOptions = DEFAULT_SEARCH_OPTIONS,
): SearchOptions {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...fallback };
    const { tag, confirmRun } = raw as Record<string, unknown>;
    const options = { ...fallback };

    if (tag !== undefined) {
        if (typeof tag === "string" && tag.length <= TAG_MAX && TAG_PATTERN.test(tag))
            options.tag = tag;
        else ignored("tag", tag);
    }
    if (confirmRun !== undefined) {
        if (typeof confirmRun === "boolean") options.confirmRun = confirmRun;
        else ignored("confirmRun", confirmRun);
    }
    return options;
}

export function searchRequest(request: string, options: SearchOptions): SearchModel {
    return { request, tag: options.tag };
}
