import { useMemo } from "react";
import { HoverTip } from "@/shared/HoverTip";
import * as API from "@/orval/tactet";
import type { AgentItemModel } from "@/orval/tactet.schemas";
import * as UI from "@/shared/uistate";
import { usePagedList, useClientPaging, usePersistentState, PAGE_LIMIT } from "@/shared/pagedList";
import { Pager } from "@/shared/Pager";

import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, CircleDashed, RefreshCcw } from "lucide-react";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { SortHeaderButton } from "@/shared/SortHeaderButton";
import { compareText, textMatches, useColumnSort } from "@/shared/columnSort";
import { uiText } from "@/shared/uiText";
import { fmtLocalShort } from "@/shared/commonFuncs";
import { ALL_GROUPS, groupsText } from "@/shared/groups";
import { TagFilter } from "@/shared/TagFilter";
import { useAccountTags } from "@/shared/tags";

type SortKey =
    "agentName" | "agentTitle" | "agentTag" | "groups" | "developer" | "modified" | "indexed";

const groupsOf = (agent: AgentItemModel): string =>
    groupsText(agent.groups ?? [ALL_GROUPS], uiText("groups.everyone"), "—");

function formatEpoch(ms: number | string | undefined): string {
    if (!ms && ms !== 0) return "";
    const n = typeof ms === "string" ? Number(ms) : ms;
    if (!Number.isFinite(n)) return "";
    try {
        return fmtLocalShort(n);
    } catch {
        return String(ms);
    }
}

