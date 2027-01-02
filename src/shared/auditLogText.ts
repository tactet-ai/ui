import type { AuditLogModel } from "@/orval/tactet.schemas";
import { roleLabel } from "@/shared/roleLabels";

const ACRONYMS: Record<string, string> = {
    api: "API",
    db: "Database",
    llm: "LLM",
    mcp: "MCP",
    ui: "UI",
};

export function labelForType(t: string): string {
    const words = t
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .toLowerCase()
        .split(" ");
    const spelled = words.map((w) => ACRONYMS[w] ?? w);
    const [first, ...rest] = spelled;
    if (!first) return t;
    const head = ACRONYMS[words[0]] ? first : first.charAt(0).toUpperCase() + first.slice(1);
    return [head, ...rest].join(" ").replace(/\bsign ins?\b/gi, (m) => m.replace(" ", "-"));
}

const PART_NOUNS: Record<string, { one: string; whole: string; wholeIsPlural?: boolean }> = {
    llm: { one: "LLM profile", whole: "LLM profiles", wholeIsPlural: true },
    prompt: { one: "Prompt profile", whole: "Prompt profiles", wholeIsPlural: true },
    api: { one: "API profile", whole: "API profiles", wholeIsPlural: true },
    db: { one: "Database profile", whole: "Database profiles", wholeIsPlural: true },
    mcp: { one: "MCP server", whole: "MCP servers", wholeIsPlural: true },
    apiConnectionPools: { one: "Connection pool", whole: "Connection pools", wholeIsPlural: true },
    servers: { one: "Agent server", whole: "Agent servers", wholeIsPlural: true },
    secrets: { one: "Secrets", whole: "Secrets", wholeIsPlural: true },
    compile: { one: "Compile rules", whole: "Compile rules", wholeIsPlural: true },
    operators: { one: "Compile rules", whole: "Compile rules", wholeIsPlural: true },
    search: { one: "Search settings", whole: "Search settings", wholeIsPlural: true },
    auth: { one: "Authentication", whole: "Authentication" },
    encryption: { one: "Encryption", whole: "Encryption" },
    validation: { one: "Agent runtime", whole: "Agent runtime" },
    allowlist: { one: "Allowlist", whole: "Allowlist" },
    sysvar: { one: "System variables", whole: "System variables", wholeIsPlural: true },
    hooks: { one: "Hooks", whole: "Hooks", wholeIsPlural: true },
};

export const ADMIN_ONLY_TYPES: ReadonlySet<string> = new Set([
    "usersAdded",
    "usersDeleted",
    "userRolesUpdated",
    "userGroupsUpdated",
    "serviceAccountCreated",
    "serviceAccountRoleUpdated",
    "serviceAccountKeyRotated",
    "serviceAccountDeleted",
    "groupsCreated",
    "groupRenamed",
    "groupDeleted",
    "failedSignIns",
    "unknownPasswordReset",
]);

export const LEAD_ONLY_TYPES: ReadonlySet<string> = new Set([
    "tagsCreated",
    "tagEdited",
    "tagRenamed",
    "tagDeleted",
]);

const REASONS: Record<string, string> = {
    contention: "another change was saved at the same time",
    serviceDown: "the service was unavailable",
};

const MAX_LISTED = 6;

type Data = AuditLogModel["data"];

function scalar(value: unknown): string | null {
    if (typeof value === "string") return value.trim() || null;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    return null;
}

function list(value: unknown): string[] {
    if (Array.isArray(value)) return value.map(scalar).filter((v): v is string => v !== null);
    const one = scalar(value);
    return one ? [one] : [];
}

function join(values: string[]): string {
    if (values.length <= MAX_LISTED) return values.join(", ");
    return `${values.slice(0, MAX_LISTED).join(", ")} and ${values.length - MAX_LISTED} more`;
}

function quoted(name: string): string {
    return `“${name}”`;
}

function partPhrase(data: Data, fallbackType: string): { subject: string; plural: boolean } {
    const part = scalar(data.part) ?? fallbackType;
    const nouns = PART_NOUNS[part];
    const name = scalar(data.name);

    if (!nouns) {
        const spelled = labelForType(part);
        return { subject: name ? `${spelled} ${quoted(name)}` : spelled, plural: false };
    }
    if (name) return { subject: `${nouns.one} ${quoted(name)}`, plural: false };
    return { subject: nouns.whole, plural: nouns.wholeIsPlural === true };
}

function groupsPhrase(value: unknown): string | null {
    const groups = list(value);
    if (groups.length === 0) return null;
    if (groups.includes("*")) return "everyone";
    return join(groups);
}

function users(count: unknown): string {
    const n = Number(scalar(count) ?? NaN);
    if (!Number.isFinite(n)) return "users";
    return `${n} ${n === 1 ? "user" : "users"}`;
}

function rolePhrase(value: unknown): string {
    const role = scalar(value);
    return role ? roleLabel(role) : "a new role";
}

function agentPhrase(data: Data): string {
    const agent = scalar(data.agent);
    return agent ? quoted(agent) : "An agent";
}

