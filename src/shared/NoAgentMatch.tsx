import { SearchX } from "lucide-react";
import { uiText } from "@/shared/uiText";

export function NoAgentMatch() {
    return (
        <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-dashed bg-card px-4 py-4"
        >
            <SearchX className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0">
                <p className="text-sm font-medium">No agent matches this request</p>
                <p className="text-sm text-muted-foreground">{uiText("search.noMatchHint")}</p>
            </div>
        </div>
    );
}
