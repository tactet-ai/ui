import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import * as API from "@/orval/tactet";
import type {
    AgentTitleModel,
    ContentPartApi,
    ConversationElementModel,
    ExecAgentResponseModel,
    ExecuteAgentModel,
} from "@/orval/tactet.schemas";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Trash2 } from "lucide-react";
import { SendButton } from "@/shared/SendButton";
import { Composer } from "@/shared/Composer";
import { useJsonStream, type StreamJsonMessage } from "@/shared/useJsonStream";
import { AskInputsForm, type AskBlockAnswers, type AskBlocks } from "@/shared/AskInputsForm";
import { hasAskBlocks } from "@/shared/askBlocks";
import { decideSearch } from "@/shared/agentSearch";
import { getUiConfig } from "@/shared/uiConfig";
import { searchRequest } from "@/shared/searchOptions";
import { NoAgentMatch } from "@/shared/NoAgentMatch";
import { ConfirmAgentRun } from "@/shared/ConfirmAgentRun";
import { SafeContent } from "@/shared/SafeContent";
import * as UI from "@/shared/uistate";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BackButton } from "@/shared/BackButton";
import { DeleteConversationDialog } from "@/shared/DeleteConversationDialog";
import { resetPagedList } from "@/shared/pagedList";
import { signalTabAttention } from "@/shared/tabAttention";
import { errorText } from "@/shared/apiError";
import { uiText } from "@/shared/uiText";

