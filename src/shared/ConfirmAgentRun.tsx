import { type KeyboardEvent, useEffect, useRef } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AgentTitleModel } from "@/orval/tactet.schemas";

export function ConfirmAgentRun({
    agent,
    onRun,
    onCancel,
}: {
    agent: AgentTitleModel;
    onRun: () => void;
    onCancel: () => void;
}) {
    const runRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        runRef.current?.focus();
    }, [agent.agentName]);

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        onCancel();
    };

    return (
        <div
            role="group"
            aria-label="Confirm the agent run"
            onKeyDown={onKeyDown}
            className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3"
        >
            <p className="min-w-0 flex-1 text-sm">
                Run <span className="font-medium">{agent.agentTitle || agent.agentName}</span>?
            </p>
            <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button ref={runRef} type="button" size="sm" onClick={onRun}>
                    <Play className="h-4 w-4" aria-hidden />
                    Run
                </Button>
            </div>
        </div>
    );
}
