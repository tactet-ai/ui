import type { AgentTitleModel } from "@/orval/tactet.schemas";

export type MatchOutcome =
    | { kind: "run"; agent: AgentTitleModel }
    | { kind: "confirm"; agent: AgentTitleModel }
    | { kind: "noMatch" };

export function decideSearch(
    agent: AgentTitleModel | null | undefined,
    confirmRun = true,
): MatchOutcome {
    if (!agent) return { kind: "noMatch" };
    return confirmRun ? { kind: "confirm", agent } : { kind: "run", agent };
}
