import type { UserRole } from "@/orval/tactet.schemas";

export const ROLE_ORDER: UserRole[] = ["user", "developer", "devlead", "admin", "owner"];

export const ROLE_LABELS: Record<UserRole, string> = {
    user: "User",
    developer: "Developer",
    devlead: "Development Lead",
    admin: "Administrator",
    owner: "Account Owner",
};

export function roleLabel(role: string | null | undefined): string {
    if (!role) return "";
    return (ROLE_LABELS as Record<string, string>)[role] ?? role;
}

export function roleRank(role: string | null | undefined): number {
    return ROLE_ORDER.indexOf(role as UserRole);
}

export function isAtLeast(role: string | null | undefined, minimum: UserRole): boolean {
    return roleRank(role) >= roleRank(minimum);
}
