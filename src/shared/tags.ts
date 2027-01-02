import { useCallback, useEffect, useState } from "react";
import * as API from "@/orval/tactet";
import type { TagModel } from "@/orval/tactet.schemas";
import { errorText } from "@/shared/apiError";
import { AGENT_TAG, matchesRule } from "@/shared/schemaRules";
import { uiText } from "@/shared/uiText";

export const DEFAULT_TAG = "general";

export function tagLabel(tag: TagModel): string {
    return tag.label?.trim() || tag.name;
}

export function tagNameError(name: string, existing: readonly TagModel[]): string | null {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a tag name.";
    if (!matchesRule(AGENT_TAG, trimmed)) return uiText("validate.agentTag");
    if (existing.some((tag) => tag.name === trimmed)) return "A tag with this name already exists.";
    return null;
}

export function tagOptions(tags: readonly TagModel[], current?: string | null): TagModel[] {
    const name = current?.trim();
    if (!name || tags.some((tag) => tag.name === name)) return [...tags];
    return [...tags, { name }];
}

export function tagFilterOptions(
    tags: readonly TagModel[],
    inUse: readonly (string | null | undefined)[],
    current?: string | null,
): TagModel[] {
    const listed = new Set(tags.map((tag) => tag.name));
    const extra = new Set<string>();
    for (const raw of [...inUse, current]) {
        const name = raw?.trim();
        if (name && !listed.has(name)) extra.add(name);
    }
    return [...tags, ...[...extra].sort().map((name) => ({ name }))];
}

export function isListedTag(tags: readonly TagModel[], name: string | null | undefined): boolean {
    return tags.some((tag) => tag.name === name?.trim());
}

export type AccountTags = {
    tags: TagModel[];
    loading: boolean;
    error: string | null;
    reload: () => Promise<void>;
    setTags: (tags: TagModel[]) => void;
};

export function useAccountTags(): AccountTags {
    const [tags, setTags] = useState<TagModel[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const resp = await API.getTags({});
            if (!resp.success) {
                setError(resp.error?.message || "Failed to load the tags");
                return;
            }
            setTags(resp.tags ?? []);
            setError(null);
        } catch (e) {
            setError(errorText(e, "Failed to load the tags"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void reload();
    }, [reload]);

    const replace = useCallback((next: TagModel[]) => {
        setTags(next);
        setError(null);
    }, []);

    return { tags, loading, error, reload, setTags: replace };
}
