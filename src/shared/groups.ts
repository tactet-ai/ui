import { useCallback, useEffect, useState } from "react";
import * as API from "@/orval/tactet";
import { errorText } from "@/shared/apiError";

export const ALL_GROUPS = "*";

export const GROUP_NAME_MAX = 256;
export const MAX_GROUPS_PER_AGENT = 10;
export const MAX_GROUPS_PER_USER = 200;
export const MAX_GROUPS_PER_CREATE = 100;

export function isAllGroups(groups: readonly string[] | null | undefined): boolean {
    return !!groups && groups.includes(ALL_GROUPS);
}

export function normalizeGroups(groups: readonly string[] | null | undefined): string[] {
    if (!groups) return [];
    if (isAllGroups(groups)) return [ALL_GROUPS];
    return [...new Set(groups.map((g) => g.trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b),
    );
}

export function sameGroups(
    a: readonly string[] | null | undefined,
    b: readonly string[] | null | undefined,
): boolean {
    return normalizeGroups(a).join("\n") === normalizeGroups(b).join("\n");
}

export function groupsText(
    groups: readonly string[] | null | undefined,
    allLabel: string,
    noneLabel: string,
): string {
    const list = normalizeGroups(groups);
    if (list.length === 0) return noneLabel;
    if (isAllGroups(list)) return allLabel;
    return list.join(", ");
}

export function groupsSummary(
    groups: readonly string[] | null | undefined,
    allLabel: string,
    noneLabel: string,
    limit = 3,
): string {
    const list = normalizeGroups(groups);
    if (list.length <= limit || isAllGroups(list)) return groupsText(list, allLabel, noneLabel);
    return `${list.slice(0, limit).join(", ")} +${list.length - limit} more`;
}

export function parseGroupNames(text: string): string[] {
    return [
        ...new Set(
            text
                .split(/[\n,]+/g)
                .map((s) => s.trim())
                .filter(Boolean),
        ),
    ];
}

export function groupNameError(name: string): string | null {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a group name.";
    if (trimmed === ALL_GROUPS) return "* stands for every group and cannot be a group name.";
    if (trimmed.length > GROUP_NAME_MAX) {
        return `A group name can be at most ${GROUP_NAME_MAX} characters.`;
    }
    return null;
}

export type AccountGroups = {
    groups: string[];
    loading: boolean;
    error: string | null;
    reload: () => Promise<void>;
    setGroups: (groups: string[]) => void;
};

export function useAccountGroups(): AccountGroups {
    const [groups, setGroups] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const resp = await API.getGroups({});
            if (!resp.success) {
                setError(resp.error?.message || "Failed to load the groups");
                return;
            }
            setGroups(normalizeGroups(resp.groups));
            setError(null);
        } catch (e) {
            setError(errorText(e, "Failed to load the groups"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void reload();
    }, [reload]);

    const replace = useCallback((next: string[]) => {
        setGroups(normalizeGroups(next));
        setError(null);
    }, []);

    return { groups, loading, error, reload, setGroups: replace };
}
