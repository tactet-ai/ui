import { useCallback, useEffect, useState, type ReactNode } from "react";
import * as API from "@/orval/tactet";
import type { AgentPromptModel } from "@/orval/tactet.schemas";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { HoverTip } from "@/shared/HoverTip";
import { Composer } from "@/shared/Composer";
import { errorText } from "@/shared/apiError";
import { DRAFT_HELP_MAX, DRAFT_HELP_MIN, missingProfileKinds } from "@/shared/draftHelpPrompt";
import { uiText } from "@/shared/uiText";
import { AlertTriangle, CircleCheck, Loader2, Sparkles } from "lucide-react";

const REPLACED_NOTICE_MS = 3000;
const ADDED_PROMPTS_NOTICE_MS = 8000;

function addedPromptsNotice(names: string[]): string {
    const label =
        names.length === 1 ? uiText("aiAssist.addedPrompt") : uiText("aiAssist.addedPrompts");
    return `${label} ${names.join(", ")}`;
}

export function DraftAiPanel({
    draftid,
    onBeforeSend,
    onReplace,
    onBusyChange,
    onNeedsProfiles,
    profiles,
    blockedReason,
}: {
    draftid: string;
    profiles?: ReactNode;
    onBeforeSend: () => Promise<boolean>;
    onReplace: (definition: string, newPrompts: Record<string, AgentPromptModel>) => void;
    onBusyChange?: (busy: boolean) => void;
    onNeedsProfiles?: (kinds: string[]) => void;
    blockedReason?: string | null;
}) {
    const [prompt, setPrompt] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [replacedAt, setReplacedAt] = useState<number | null>(null);
    const [addedPrompts, setAddedPrompts] = useState<string[]>([]);

    useEffect(() => {
        onBusyChange?.(busy);
    }, [busy, onBusyChange]);

    useEffect(() => {
        if (replacedAt === null) return;
        const timer = window.setTimeout(
            () => {
                setReplacedAt(null);
                setAddedPrompts([]);
            },
            addedPrompts.length > 0 ? ADDED_PROMPTS_NOTICE_MS : REPLACED_NOTICE_MS,
        );
        return () => window.clearTimeout(timer);
    }, [replacedAt, addedPrompts.length]);

    const tooShort = prompt.trim().length < DRAFT_HELP_MIN;

    const send = useCallback(async () => {
        if (tooShort || busy || blockedReason) return;
        setBusy(true);
        setError(null);
        onNeedsProfiles?.([]);
        try {
            if (!(await onBeforeSend())) return;
            const resp = await API.draftHelp({ draftid: draftid, userPrompt: prompt.trim() });
            if (!resp.success) {
                setError(resp.error?.message || "The AI could not answer.");
                onNeedsProfiles?.(missingProfileKinds(resp.error));
                return;
            }
            const written = (resp.agentDefinition ?? "").trim();
            if (!written) {
                setError(uiText("aiAssist.emptyAnswer"));
                return;
            }
            const newPrompts = resp.agentPrompts ?? {};
            onReplace(written, newPrompts);
            setPrompt("");
            setAddedPrompts(Object.keys(newPrompts));
            setReplacedAt(Date.now());
        } catch (e) {
            setError(errorText(e, "The AI could not answer."));
        } finally {
            setBusy(false);
        }
    }, [tooShort, busy, blockedReason, onBeforeSend, draftid, prompt, onReplace, onNeedsProfiles]);

    const note = error
        ? null
        : busy
          ? uiText("aiAssist.working")
          : tooShort && prompt
            ? uiText("aiAssist.tooShort")
            : null;

    return (
        <div data-ai-assist className="space-y-2">
            <Composer
                id="ai-assist-prompt"
                aria-label={uiText("aiAssist.inputLabel")}
                rows={1}
                className="field-sizing-content max-h-48 min-h-9"
                placeholder={uiText("aiAssist.placeholder")}
                value={prompt}
                maxLength={DRAFT_HELP_MAX}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        e.preventDefault();
                        void send();
                    }
                }}
                disabled={busy}
                options={
                    <>
                        <span className="inline-flex shrink-0 items-center gap-1 px-1 text-xs font-medium text-primary">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden />
                            Build with AI
                        </span>
                        {profiles}
                    </>
                }
                action={
                    <HoverTip
                        tip={blockedReason ?? "Ctrl+Enter / ⌘⏎"}
                        wrap={Boolean(blockedReason)}
                    >
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => void send()}
                            disabled={busy || tooShort || Boolean(blockedReason)}
                        >
                            {busy ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            ) : (
                                <Sparkles className="h-4 w-4" aria-hidden />
                            )}
                            {busy ? "Writing…" : "Send"}
                        </Button>
                    </HoverTip>
                }
            />
            {note ? <p className="px-1 text-xs text-muted-foreground">{note}</p> : null}
            {replacedAt !== null ? (
                <p
                    role="status"
                    className="animate-in fade-in flex items-center gap-1.5 px-1 text-xs text-muted-foreground duration-200"
                >
                    <CircleCheck className="h-3.5 w-3.5 text-primary" aria-hidden />
                    {uiText("aiAssist.replaced")}
                    {addedPrompts.length > 0 ? ` ${addedPromptsNotice(addedPrompts)}` : ""}
                </p>
            ) : null}
            {error ? (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" aria-hidden />
                    <AlertTitle className="line-clamp-none font-normal">{error}</AlertTitle>
                </Alert>
            ) : null}
        </div>
    );
}