function formatFullLocal(epochMs: number): string {
    const d = new Date(epochMs);
    return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

type PayloadType = {
    request?: string;
    convid?: string;
    agentName?: string;
    agentTitle?: string;
};

type AgentRef = { agentName: string; agentTitle: string };

const titleOf = (o: { agentName?: string | null; agentTitle?: string | null } | null | undefined) =>
    o?.agentTitle || o?.agentName || "";

type ConversationTurn = ConversationElementModel & {
    _final?: ExecAgentResponseModel | null;
};

type LiveTurn = {
    request: string;
    agentName: string;
    agentTitle: string;
    startedAt: number;
    parts: ContentPartApi[];
    progressText: string;
    final?: ExecAgentResponseModel | null;
};

type PendingAsk = {
    askInput: AskBlocks;
    agentName: string;
    agentTitle: string;
};

function renderPart(part: ContentPartApi, idx: number) {
    return <SafeContent key={idx} part={part} />;
}

function FinalSummary({ final }: { final: ExecAgentResponseModel }) {
    if (!final) return null;

    const hasError = !final.success && !!final.error?.message;
    if (!hasError) return null;

    return (
        <div className="rounded-lg border bg-background/50 p-3 space-y-2">
            <div className="text-sm text-rose-700 dark:text-rose-300">{final.error?.message}</div>
        </div>
    );
}

function RequestBubble({ request, at }: { request: string; at: number }) {
    return (
        <div className="flex justify-end">
            <div className="w-full max-w-[72ch] rounded-2xl border bg-accent/40 px-4 py-3 text-foreground shadow-sm">
                <div className="safe-prose prose prose-sm max-w-none break-words whitespace-pre-wrap">
                    {request}
                </div>
                <div className="mt-1 text-right text-xs text-muted-foreground">
                    {formatFullLocal(at)}
                </div>
            </div>
        </div>
    );
}

function ResponseBubble({
    agentName,
    agentTitle,
    at,
    parts,
    final,
    progressText,
    running = false,
    onStop,
}: {
    agentName: string;
    agentTitle?: string;
    at: number;
    parts: ContentPartApi[];
    final?: ExecAgentResponseModel | null;
    progressText?: string;
    running?: boolean;
    onStop?: () => void;
}) {
    const progressDisplay = !final ? (progressText ?? "") : "";

    return (
        <div className="flex justify-start">
            <div className="w-full max-w-[72ch] py-1 text-foreground">
                <div className="space-y-3">
                    <div className="max-w-none text-foreground">
                        {parts.map((p, idx) => renderPart(p, idx))}
                    </div>

                    {progressDisplay && (
                        <div className="flex items-start gap-2 text-xs text-muted-foreground">
                            <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center">
                                <Loader2 className="size-4 animate-spin" />
                            </span>
                            <span className="whitespace-pre-wrap break-words leading-5">
                                {progressDisplay}
                            </span>
                        </div>
                    )}

                    {!!final && <FinalSummary final={final} />}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    {running && (
                        <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 py-1 pl-3 pr-1 text-xs text-muted-foreground shadow-sm">
                            <span className="relative flex h-2.5 w-2.5 shrink-0">
                                <span className="absolute inline-flex h-full w-full rounded-full bg-primary/25 animate-ping" />
                                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary/70" />
                            </span>
                            <span className="font-medium text-foreground/80">
                                Running: {agentTitle ?? agentName}
                            </span>
                            {onStop ? (
                                <button
                                    type="button"
                                    onClick={onStop}
                                    className="rounded-full px-2 py-0.5 font-medium text-destructive transition-colors hover:bg-destructive/10"
                                >
                                    Stop
                                </button>
                            ) : null}
                        </div>
                    )}

                    <div className="text-xs text-muted-foreground">
                        {agentTitle || agentName} · {formatFullLocal(at)}
                    </div>
                </div>
            </div>
        </div>
    );
}

function openAskOf(turns: ConversationElementModel[]): PendingAsk | null {
    const last = turns.at(-1);
    if (!last || last.resultCode !== "ask" || !hasAskBlocks(last.askInput)) return null;
    return {
        askInput: last.askInput,
        agentName: last.response?.agentName ?? "",
        agentTitle: titleOf(last.response),
    };
}

let matchedAgentName: string | null = null;
let matchedAgentTitle: string | null = null;

export default function SearchConversationModule() {
    const payload = UI.useModulePayload<PayloadType>() ?? {};
    const initialRequest = payload.request;
    const initialConvid = payload.convid ?? null;
    const initialAgentName = payload.agentName ?? null;

    const [convid, setConvidState] = useState<string | null>(initialConvid);
    const convidRef = useRef<string | null>(null);
    const mountedRef = useRef(true);
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);
    const setConvid = (id: string | null) => {
        convidRef.current = id;
        setConvidState(id);
        if (mountedRef.current) UI.updatePayload({ convid: id ?? undefined });
    };
    const runIdRef = useRef(0);
    const [conversation, setConversation] = useState<ConversationTurn[]>([]);

    const liveRef = useRef<LiveTurn | null>(null);

    const [loadingAgentExec, setLoadingAgentExec] = useState(false);

    const [searchBox1, setSearchBox1] = useState("");
    const [live, setLive] = useState<LiveTurn | null>(null);
    useEffect(() => {
        liveRef.current = live;
    }, [live]);

    const { start, cancel, detach } = useJsonStream<ExecAgentResponseModel>();

    const lastConversationSizeRef = useRef(0);

    const [pendingAsk, setPendingAsk] = useState<PendingAsk | null>(null);
    const askBeforeRunRef = useRef<PendingAsk | null>(null);
    const answeringRef = useRef(false);

    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const deleteThisConversation = async () => {
        setConfirmDelete(false);
        if (!convid) return;
        setDeleting(true);
        try {
            const resp = await API.deleteConversation({ convid });
            if (!resp.success) {
                toast.error(resp.error?.message || "Failed to delete the conversation");
                return;
            }
            resetPagedList("searchHistory");
            UI.openModule("SearchHistory");
        } catch (e) {
            toast.error(errorText(e, "Failed to delete the conversation"));
        } finally {
            setDeleting(false);
        }
    };

    const [followupNoMatch, setFollowupNoMatch] = useState(false);
    const [toConfirm, setToConfirm] = useState<AgentTitleModel | null>(null);
    const followupRef = useRef<HTMLTextAreaElement>(null);
    const focusFollowup = useRef(false);
    const [matching, setMatching] = useState(false);

    const canSubmit = !loadingAgentExec && !matching;

    useEffect(() => {
        if (!canSubmit || !focusFollowup.current) return;
        focusFollowup.current = false;
        followupRef.current?.focus();
    });

    useEffect(() => {
        const scrollEl = document.scrollingElement ?? document.documentElement;
        if (!scrollEl) return;

        const isNewConversation = lastConversationSizeRef.current === 0 && conversation.length > 0;

        const behavior: ScrollBehavior = isNewConversation ? "smooth" : "auto";

        requestAnimationFrame(() => {
            scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior });
            lastConversationSizeRef.current = conversation.length;
        });
    }, [conversation.length]);

    useEffect(() => {
        const scrollEl = document.scrollingElement ?? document.documentElement;
        if (!scrollEl) return;

        requestAnimationFrame(() => {
            scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: "auto" });
        });
    }, [live?.progressText, live?.parts.length]);

    useEffect(() => {
        if (!initialConvid || initialConvid === convidRef.current) return;
        runIdRef.current += 1;
        detach();
        convidRef.current = initialConvid;
        setConvidState(initialConvid);
        setConversation([]);
        setLive(null);
        setLoadingAgentExec(false);
        setPendingAsk(null);
        askBeforeRunRef.current = null;
        setFollowupNoMatch(false);
        setToConfirm(null);
        let current = true;
        (async () => {
            try {
                const resp = await API.getConversation({ convid: initialConvid });
                if (!current) return;

                if (!resp.success) {
                    toast.error(resp.error?.message ?? "Failed to load conversation");
                    UI.goBack("SearchHistory");
                    return;
                }
                setConversation(resp.conversation ?? []);
                const lastTurn = (resp.conversation ?? []).at(-1);
                matchedAgentName = lastTurn?.response?.agentName ?? initialAgentName ?? null;
                matchedAgentTitle = titleOf(lastTurn?.response) || matchedAgentName;
                setPendingAsk(openAskOf(resp.conversation ?? []));
                setSearchBox1("");
            } catch {
                if (!current) return;
                toast.error("Failed to load conversation");
                UI.goBack("SearchHistory");
            }
        })();
        return () => {
            current = false;
        };
    }, [initialConvid]);

    const reloadConversation = async (id: string | null) => {
        if (!id) return;
        try {
            const resp = await API.getConversation({ convid: id });
            if (!resp.success) return;
            setConversation(resp.conversation ?? []);
            setPendingAsk(openAskOf(resp.conversation ?? []));
        } catch {
            toast.error("Failed to load conversation");
        }
    };

    const handleStreamMessage = (m: StreamJsonMessage<ExecAgentResponseModel>) => {
        if (m.type === "progress") {
            const nextValue = (m.value ?? "").trim();
            if (!nextValue) return;

            setLive((prev) =>
                prev
                    ? {
                          ...prev,
                          progressText: prev.progressText
                              ? `${prev.progressText}\n${nextValue}`
                              : nextValue,
                      }
                    : prev,
            );
            return;
        }

        if (m.type === "data") {
            setLive((prev) => (prev ? { ...prev, parts: [...prev.parts, m.value] } : prev));
            return;
        }

        if (m.type === "agent") {
            const resp: ExecAgentResponseModel = m.value;

            const askInput =
                resp.resultCode === "ask" && hasAskBlocks(resp.askInput) ? resp.askInput : null;
            const asking = !!askInput;

            signalTabAttention(
                asking ? "Input needed" : resp.success ? "Result ready" : "Run failed",
            );
            if (resp.convid && resp.convid !== convidRef.current) setConvid(resp.convid);
            matchedAgentName = resp.agentName ?? liveRef.current?.agentName ?? null;
            matchedAgentTitle =
                resp.agentTitle || liveRef.current?.agentTitle || matchedAgentName || null;

            if (asking) {
                setLoadingAgentExec(false);
                setLive((prev) => {
                    if (!prev) return null;

                    const agentName = resp.agentName ?? prev.agentName;
                    const turn: ConversationTurn = {
                        request: prev.request,
                        respondedAt: Date.now(),
                        resultCode: resp.resultCode || "ask",
                        response: {
                            agentName,
                            agentTitle: resp.agentTitle || prev.agentTitle,
                            parts: prev.parts,
                        },
                        _final: resp,
                    };

                    setConversation((cprev) => [...cprev, turn]);
                    return null;
                });

                setPendingAsk({
                    askInput,
                    agentName: resp.agentName ?? matchedAgentName ?? "",
                    agentTitle: matchedAgentTitle ?? titleOf(resp),
                });
                setSearchBox1("");
                return;
            }

            const askBefore = askBeforeRunRef.current;
            askBeforeRunRef.current = null;
            setPendingAsk(
                resp.success || resp.resultCode === "unknownConversation" ? null : askBefore,
            );

            if (resp.resultCode === "conversationChanged") {
                setLoadingAgentExec(false);
                setPendingAsk(null);
                toast.error(
                    resp.error?.message ??
                        "The conversation changed while the agent was running. Try again.",
                );
                setSearchBox1(liveRef.current?.request ?? "");
                setLive(null);
                void reloadConversation(resp.convid ?? convid);
                return;
            }

            if (!resp.success) {
                setLoadingAgentExec(false);
                if (resp.resultCode === "unknownConversation" && !answeringRef.current) {
                    setConvid(null);
                }
                toast.error(resp.error?.message ?? "The agent could not be run. Try again.");
                setLive((prev) =>
                    prev
                        ? {
                              ...prev,
                              agentTitle: resp.agentTitle || prev.agentTitle,
                              progressText: "",
                              final: resp,
                          }
                        : prev,
                );
                return;
            }

            setLoadingAgentExec(false);
            setLive((prev) => {
                if (!prev) return null;

                const respondedAt = Date.now();
                const agentName = resp.agentName ?? prev.agentName;

                const turn: ConversationTurn = {
                    request: prev.request,
                    respondedAt,
                    resultCode: resp.resultCode || "success",
                    response: {
                        agentName,
                        agentTitle: resp.agentTitle || prev.agentTitle,
                        parts: prev.parts,
                    },
                    _final: resp,
                };

                setConversation((cprev) => [...cprev, turn]);

                return null;
            });

            setSearchBox1("");
        }
    };

    useEffect(() => {
        if (!initialRequest || initialConvid || conversation.length > 0) return;

        if (!payload.agentName) {
            toast.error("Missing agent name for this request");
            return;
        }

        const agent = {
            agentName: payload.agentName,
            agentTitle: payload.agentTitle || payload.agentName,
        };
        matchedAgentName = agent.agentName;
        matchedAgentTitle = agent.agentTitle;
        void handleSubmitAgentExec(agent, initialRequest);
    }, [initialRequest, initialConvid, conversation.length, payload.agentName]);

    const runConfirmed = (agent: AgentTitleModel) => {
        setToConfirm(null);
        void handleSubmitAgentExec({ agentName: agent.agentName, agentTitle: titleOf(agent) });
    };

    const submitFollowup = async () => {
        if (toConfirm) return runConfirmed(toConfirm);
        const q = searchBox1.trim();
        if (!q || !canSubmit) return;

        const options = getUiConfig().search;

        setFollowupNoMatch(false);
        setToConfirm(null);
        setMatching(true);
        try {
            const resp = await API.search(searchRequest(q, options));
            if (!resp.success) {
                toast.error(resp.error?.message || "Could not search for a matching agent.");
                return;
            }
            const outcome = decideSearch(resp.agent, options.confirmRun);
            if (outcome.kind === "run") {
                void handleSubmitAgentExec({
                    agentName: outcome.agent.agentName,
                    agentTitle: titleOf(outcome.agent),
                });
            } else if (outcome.kind === "confirm") {
                setToConfirm(outcome.agent);
                focusFollowup.current = true;
            } else setFollowupNoMatch(true);
        } catch (e) {
            toast.error(errorText(e, "Could not search for a matching agent."));
        } finally {
            setMatching(false);
        }
    };

    const onTextareaEnter = (submit: () => void) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
        }
    };

    const handleSubmitAgentExec = async (
        agentOverride: AgentRef | null = null,
        queryOverride?: string,
        answers?: AskBlockAnswers,
    ) => {
        const sb = searchBox1.trim();
        const fallbackQuery =
            conversation.length > 0 ? conversation[conversation.length - 1].request : "";
        const q = (queryOverride ?? "").trim() || (sb === "" ? fallbackQuery : sb);
        const agentName = agentOverride?.agentName ?? matchedAgentName;

        if (!q || !agentName) return;

        const agentTitle = agentOverride?.agentTitle || matchedAgentTitle || agentName;

        matchedAgentName = agentName;
        matchedAgentTitle = agentTitle;

        resetPagedList("searchHistory");

        answeringRef.current = !!answers;
        askBeforeRunRef.current = pendingAsk;
        setPendingAsk(null);
        const restoreAsk = () => {
            setPendingAsk(askBeforeRunRef.current);
            askBeforeRunRef.current = null;
        };

        setLoadingAgentExec(true);
        setLive({
            request: q,
            agentName,
            agentTitle,
            startedAt: Date.now(),
            parts: [],
            progressText: "",
            final: null,
        });

        const runId = ++runIdRef.current;
        const mine = () => runId === runIdRef.current;
        try {
            start({
                url: API.getExecAgentUrl(),
                body: {
                    ...(convid ? { convid } : {}),
                    inputs: answers ?? { request: q },
                    agentName,
                    stream: true,
                } satisfies ExecuteAgentModel,
                onMessage: (msg) => {
                    if (mine()) handleStreamMessage(msg);
                },
                onError: (err) => {
                    if (!mine()) return;
                    signalTabAttention("Search failed");
                    const message = errorText(err, uiText("run.connectionLost"));
                    setLive((prev) =>
                        prev
                            ? {
                                  ...prev,
                                  progressText: "",
                                  final: { success: false, error: { message, data: {} } },
                              }
                            : prev,
                    );
                    restoreAsk();
                },
                onClose: ({ cancelled }) => {
                    resetPagedList("searchHistory");
                    if (!mine()) return;
                    setLoadingAgentExec(false);
                    if (!cancelled) return;
                    setLive(null);
                    restoreAsk();
                    toast.info(uiText("search.runCancelled"));
                },
            });
        } catch {
            setLoadingAgentExec(false);
            toast.error("The agent run failed.");
            setLive(null);
            restoreAsk();
        }
    };

    const [confirmCancel, setConfirmCancel] = useState(false);

    const requestCancel = () => {
        if ((live?.parts.length ?? 0) > 0) {
            setConfirmCancel(true);
            return;
        }
        cancel();
    };

    const followupPlaceholder = pendingAsk
        ? "Answer the question above, or make a new request"
        : "Make a follow-up request";

    const renderedConversation = useMemo(() => {
        let lastShownQuery: string | null = null;

        const items = conversation.map((turn, i) => {
            const parts = turn.response?.parts ?? [];
            const trimmed = (turn.request ?? "").trim();
            const showQueryBubble =
                trimmed.length > 0 && (lastShownQuery === null || trimmed !== lastShownQuery);
            if (showQueryBubble) lastShownQuery = trimmed;

            return { turn, i, parts, showQueryBubble };
        });

        return { items, lastShownQuery };
    }, [conversation]);

    return (
        <div className="w-full h-full flex flex-col">
            <DeleteConversationDialog
                open={confirmDelete}
                title=""
                onOpenChange={setConfirmDelete}
                onConfirm={() => void deleteThisConversation()}
            />

            <Card className="w-full h-full flex flex-col">
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                    <CardTitle>Conversation</CardTitle>
                    <div className="flex items-center gap-2">
                        {convid ? (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setConfirmDelete(true)}
                                disabled={deleting}
                            >
                                <Trash2 className="mr-2 h-3.5 w-3.5" />
                                {deleting ? "Deleting…" : "Delete"}
                            </Button>
                        ) : null}
                        <BackButton fallback="SearchHistory" label="Back" />
                    </div>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col min-h-0 gap-3">
                    {(conversation.length > 0 || !!live) && (
                        <ScrollArea className="flex-1 rounded-2xl border bg-background/40 p-4 text-foreground shadow-sm">
                            <div className="space-y-6">
                                {renderedConversation.items.map((rt) => {
                                    const turn = rt.turn;
                                    const i = rt.i;

                                    return (
                                        <div key={i} className="space-y-2">
                                            {rt.showQueryBubble && (
                                                <RequestBubble
                                                    request={turn.request}
                                                    at={turn.respondedAt}
                                                />
                                            )}

                                            <ResponseBubble
                                                agentName={turn.response.agentName ?? ""}
                                                agentTitle={titleOf(turn.response)}
                                                at={turn.respondedAt}
                                                parts={rt.parts}
                                                final={turn._final ?? null}
                                            />
                                        </div>
                                    );
                                })}

                                {live && (
                                    <div className="space-y-2">
                                        {(() => {
                                            const lastQ = (
                                                renderedConversation.lastShownQuery ?? ""
                                            ).trim();
                                            const liveQ = (live.request ?? "").trim();
                                            const showLiveQuery = !lastQ || liveQ !== lastQ;
                                            return showLiveQuery ? (
                                                <RequestBubble
                                                    request={live.request}
                                                    at={live.startedAt}
                                                />
                                            ) : null;
                                        })()}
                                        <ResponseBubble
                                            agentName={live.agentName}
                                            agentTitle={live.agentTitle}
                                            at={Date.now()}
                                            parts={live.parts}
                                            final={live.final ?? null}
                                            progressText={live.progressText}
                                            running={!live.final}
                                            onStop={loadingAgentExec ? requestCancel : undefined}
                                        />
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    )}

                    {pendingAsk ? (
                        <div className="pt-2">
                            <AskInputsForm
                                askInput={pendingAsk.askInput}
                                agentTitle={pendingAsk.agentTitle}
                                disabled={!canSubmit}
                                onSubmit={(answers) => {
                                    const ask = pendingAsk;
                                    matchedAgentName = ask.agentName;
                                    matchedAgentTitle = ask.agentTitle;
                                    void handleSubmitAgentExec(ask, undefined, answers);
                                }}
                            />
                        </div>
                    ) : null}

                    <div className="space-y-2 pt-2 border-t">
                        <div>
                            <Composer
                                rows={3}
                                placeholder={followupPlaceholder}
                                value={searchBox1}
                                onChange={(e) => {
                                    setSearchBox1(e.target.value);
                                    setFollowupNoMatch(false);
                                    setToConfirm(null);
                                }}
                                ref={followupRef}
                                onKeyDown={(e) => {
                                    if (e.key === "Escape" && toConfirm) {
                                        e.preventDefault();
                                        setToConfirm(null);
                                        return;
                                    }
                                    onTextareaEnter(() => void submitFollowup())(e);
                                }}
                                disabled={!canSubmit}
                                action={
                                    <SendButton
                                        onClick={() => void submitFollowup()}
                                        disabled={!canSubmit || !searchBox1.trim()}
                                        busy={matching}
                                    />
                                }
                            />
                        </div>

                        <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Cancel this run?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        The agent stops and everything it has produced is discarded
                                        — this run will not appear in your history.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Keep running</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() => {
                                            setConfirmCancel(false);
                                            cancel();
                                        }}
                                    >
                                        Cancel run
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>

                        {followupNoMatch ? <NoAgentMatch /> : null}
                        {toConfirm ? <ConfirmAgentRun agent={toConfirm} /> : null}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
