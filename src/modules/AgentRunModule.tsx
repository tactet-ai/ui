import { type KeyboardEvent, useCallback, useState } from "react";
import * as UI from "@/shared/uistate";
import { BackButton } from "@/shared/BackButton";
import { toast } from "sonner";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SendButton } from "@/shared/SendButton";
import { Composer } from "@/shared/Composer";
import { UpdatedBy } from "@/shared/UpdatedBy";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { uiText } from "@/shared/uiText";

export default function AgentRunModule() {
    const payload = UI.useModulePayload<UI.AgentPayloadType>();
    const agentName = payload?.agentName ?? "";
    const [query, setQuery] = useState<string>("");

    const canSubmit = query.trim().length > 0;

    const handleSubmit = useCallback(async () => {
        if (!agentName) {
            toast.error("Missing agent name.");
            return;
        }
        if (!canSubmit) return;
        const q = query.trim();
        if (!q) return;
        UI.openInPlace("SearchConversation", {
            request: q,
            agentName,
            agentTitle: payload?.agentTitle,
        });
    }, [agentName, canSubmit, query, payload?.agentTitle]);

    const onKeyDown = useCallback(
        (e: KeyboardEvent<HTMLTextAreaElement>) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (canSubmit) void handleSubmit();
            }
        },
        [canSubmit, handleSubmit],
    );

    const title = payload?.agentTitle ? `${payload.agentTitle} (${agentName})` : agentName;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                <div className="min-w-0 space-y-1">
                    <ModuleCardTitle title={title} help="agent-run" />
                    <UpdatedBy obj={payload} />
                </div>

                <BackButton fallback="Agents" />
            </CardHeader>

            <CardContent>
                <Composer
                    id="searchbox3"
                    aria-label="Request for this agent"
                    placeholder={uiText("placeholder.agentRunQuery")}
                    rows={2}
                    className="field-sizing-content max-h-60 min-h-[64px] text-base leading-relaxed"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={onKeyDown}
                    action={<SendButton onClick={handleSubmit} disabled={!canSubmit} />}
                />
            </CardContent>
        </Card>
    );
}
