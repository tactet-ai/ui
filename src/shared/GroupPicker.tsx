import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ALL_GROUPS, groupsSummary, isAllGroups, normalizeGroups } from "@/shared/groups";

const FILTER_FROM = 8;
const MAX_SHOWN = 100;

export function GroupPicker({
    id,
    value,
    onChange,
    options,
    allLabel,
    noneLabel,
    note,
    loading = false,
    error,
    disabled = false,
    max,
    className,
}: {
    id?: string;
    value: readonly string[];
    onChange: (groups: string[]) => void;
    options: readonly string[];
    allLabel: string;
    noneLabel: string;
    note?: string;
    loading?: boolean;
    error?: string | null;
    disabled?: boolean;
    max?: number;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState("");

    const selected = useMemo(() => normalizeGroups(value), [value]);
    const all = isAllGroups(selected);

    const [openedWith, setOpenedWith] = useState<string[]>([]);

    const names = useMemo(() => {
        const chosenFirst = openedWith.filter((g) => g !== ALL_GROUPS);
        const rest = normalizeGroups(
            [...options, ...selected].filter((g) => g !== ALL_GROUPS),
        ).filter((g) => !chosenFirst.includes(g));
        return [...chosenFirst, ...rest];
    }, [options, selected, openedWith]);
    const needle = filter.trim().toLowerCase();
    const matching = needle ? names.filter((n) => n.toLowerCase().includes(needle)) : names;
    const shown = matching.slice(0, MAX_SHOWN);
    const chosenCount = all ? 0 : selected.length;
    const atMax = !all && max !== undefined && selected.length >= max;

    const toggle = (name: string, on: boolean) => {
        const current = all ? [] : selected;
        onChange(normalizeGroups(on ? [...current, name] : current.filter((g) => g !== name)));
    };

    const summary = groupsSummary(selected, allLabel, noneLabel);

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next) setOpenedWith(selected);
                else setFilter("");
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    aria-haspopup="dialog"
                    className={cn(
                        "h-auto min-h-9 w-full max-w-md justify-between gap-2 py-1.5 text-left font-normal whitespace-normal",
                        className,
                    )}
                >
                    <span
                        className={cn(
                            "min-w-0 break-words",
                            !all && selected.length === 0 && "text-muted-foreground",
                        )}
                    >
                        {summary}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2rem))] p-0">
                {note ? (
                    <p className="border-b px-3 py-2 text-xs text-muted-foreground">{note}</p>
                ) : null}
                <label className="flex cursor-pointer items-center gap-2 border-b px-3 py-2 text-sm font-medium">
                    <Checkbox
                        checked={all}
                        onCheckedChange={(v) => onChange(v === true ? [ALL_GROUPS] : [])}
                    />
                    {allLabel}
                </label>
                {names.length >= FILTER_FROM ? (
                    <div className="border-b p-2">
                        <Input
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            placeholder="Filter groups"
                            aria-label="Filter groups"
                            className="h-8"
                        />
                    </div>
                ) : null}
                <div className="max-h-64 overflow-y-auto py-1">
                    {loading ? (
                        <div className="px-3 py-2 text-sm text-muted-foreground">Loading…</div>
                    ) : error ? (
                        <div className="px-3 py-2 text-sm text-destructive">{error}</div>
                    ) : names.length === 0 ? (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                            This account has no groups yet.
                        </div>
                    ) : matching.length === 0 ? (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                            No group matches.
                        </div>
                    ) : (
                        shown.map((name) => {
                            const checked = !all && selected.includes(name);
                            return (
                                <label
                                    key={name}
                                    className="flex cursor-pointer items-start gap-2 px-3 py-1.5 text-sm hover:bg-accent"
                                >
                                    <Checkbox
                                        className="mt-0.5"
                                        checked={checked}
                                        disabled={!checked && atMax}
                                        onCheckedChange={(v) => toggle(name, v === true)}
                                    />
                                    <span className="min-w-0 break-words">{name}</span>
                                </label>
                            );
                        })
                    )}
                </div>
                {matching.length > shown.length || chosenCount > 0 || max !== undefined ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-3 py-1.5 text-xs text-muted-foreground">
                        {chosenCount > 0 ? (
                            <>
                                <span>{chosenCount} chosen</span>
                                <button
                                    type="button"
                                    className="underline underline-offset-2 hover:text-foreground"
                                    onClick={() => onChange([])}
                                >
                                    Clear
                                </button>
                            </>
                        ) : null}
                        {max !== undefined ? (
                            <span>{atMax ? `At most ${max} groups.` : `Up to ${max} groups.`}</span>
                        ) : null}
                        {matching.length > shown.length ? (
                            <span>
                                Showing {shown.length} of {matching.length}. Type to narrow the
                                list.
                            </span>
                        ) : null}
                    </div>
                ) : null}
            </PopoverContent>
        </Popover>
    );
}
