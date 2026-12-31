import { Zap } from "lucide-react";
import type { AgentTitleModel } from "@/orval/tactet.schemas";

export function ConfirmAgentRun({ agent }: { agent: AgentTitleModel }) {
    return (
        <div role="status" aria-label="Confirm the agent run" className="grid gap-1.5 py-1">
            <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">Run this agent?</span>
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-0.5 text-xs font-medium">
                    <Zap className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                        {agent.agentTitle || agent.agentName}
                    </span>
                </span>
            </p>
            <p className="text-xs text-muted-foreground">
                <span className="pointer-coarse:hidden">
                    Press <b className="font-semibold">Enter</b> to run it, or type something else.
                </span>
                <span className="hidden pointer-coarse:inline">
                    Tap <b className="font-semibold">Send</b> to run it, or type something else.
                </span>
            </p>
        </div>
    );
}
