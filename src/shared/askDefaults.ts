import type { AskInputModel } from "@/orval/tactet.schemas";

export function isRequired(input: AskInputModel): boolean {
    return input.required !== false;
}

export function defaultForMany(
    def: string | string[] | null | undefined,
    options: string[],
): string[] {
    if (!def) return [];
    const allowed = new Set(options);
    if (Array.isArray(def)) return def.filter((s, i) => allowed.has(s) && def.indexOf(s) === i);
    const picked = def
        .split(",")
        .map((s) => s.trim())
        .filter((s) => allowed.has(s));
    if (picked.length > 0) return picked;
    return allowed.has(def) ? [def] : [];
}

export function defaultFor(input: AskInputModel): string | string[] {
    if (input.type === "chooseMany") return defaultForMany(input.default, input.options ?? []);
    const def = typeof input.default === "string" ? input.default : null;
    return def ?? "";
}
