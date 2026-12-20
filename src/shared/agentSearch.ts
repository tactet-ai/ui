import type { AgentTitleModel } from "@/orval/tactet.schemas";

export type MatchOutcome = { kind: "run"; agentName: string } | { kind: "noMatch" };

export function decideSearch(agent: AgentTitleModel | null | undefined): MatchOutcome {
    return agent ? { kind: "run", agentName: agent.agentName } : { kind: "noMatch" };
}
