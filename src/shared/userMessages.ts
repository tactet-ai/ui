import type { UserMessage } from "@/orval/tactet.schemas";

const KEYS: Record<keyof UserMessage, true> = {
    agentProblem: true,
    serviceRetry: true,
    timeLimit: true,
    costLimit: true,
    agentStopped: true,
    conversationExpired: true,
    noOpenQuestion: true,
    agentUpdatedDuringAsk: true,
    conversationNotSaved: true,
    systemIssue: true,
    hooksNotLoaded: true,
    noOutput: true,
    agentFailed: true,
    agentTimedOut: true,
    sessionExpired: true,
};

export const USER_MESSAGE_KEYS = Object.keys(KEYS) as (keyof UserMessage)[];

export function userMessageText(value: UserMessage | null | undefined): string {
    return value && Object.keys(value).length > 0 ? JSON.stringify(value, null, 2) : "";
}

export function parseUserMessage(
    text: string,
    what: string,
): { ok: true; value: UserMessage } | { ok: false; error: string } {
    const trimmed = text.trim();
    if (!trimmed) return { ok: true, value: {} };
    let parsed: unknown;
    try {
        parsed = JSON.parse(trimmed);
    } catch {
        return { ok: false, error: `${what} must be valid JSON.` };
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { ok: false, error: `${what} must be a JSON object.` };
    }
    const entries = Object.entries(parsed as Record<string, unknown>);
    const unknown = entries.map(([k]) => k).filter((k) => !Object.hasOwn(KEYS, k));
    if (unknown.length > 0) {
        return {
            ok: false,
            error: `${what} has keys that are not user messages: ${unknown.join(", ")}.`,
        };
    }
    const notText = entries.filter(([, v]) => typeof v !== "string").map(([k]) => k);
    if (notText.length > 0) {
        return { ok: false, error: `${what} must hold text for ${notText.join(", ")}.` };
    }
    return { ok: true, value: parsed as UserMessage };
}
