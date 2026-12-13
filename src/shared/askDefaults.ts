import type { AskInputModel } from "@/orval/tactet.schemas";

export function isRequired(input: AskInputModel): boolean {
    return input.required !== false;
}

export function defaultForMany(def: string | null | undefined, options: string[]): string[] {
    if (!def) return [];
    const allowed = new Set(options);
    const picked = def
        .split(",")
        .map((s) => s.trim())
        .filter((s) => allowed.has(s));
    if (picked.length > 0) return picked;
    return allowed.has(def) ? [def] : [];
}

export function defaultFor(input: AskInputModel): string | string[] {
    const options = input.options ?? [];
    const def = input.default ?? null;
    if (input.type === "chooseMany") return defaultForMany(def, options);
    if (input.type === "chooseOne") return def ?? (isRequired(input) ? options[0] : "") ?? "";
    return def ?? "";
}
