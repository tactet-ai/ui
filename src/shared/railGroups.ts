import { ServiceLevel, type UserRole } from "@/orval/tactet.schemas";
import * as UI from "@/shared/uistate";
import { isBilled } from "@/shared/serviceLevel";
import { isAtLeast } from "@/shared/roleLabels";

export type RailItem = {
    label: string;
    key: UI.ModuleKey;
    aliases?: UI.ModuleKey[];
    adminOnly?: boolean;
    ownerOnly?: boolean;
    paidOnly?: boolean;
};

export type RailGroup = { label: string; items: RailItem[] };

export const DEV_GROUPS: RailGroup[] = [
    {
        label: "Agents",
        items: [
            { label: "Drafts", key: "Drafts", aliases: ["DraftEdit"] },
            { label: "Published", key: "Agents", aliases: ["AgentView", "AgentRun"] },
            { label: "Tags", key: "Tags" },
        ],
    },
    {
        label: "Profiles",
        items: [
            { label: "LLM", key: "LlmProfile", aliases: ["LlmProfileDetail"] },
            { label: "API", key: "ApiConfig", aliases: ["ApiConfigDetail"] },
            { label: "Database", key: "DbConfig", aliases: ["DbConfigDetail"] },
            { label: "MCP", key: "MCPConfig", aliases: ["MCPConfigDetail"] },
        ],
    },
    {
        label: "Guardrails",
        items: [
            { label: "Compile rules", key: "CompileConfig" },
            { label: "Allowlist", key: "AllowlistConfig" },
            { label: "System variables", key: "SysVarConfig" },
            { label: "Runtime", key: "ValidationConfig" },
        ],
    },
    {
        label: "Operations",
        items: [
            { label: "Agent servers", key: "AgentServerConfig" },
            { label: "Connection pools", key: "ApiConnectionPools" },
            { label: "Secrets", key: "SecretsConfig" },
            { label: "Encryption", key: "EncryptionConfig" },
            { label: "Hooks", key: "HooksConfig" },
        ],
    },
    {
        label: "Reports",
        items: [
            { label: "Performance", key: "AgentPerformanceReport", aliases: ["AgentDetailReport"] },
            { label: "Cost", key: "AgentCostReport", aliases: ["AgentCostDetailReport"] },
            { label: "Errors", key: "AgentErrorReport", aliases: ["AgentErrorDetailReport"] },
            {
                label: "Usage",
                key: "UserUsageReport",
                aliases: ["UserDetailReport"],
                adminOnly: true,
            },
        ],
    },
];

export const ADMIN_GROUP: RailGroup = {
    label: "Admin",
    items: [
        { label: "Users", key: "Users", aliases: ["UserView"] },
        { label: "Groups", key: "Groups" },
        { label: "Authentication", key: "AuthenticationConfig" },
        { label: "Service accounts", key: "ServiceAccounts" },
        { label: "License", key: "License" },
    ],
};

export const BILLING_GROUP: RailGroup = {
    label: "Billing",
    items: [
        { label: "Account", key: "Account", ownerOnly: true },
        { label: "Invoices", key: "Billing", ownerOnly: true, paidOnly: true },
    ],
};

export function canSeeAdminActions(role: UserRole | null | undefined): boolean {
    return isAtLeast(role, "admin");
}
export function canSeeLeadActions(role: UserRole | null | undefined): boolean {
    return isAtLeast(role, "devlead");
}
export function canSeeDevActions(role: UserRole | null | undefined): boolean {
    return isAtLeast(role, "developer");
}

export function railGroupsFor(
    role: UserRole | null | undefined,
    serviceLevel?: string | null,
): RailGroup[] {
    const billed = isBilled(serviceLevel || ServiceLevel.free);
    return [
        ...(canSeeDevActions(role) ? DEV_GROUPS : []),
        ...(canSeeAdminActions(role) ? [ADMIN_GROUP, BILLING_GROUP] : []),
    ]
        .map((group) => ({
            ...group,
            items: group.items.filter(
                (item) =>
                    (canSeeAdminActions(role) || !item.adminOnly) &&
                    (role === "owner" || !item.ownerOnly) &&
                    (billed || !item.paidOnly),
            ),
        }))
        .filter((group) => group.items.length > 0);
}