export default function AgentsModule() {
    const {
        items: agents,
        loading,
        error,
        hasMore,
        loadMore,
        reload,
    } = usePagedList<AgentItemModel>("agents", async (cursor) => {
        const resp = await API.getAgentList({ nextCursor: cursor, limit: PAGE_LIMIT });
        return {
            success: resp.success ?? false,
            items: resp.agents ?? [],
            nextCursor: resp.nextCursor ?? null,
            errorMessage: resp.error?.message ?? undefined,
        };
    });

    const [filter, setFilter] = usePersistentState("agents.titleFilter", "");
    const [tagFilter, setTagFilter] = usePersistentState("agents.tagFilter", "");
    const { tags } = useAccountTags();
    const tagsInUse = useMemo(() => agents.map((a) => a.agentTag), [agents]);
    const [onlyUnindexed, setOnlyUnindexed] = usePersistentState("agents.onlyUnindexed", false);
    const sort = useColumnSort<SortKey>("agents", "modified", "desc");

    const unindexedCount = useMemo(() => agents.filter((a) => !a?.isIndexed).length, [agents]);

    const filtered = useMemo(() => {
        const rows = agents.filter(
            (a) =>
                textMatches(filter, a.agentName, a.agentTitle, a.agentTag, groupsOf(a)) &&
                (!tagFilter || a.agentTag === tagFilter) &&
                (!onlyUnindexed || !a.isIndexed),
        );
        const by: Record<SortKey, (a: AgentItemModel, b: AgentItemModel) => number> = {
            agentName: (a, b) => compareText(a.agentName, b.agentName),
            agentTitle: (a, b) => compareText(a.agentTitle, b.agentTitle),
            agentTag: (a, b) => compareText(a.agentTag, b.agentTag),
            groups: (a, b) => compareText(groupsOf(a), groupsOf(b)),
            developer: (a, b) => compareText(a.lastUpdatedByName, b.lastUpdatedByName),
            modified: (a, b) => Number(a.agentVersion ?? 0) - Number(b.agentVersion ?? 0),
            indexed: (a, b) => Number(Boolean(a.isIndexed)) - Number(Boolean(b.isIndexed)),
        };
        const cmp = by[sort.key];
        return rows.sort((a, b) => cmp(a, b) * sort.sign);
    }, [agents, filter, tagFilter, onlyUnindexed, sort.key, sort.sign]);

    const paging = useClientPaging("agents", filtered, { pageSize: 25, hasMore, loadMore });

    const onRefresh = () => {
        paging.first();
        void reload();
    };

    const onOpen = (item: AgentItemModel) => {
        UI.openSubModule("AgentView", { agentName: item.agentName });
    };

    const sortHead = (key: SortKey, label: string, className = "") => (
        <TableHead className={className} aria-sort={sort.ariaSort(key)}>
            <SortHeaderButton
                label={label}
                active={sort.key === key}
                dir={sort.dir}
                onClick={() => sort.toggle(key)}
            />
        </TableHead>
    );

    return (
        <Card className="bg-background/60 border-border/60 shadow-sm">
            <CardHeader>
                <div className="flex items-center justify-between gap-4">
                    <ModuleCardTitle title="Published agents" />
                    <HoverTip tip="Refresh — reload from the first page">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={onRefresh}
                            disabled={loading}
                            aria-label="Refresh"
                        >
                            <RefreshCcw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                        </Button>
                    </HoverTip>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        aria-label="Filter agents"
                        placeholder={uiText("placeholder.filterAgentList")}
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="w-64"
                    />
                    <TagFilter
                        value={tagFilter}
                        onChange={setTagFilter}
                        tags={tags}
                        inUse={tagsInUse}
                    />
                    {(unindexedCount > 0 || onlyUnindexed) && (
                        <Button
                            type="button"
                            size="sm"
                            variant={onlyUnindexed ? "default" : "outline"}
                            aria-pressed={onlyUnindexed}
                            onClick={() => setOnlyUnindexed((v) => !v)}
                        >
                            {unindexedCount} not in the search index
                        </Button>
                    )}
                </div>

                {error && (
                    <Alert className="border-destructive/50 bg-destructive/10">
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <AlertTitle className="text-destructive line-clamp-none">
                            {error}
                        </AlertTitle>
                    </Alert>
                )}

                <div className="overflow-x-auto rounded-2xl border border-border/60">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {sortHead("agentName", "Agent", "min-w-[180px]")}
                                {sortHead("agentTitle", "Title", "min-w-[220px]")}
                                {sortHead("agentTag", "Tag", "w-[140px]")}
                                {sortHead("groups", "Open to", "w-[160px]")}
                                {sortHead("developer", "Developer", "whitespace-nowrap")}
                                {sortHead("modified", "Modified", "whitespace-nowrap")}
                                {sortHead("indexed", "Search index", "whitespace-nowrap")}
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {loading && paging.rows.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        Loading agents…
                                    </TableCell>
                                </TableRow>
                            )}

                            {!loading && paging.rows.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        {error
                                            ? "Nothing to show."
                                            : agents.length
                                              ? uiText("empty.filtered")
                                              : uiText("empty.agents")}
                                    </TableCell>
                                </TableRow>
                            )}

                            {paging.rows.map((item) => (
                                <TableRow
                                    key={item.agentName}
                                    data-unindexed={item.isIndexed ? undefined : ""}
                                    className={
                                        item.isIndexed
                                            ? "cursor-pointer hover:bg-muted/40"
                                            : "cursor-pointer text-muted-foreground hover:bg-muted/40"
                                    }
                                    onClick={() => onOpen(item)}
                                >
                                    <TableCell className="max-w-0">
                                        <span className="block truncate">{item.agentName}</span>
                                    </TableCell>

                                    <TableCell className="max-w-0">
                                        <span className="block truncate">{item.agentTitle}</span>
                                    </TableCell>

                                    <TableCell className="w-[140px] max-w-[140px]">
                                        <span className="block truncate text-muted-foreground">
                                            {item.agentTag}
                                        </span>
                                    </TableCell>

                                    <TableCell className="w-[160px] max-w-[160px]">
                                        <HoverTip tip={groupsOf(item)}>
                                            <span className="block truncate">{groupsOf(item)}</span>
                                        </HoverTip>
                                    </TableCell>

                                    <TableCell className="whitespace-nowrap">
                                        <HoverTip tip={item.lastUpdatedByEmail || ""}>
                                            <span className="cursor-help">
                                                {item.lastUpdatedByName || "—"}
                                            </span>
                                        </HoverTip>
                                    </TableCell>

                                    <TableCell className="whitespace-nowrap text-muted-foreground">
                                        {formatEpoch(item.agentVersion)}
                                    </TableCell>

                                    <TableCell className="whitespace-nowrap">
                                        {item.isIndexed ? (
                                            <span className="inline-flex items-center gap-1.5 text-emerald-600">
                                                <CheckCircle2 className="h-4 w-4" />
                                                Indexed
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 font-medium">
                                                <CircleDashed className="h-4 w-4" aria-hidden />
                                                Not indexed
                                            </span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <Pager
                    page={paging.page}
                    pageCount={paging.pageCount}
                    total={paging.total}
                    totalLabel="agents"
                    hasMore={paging.hasMore}
                    loading={loading}
                    onFirst={paging.first}
                    onPrev={paging.prev}
                    onNext={() => void paging.next()}
                    onLast={paging.last}
                />
            </CardContent>
        </Card>
    );
}
