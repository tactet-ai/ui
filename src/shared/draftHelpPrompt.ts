import type {
    ErrorResponseModel,
    ProfileInfoModel,
    ProfilesResponseModelProfiles,
} from "@/orval/tactet.schemas";
import { MAX_LENGTHS } from "@/shared/schemaRules";

export const DRAFT_HELP_MIN = 8;
export const DRAFT_HELP_MAX = MAX_LENGTHS.DRAFT_HELP_PROMPT.max;

const GROUP_ORDER: [string, string][] = [
    ["llm", "LLM"],
    ["api", "API"],
    ["db", "Database"],
    ["mcp", "MCP"],
];

export type ProfileGroup = { type: string; label: string; profiles: ProfileInfoModel[] };

export function profileTypeLabel(type: string): string {
    return new Map(GROUP_ORDER).get(type) ?? type;
}

export function profileGroups(
    profiles: ProfilesResponseModelProfiles | null | undefined,
): ProfileGroup[] {
    if (!profiles) return [];
    const lists = new Map<string, ProfileInfoModel[]>();
    for (const [k, v] of Object.entries(profiles)) {
        if (Array.isArray(v)) lists.set(k, v as ProfileInfoModel[]);
    }
    const known = new Map(GROUP_ORDER);
    const keys = [
        ...GROUP_ORDER.map(([k]) => k).filter((k) => lists.has(k)),
        ...[...lists.keys()].filter((k) => !known.has(k)),
    ];
    return keys
        .map((type) => ({ type, label: known.get(type) ?? type, profiles: lists.get(type) ?? [] }))
        .filter((g) => g.profiles.length > 0);
}

export const PROFILE_SEARCH_FROM = 9;

export const PROFILE_GROUP_PREVIEW = 5;

export function profilesToShow<T extends { name: string; doc: string }>(
    entries: readonly T[],
    chosen: readonly string[],
    query: string,
    expanded: boolean,
): { shown: T[]; hidden: number } {
    const q = query.trim().toLowerCase();
    const matches = q
        ? entries.filter((e) => e.name.toLowerCase().includes(q) || e.doc.toLowerCase().includes(q))
        : [...entries];
    const ordered = [
        ...matches.filter((e) => chosen.includes(e.name)),
        ...matches.filter((e) => !chosen.includes(e.name)),
    ];
    if (q || expanded) return { shown: ordered, hidden: 0 };
    const checked = ordered.filter((e) => chosen.includes(e.name)).length;
    const shown = ordered.slice(0, Math.max(checked, PROFILE_GROUP_PREVIEW));
    return { shown, hidden: ordered.length - shown.length };
}

export function chosenSummary(chosen: readonly string[]): string {
    if (chosen.length <= 2) return chosen.join(", ");
    return `${chosen.slice(0, 2).join(", ")} +${chosen.length - 2}`;
}

export function missingProfileKinds(error: ErrorResponseModel | null | undefined): string[] {
    const kinds = error?.data?.["missingProfiles"];
    return Array.isArray(kinds) ? kinds.filter((k): k is string => typeof k === "string") : [];
}

export function stillMissing(needed: readonly string[], used: UsedProfiles): string[] {
    return needed.filter((kind) => !(used[kind]?.length ?? 0));
}

export const AI_UNDO_DEPTH = 10;

export type AiUndoStep = { definition: string; addedPrompts: string[] };

export function pushAiUndo<T>(stack: readonly T[], previous: T): T[] {
    return [...stack, previous].slice(-AI_UNDO_DEPTH);
}

export function popAiUndo<T>(stack: readonly T[]): { previous: T | null; stack: T[] } {
    if (stack.length === 0) return { previous: null, stack: [] };
    return { previous: stack[stack.length - 1], stack: stack.slice(0, -1) };
}

export type UsedProfiles = Record<string, string[]>;

export function normalizeUsedProfiles(value: unknown): UsedProfiles {
    const out: UsedProfiles = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return out;
    for (const [type, names] of Object.entries(value as Record<string, unknown>)) {
        if (!Array.isArray(names)) continue;
        const clean = [
            ...new Set(
                names
                    .filter((n): n is string => typeof n === "string")
                    .map((n) => n.trim())
                    .filter(Boolean),
            ),
        ];
        if (clean.length) out[type] = clean;
    }
    return out;
}

export function sameUsedProfiles(a: UsedProfiles, b: UsedProfiles): boolean {
    const key = (p: UsedProfiles) =>
        Object.keys(p)
            .filter((type) => p[type].length > 0)
            .sort()
            .map((type) => `${type}:${[...p[type]].sort().join(",")}`)
            .join("|");
    return key(a) === key(b);
}

export function toggleUsedProfile(
    current: UsedProfiles,
    type: string,
    name: string,
    on: boolean,
): UsedProfiles {
    const names = current[type] ?? [];
    const nextNames = on
        ? names.includes(name)
            ? names
            : [...names, name]
        : names.filter((n) => n !== name);
    const next = { ...current };
    if (nextNames.length > 0) next[type] = nextNames;
    else delete next[type];
    return next;
}