function actionVerb(action: string | null, plural: boolean): string {
    const be = plural ? "were" : "was";
    if (action === "created") return `${be} created`;
    if (action === "deleted") return `${be} deleted`;
    return `${be} updated`;
}

function limitsIn(value: unknown): string | null {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const v = value as Record<string, unknown>;
    const parts: string[] = [];
    const time = scalar(v.maxTime);
    const cost = scalar(v.maxCost);
    if (time) parts.push(`${time}s`);
    if (cost) parts.push(`$${cost}`);
    return parts.length ? parts.join(", ") : null;
}

function addressIn(data: Data): string | null {
    const email = scalar(data.email);
    if (email && email.includes("@")) return email;
    const name = scalar(data.name);
    return name && name.includes("@") ? name : null;
}

export type AuditEntryText = {
    headline: string;
    detail: string | null;
    showUser: boolean;
};

const RETIRED_PROMPT_UPDATED = "promptUpdated";

const TAG_FIELDS = ["label", "description"] as const;

function tagFieldsChanged(before: unknown, after: unknown): string[] {
    if (!before || !after || typeof before !== "object" || typeof after !== "object") return [];
    const was = before as Record<string, unknown>;
    const now = after as Record<string, unknown>;
    return TAG_FIELDS.filter((field) => (was[field] ?? "") !== (now[field] ?? ""));
}

const PUBLISHED_FIELDS: Record<string, string> = {
    agentCode: "code",
    agentDefinition: "code",
    agentTitle: "title",
    maxTime: "max time",
    maxCost: "max cost",
    const: "const",
};

function publishedFieldLabel(field: string): string {
    const prompt = /^agentPrompts\.(.+)$/.exec(field);
    if (prompt) return `prompt ${quoted(prompt[1])}`;
    return PUBLISHED_FIELDS[field] ?? labelForType(field).toLowerCase();
}

