import { type KeyboardEvent, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import type {
    ConfigPartResponseModelSecretUsage,
    SecretProfileRefModel,
    SecretUsageModel,
} from "@/orval/tactet.schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { FieldLabel } from "@/shared/FieldLabel";
import { textMatches } from "@/shared/columnSort";
import * as UI from "@/shared/uistate";

const CHIPS_SHOWN = 6;

const PROFILE_PAGES: Record<string, { module: UI.ModuleKey; kind: string }> = {
    llm: { module: "LlmProfileDetail", kind: "LLM" },
    api: { module: "ApiConfigDetail", kind: "API" },
    db: { module: "DbConfigDetail", kind: "Database" },
    mcp: { module: "MCPConfigDetail", kind: "MCP" },
};

type Reader = { key: string; label: string; kind: string; open?: () => void };

function readersOf(usage: SecretUsageModel | undefined): Reader[] {
    const agents: Reader[] = (usage?.agents ?? []).map((agentName) => ({
        key: `agent:${agentName}`,
        label: agentName,
        kind: "Agent",
        open: () => UI.openSubModule("AgentView", { agentName }),
    }));
    const profiles: Reader[] = (usage?.profiles ?? []).map((p: SecretProfileRefModel) => {
        const page = PROFILE_PAGES[p.part];
        return {
            key: `${p.part}:${p.name}`,
            label: p.name,
            kind: `${page?.kind ?? p.part} profile`,
            open: page ? () => UI.openSubModule(page.module, { name: p.name }) : undefined,
        };
    });
    return [...agents, ...profiles];
}

function UsedBy({ readers }: { readers: Reader[] }) {
    const [showAll, setShowAll] = useState(false);
    if (readers.length === 0) return <span className="text-muted-foreground">Not used</span>;
    const shown = showAll ? readers : readers.slice(0, CHIPS_SHOWN);
    return (
        <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            {shown.map((r) =>
                r.open ? (
                    <button
                        key={r.key}
                        type="button"
                        title={r.kind}
                        aria-label={`${r.kind} ${r.label}`}
                        className="rounded border px-1.5 py-0.5 hover:bg-accent hover:text-foreground"
                        onClick={r.open}
                    >
                        {r.label}
                    </button>
                ) : (
                    <span key={r.key} title={r.kind} className="rounded border px-1.5 py-0.5">
                        {r.label}
                    </span>
                ),
            )}
            {readers.length > CHIPS_SHOWN ? (
                <button
                    type="button"
                    className="rounded px-1 py-0.5 hover:bg-accent hover:text-foreground"
                    onClick={() => setShowAll((v) => !v)}
                >
                    {showAll ? "Show fewer" : `+${readers.length - CHIPS_SHOWN} more`}
                </button>
            ) : null}
        </div>
    );
}

function splitNames(text: string): string[] {
    return text
        .split(/[\s,;]+/)
        .map((n) => n.trim())
        .filter(Boolean);
}

export function SecretNames({
    names,
    saved,
    usage,
    onChange,
    label,
    help,
    readOnly = false,
    disabled = false,
}: {
    names: string[];
    saved: string[];
    usage: ConfigPartResponseModelSecretUsage | undefined;
    onChange: (names: string[]) => void;
    label: string;
    help?: string;
    readOnly?: boolean;
    disabled?: boolean;
}) {
    const [draft, setDraft] = useState("");
    const [message, setMessage] = useState<string | null>(null);
    const [filter, setFilter] = useState("");
    const [onlyUnused, setOnlyUnused] = useState(false);

    const rows = useMemo(
        () =>
            [...names]
                .sort((a, b) => a.localeCompare(b))
                .map((name) => {
                    const isSaved = saved.includes(name);
                    return { name, isSaved, readers: isSaved ? readersOf(usage?.[name]) : [] };
                }),
        [names, saved, usage],
    );
    const unusedCount = rows.filter((r) => r.isSaved && r.readers.length === 0).length;
    const shown = rows.filter(
        (r) =>
            textMatches(filter, r.name, ...r.readers.map((x) => x.label)) &&
            (!onlyUnused || (r.isSaved && r.readers.length === 0)),
    );

    const add = () => {
        const wanted = splitNames(draft);
        if (wanted.length === 0) {
            setMessage("Type one or more secret names to add.");
            return;
        }
        const fresh = [...new Set(wanted)].filter((n) => !names.includes(n));
        const repeated = [...new Set(wanted)].filter((n) => names.includes(n));
        if (fresh.length) onChange([...names, ...fresh]);
        setDraft("");
        setMessage(repeated.length ? `Already on the list: ${repeated.join(", ")}.` : null);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key !== "Enter" || e.shiftKey) return;
        e.preventDefault();
        add();
    };

    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <FieldLabel help={help} htmlFor="secretNameFilter">
                    {label}
                </FieldLabel>
                <span className="text-sm text-muted-foreground">({names.length})</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <Input
                    id="secretNameFilter"
                    aria-label="Filter secret names"
                    placeholder="Filter by name, agent or profile…"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-64"
                />
                {unusedCount > 0 || onlyUnused ? (
                    <Button
                        type="button"
                        size="sm"
                        variant={onlyUnused ? "default" : "outline"}
                        aria-pressed={onlyUnused}
                        onClick={() => setOnlyUnused((v) => !v)}
                    >
                        {unusedCount} not used
                    </Button>
                ) : null}
            </div>

            <div className="max-h-[28rem] overflow-auto rounded-2xl border border-border/60">
                <Table aria-label={label}>
                    <TableHeader className="sticky top-0 z-10 bg-background">
                        <TableRow>
                            <TableHead className="w-[45%]">Name</TableHead>
                            <TableHead>Used by</TableHead>
                            {readOnly ? null : (
                                <TableHead className="w-16 text-right">
                                    <span className="sr-only">Remove</span>
                                </TableHead>
                            )}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {shown.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={readOnly ? 2 : 3}
                                    className="py-8 text-center text-muted-foreground"
                                >
                                    {names.length
                                        ? "Nothing matches the filter."
                                        : "No secrets are declared, so agents and profiles cannot read any."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            shown.map((r) => {
                                const inUse = r.readers.length > 0;
                                return (
                                    <TableRow key={r.name}>
                                        <TableCell className="break-all align-top font-mono text-sm">
                                            {r.name}
                                        </TableCell>
                                        <TableCell className="align-top text-sm">
                                            {r.isSaved ? (
                                                <UsedBy readers={r.readers} />
                                            ) : (
                                                <span className="text-muted-foreground">
                                                    Added, not saved yet
                                                </span>
                                            )}
                                        </TableCell>
                                        {readOnly ? null : (
                                            <TableCell className="text-right align-top">
                                                {inUse ? (
                                                    <span className="text-xs text-muted-foreground">
                                                        In use
                                                    </span>
                                                ) : (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7"
                                                        aria-label={`Remove ${r.name}`}
                                                        disabled={disabled}
                                                        onClick={() =>
                                                            onChange(
                                                                names.filter((n) => n !== r.name),
                                                            )
                                                        }
                                                    >
                                                        <X className="h-4 w-4" aria-hidden />
                                                    </Button>
                                                )}
                                            </TableCell>
                                        )}
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {readOnly ? null : (
                <>
                    <p className="text-xs text-muted-foreground">
                        A secret in use cannot be removed.
                    </p>
                    <div className="flex max-w-xl items-start gap-2">
                        <Textarea
                            id="secretNameNew"
                            aria-label="Secret names to add"
                            rows={1}
                            className="min-h-9 font-mono"
                            placeholder="SECRET_NAME, or paste several"
                            value={draft}
                            onChange={(e) => {
                                setDraft(e.target.value);
                                setMessage(null);
                            }}
                            onKeyDown={onKeyDown}
                            disabled={disabled}
                            aria-describedby={message ? "secretNameMessage" : undefined}
                        />
                        <Button type="button" variant="outline" onClick={add} disabled={disabled}>
                            <Plus className="h-4 w-4" aria-hidden />
                            Add
                        </Button>
                    </div>
                    {message ? (
                        <p id="secretNameMessage" role="alert" className="text-sm text-destructive">
                            {message}
                        </p>
                    ) : null}
                </>
            )}
        </section>
    );
}
