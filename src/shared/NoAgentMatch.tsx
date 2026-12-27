import { SearchX } from "lucide-react";
import { uiText } from "@/shared/uiText";

export function NoAgentMatch() {
    return (
        <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-dashed bg-card px-4 py-4"
        >
            <SearchX className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <p className="min-w-0 text-sm font-medium">{uiText("search.noMatch")}</p>
        </div>
    );
}