export function describeAuditEntry(n: AuditLogModel): AuditEntryText {
    const data: Data = n.data ?? {};
    const type = (n.entryType ?? null) as
        AuditLogModel["entryType"] | typeof RETIRED_PROMPT_UPDATED;

    const details: string[] = [];
    const part = (scalar(data.part) ?? type ?? "").toLowerCase();
    const added = list(data.added);
    const removed = list(data.removed);
    const isSecrets = type === "secrets";
    const namesListed = isSecrets && (added.length > 0 || removed.length > 0);
    const fields = list(data.fields)
        .filter((f) => !part.endsWith(f.toLowerCase()))
        .filter((f) => !(namesListed && f === "names"))
        .map((f) => (type === "agentPublished" ? publishedFieldLabel(f) : f));
    const reason = scalar(data.reason);

    if (type === "agentServer") {
        const message = scalar(data.message);
        const version = scalar(data.version);
        const configName = scalar(data.event) === "started" ? scalar(data.configName) : null;
        if (message) details.push(message);
        if (version) details.push(`Version ${version}`);
        if (configName) details.push(`Configuration ${quoted(configName)}`);
    }
    if (fields.length) details.push(`Changed: ${join(fields)}`);
    const listed = isSecrets ? " secrets" : "";
    if (added.length && type !== "groupsCreated" && type !== "tagsCreated")
        details.push(`Added${listed}: ${join(added)}`);
    if (removed.length) details.push(`Removed${listed}: ${join(removed)}`);
    if (reason) details.push(`Reason: ${REASONS[reason] ?? labelForType(reason).toLowerCase()}`);

    const detail = details.length ? details.join(" · ") : null;

    const headline = ((): string => {
        switch (type) {
            case "agentIndexed":
                return `${agentPhrase(data)} was indexed`;
            case "indexingSubmitted":
                return `${agentPhrase(data)} was submitted for indexing`;
            case "indexingFailed":
                return `Indexing ${agentPhrase(data)} failed`;
            case "descriptorDeleted":
                return `${agentPhrase(data)} was removed from the search index`;
            case "unknownPasswordReset": {
                const address = addressIn(data);
                return address
                    ? `A password reset was requested for ${address}, which is not a user`
                    : "A password reset was requested for an email address that is not a user";
            }
            case "failedSignIns": {
                const address = addressIn(data) ?? (n.userEmail?.trim() || null);
                return address
                    ? `Repeated failed sign-ins to ${address}`
                    : "Repeated failed sign-ins to an account";
            }
            case "agentServer": {
                const node = scalar(data.node);
                const who = node ? `Agent server ${quoted(node)}` : "An agent server";
                const event = scalar(data.event) ?? "";
                switch (event) {
                    case "started":
                        return `${who} started`;
                    case "runtimeUpdated":
                        return `${who} picked up the current runtime`;
                    case "stopped":
                    case "shutdown":
                        return `${who} stopped`;
                    case "":
                        return `${who} reported an event`;
                    default:
                        return `${who} has errors`;
                }
            }
            case "budgetUpdated": {
                const from = limitsIn(data.old);
                const to = limitsIn(data.new);
                if (from && to)
                    return `${agentPhrase(data)} run limits changed from ${from} to ${to}`;
                if (to) return `${agentPhrase(data)} run limits set to ${to}`;
                return `${agentPhrase(data)} run limits changed`;
            }
            case RETIRED_PROMPT_UPDATED: {
                const name = scalar(data.name);
                const agent = scalar(data.agent);
                const prompt = name ? `Prompt ${quoted(name)}` : "A prompt";
                const action = scalar(data.action);
                if (!agent) return `${prompt} ${actionVerb(action, false)}`;
                if (action === "created") return `${prompt} was added to ${quoted(agent)}`;
                if (action === "deleted") return `${prompt} was deleted from ${quoted(agent)}`;
                return `${prompt} of ${quoted(agent)} was updated`;
            }
            case "agentPublished":
                return scalar(data.action) === "created"
                    ? `${agentPhrase(data)} was published for the first time`
                    : `${agentPhrase(data)} was published`;
            case "agentDeleted":
                return `${agentPhrase(data)} was deleted`;
            case "promptsUpdated": {
                const agent = scalar(data.agent);
                return agent ? `Prompts of ${quoted(agent)} were updated` : "Prompts were updated";
            }
            case "groupsUpdated": {
                const from = groupsPhrase(data.old);
                const to = groupsPhrase(data.new);
                if (from && to) {
                    return `${agentPhrase(data)} changed from open to ${from} to open to ${to}`;
                }
                if (to) return `${agentPhrase(data)} opened to ${to}`;
                return `${agentPhrase(data)} groups changed`;
            }
            case "tagUpdated":
            case "titleUpdated": {
                const what = type === "tagUpdated" ? "tag" : "title";
                const from = scalar(data.old);
                const to = scalar(data.new);
                if (from && to) {
                    return `${agentPhrase(data)} ${what} changed from ${quoted(from)} to ${quoted(to)}`;
                }
                if (to) return `${agentPhrase(data)} ${what} set to ${quoted(to)}`;
                return `${agentPhrase(data)} ${what} changed`;
            }
            case "usersAdded":
                return `${users(data.count)} added`.replace(/^users/, "Users");
            case "usersDeleted":
                return `${users(data.count)} deleted`.replace(/^users/, "Users");
            case "userRolesUpdated":
                return `Role changed to ${rolePhrase(data.new)} for ${users(data.count)}`;
            case "userGroupsUpdated": {
                const to = groupsPhrase(data.new);
                return to
                    ? `Groups set to ${to} for ${users(data.count)}`
                    : `Groups cleared for ${users(data.count)}`;
            }
            case "serviceAccountCreated":
                return `Service account created with role ${rolePhrase(data.new)}`;
            case "serviceAccountRoleUpdated":
                return `Service account role changed to ${rolePhrase(data.new)}`;
            case "serviceAccountKeyRotated":
                return "Service account key rotated";
            case "serviceAccountDeleted":
                return "Service account deleted";
            case "groupsCreated":
                return added.length ? `Groups created: ${join(added)}` : "Groups created";
            case "groupRenamed": {
                const from = scalar(data.old);
                const to = scalar(data.new);
                return from && to
                    ? `Group ${quoted(from)} renamed to ${quoted(to)}`
                    : "A group was renamed";
            }
            case "groupDeleted": {
                const name = scalar(data.name);
                return name ? `Group ${quoted(name)} deleted` : "A group was deleted";
            }
            case "tagsCreated":
                if (added.length === 1) return `Tag ${quoted(added[0])} created`;
                return added.length ? `Tags created: ${join(added)}` : "Tags created";
            case "tagRenamed": {
                const from = scalar(data.old);
                const to = scalar(data.new);
                return from && to
                    ? `Tag ${quoted(from)} renamed to ${quoted(to)}`
                    : "A tag was renamed";
            }
            case "tagDeleted": {
                const name = scalar(data.name);
                return name ? `Tag ${quoted(name)} deleted` : "A tag was deleted";
            }
            case "tagEdited": {
                const name = scalar(data.name);
                const changed = tagFieldsChanged(data.old, data.new);
                const what = changed.length ? join(changed) : "label or description";
                return name ? `Tag ${quoted(name)}: ${what} changed` : `A tag's ${what} changed`;
            }
            case "profileGroupsUpdated": {
                const { subject } = partPhrase(data, "profile");
                const from = groupsPhrase(data.old) ?? "no groups";
                const to = groupsPhrase(data.new) ?? "no groups";
                return `Groups of ${subject} changed from ${from} to ${to}`;
            }
            default:
                break;
        }

        if (type) {
            const { subject, plural } = partPhrase(data, type);
            return `${subject} ${actionVerb(scalar(data.action), plural)}`;
        }

        const pairs = Object.entries(data)
            .map(([k, v]) => {
                const text = scalar(v) ?? (list(v).length ? join(list(v)) : null);
                return text ? `${k}: ${text}` : null;
            })
            .filter((p): p is string => p !== null);

        return pairs.length ? pairs.join(", ") : "Something changed";
    })();

    return {
        headline,
        detail,
        showUser:
            type !== "unknownPasswordReset" && type !== "failedSignIns" && type !== "agentServer",
    };
}
