import React, { lazy } from "react";

export type ModuleKey =
    | "SearchHistory"
    | "SearchConversation"
    | "Drafts"
    | "DraftEdit"
    | "Agents"
    | "AgentView"
    | "AgentRun"
    | "Users"
    | "UserView"
    | "Groups"
    | "Tags"
    | "License"
    | "SecretsConfig"
    | "EncryptionConfig"
    | "ValidationConfig"
    | "AllowlistConfig"
    | "SysVarConfig"
    | "CompileConfig"
    | "LlmProfile"
    | "LlmProfileDetail"
    | "MCPConfig"
    | "MCPConfigDetail"
    | "ApiConfig"
    | "ApiConfigDetail"
    | "DbConfig"
    | "DbConfigDetail"
    | "AgentServerConfig"
    | "ApiConnectionPools"
    | "HooksConfig"
    | "AuthenticationConfig"
    | "ServiceAccounts"
    | "AgentPerformanceReport"
    | "AgentCostReport"
    | "UserUsageReport"
    | "AgentDetailReport"
    | "AgentCostDetailReport"
    | "AgentErrorReport"
    | "AgentErrorDetailReport"
    | "UserDetailReport"
    | "AuditLog"
    | "Profile"
    | "Docs"
    | "Billing"
    | "Account";

export const MODULE_IMPORTS: Record<ModuleKey, () => Promise<{ default: React.ComponentType }>> = {
    SearchHistory: () => import("@/modules/SearchHistoryModule"),
    SearchConversation: () => import("@/modules/SearchConversationModule"),
    Drafts: () => import("@/modules/DraftsModule"),
    DraftEdit: () => import("@/modules/DraftEditModule"),
    Agents: () => import("@/modules/AgentsModule"),

    AgentView: () => import("@/modules/AgentViewModule"),
    AgentRun: () => import("@/modules/AgentRunModule"),

    Users: () => import("@/modules/UsersModule"),
    UserView: () => import("@/modules/UserViewModule"),
    Groups: () => import("@/modules/GroupsModule"),
    Tags: () => import("@/modules/TagsModule"),
    License: () => import("@/modules/LicenseModule"),
    SecretsConfig: () => import("@/modules/SecretsConfigModule"),
    EncryptionConfig: () => import("@/modules/EncryptionModule"),
    ValidationConfig: () => import("@/modules/ValidationConfigModule"),
    AllowlistConfig: () => import("@/modules/AllowlistConfigModule"),
    SysVarConfig: () => import("@/modules/SysVarConfigModule"),
    CompileConfig: () => import("@/modules/CompileConfigModule"),
    LlmProfile: () => import("@/modules/LlmProfileModule"),
    LlmProfileDetail: () => import("@/modules/LlmProfileDetailModule"),
    MCPConfig: () => import("@/modules/McpConfigModule"),
    MCPConfigDetail: () => import("@/modules/MCPConfigDetailModule"),
    ApiConfig: () => import("@/modules/ApiConfigModule"),
    ApiConfigDetail: () => import("@/modules/ApiConfigDetailModule"),
    DbConfig: () => import("@/modules/DbConfigModule"),
    DbConfigDetail: () => import("@/modules/DbConfigDetailModule"),
    AgentServerConfig: () => import("@/modules/AgentServerConfigModule"),
    ApiConnectionPools: () => import("@/modules/ApiConnectionPoolsModule"),
    HooksConfig: () => import("@/modules/HooksConfigModule"),
    AuthenticationConfig: () => import("@/modules/AuthenticationConfigModule"),
    ServiceAccounts: () => import("@/modules/ServiceAccountsModule"),

    AgentPerformanceReport: () => import("@/modules/AgentPerformanceReportModule"),
    AgentCostReport: () => import("@/modules/AgentCostReportModule"),
    UserUsageReport: () => import("@/modules/UserUsageReportModule"),
    AgentDetailReport: () => import("@/modules/AgentDetailReportModule"),
    AgentCostDetailReport: () => import("@/modules/AgentCostDetailReportModule"),
    AgentErrorReport: () => import("@/modules/AgentErrorReportModule"),
    AgentErrorDetailReport: () => import("@/modules/AgentErrorDetailReportModule"),
    UserDetailReport: () => import("@/modules/UserDetailReportModule"),

    AuditLog: () => import("@/modules/AuditLogModule"),
    Profile: () => import("@/modules/ProfileModule"),
    Docs: () => import("@/modules/DocsModule"),
    Billing: () => import("@/modules/BillingModule"),
    Account: () => import("@/modules/AccountModule"),
};

export const LazyModules: Record<
    ModuleKey,
    React.LazyExoticComponent<React.ComponentType>
> = Object.fromEntries(
    (Object.keys(MODULE_IMPORTS) as ModuleKey[]).map((k) => [k, lazy(MODULE_IMPORTS[k])]),
) as Record<ModuleKey, React.LazyExoticComponent<React.ComponentType>>;

export function preloadModule(key: ModuleKey): void {
    void MODULE_IMPORTS[key]().catch(() => {});
}
