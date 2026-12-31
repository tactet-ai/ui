import { useEffect, useMemo, useState } from "react";
import * as API from "@/orval/tactet";
import type { ProfilesResponseModelProfiles } from "@/orval/tactet.schemas";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Search, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HoverTip } from "@/shared/HoverTip";
import { useFieldHelp, useFieldTitle } from "@/shared/fieldHelp";
import { errorText } from "@/shared/apiError";
import { uiText } from "@/shared/uiText";
import {
    profileGroups,
    profileTypeLabel,
    PROFILE_SEARCH_FROM,
    chosenSummary,
    profilesToShow,
    stillMissing,
    toggleUsedProfile,
    type UsedProfiles,
} from "@/shared/draftHelpPrompt";

type Entry = { name: string; doc: string; missing: boolean };
type Group = { type: string; label: string; entries: Entry[] };

export function DraftUsedProfiles({
    value,
    onChange,
    disabled,
    needed = [],
}: {
    value: UsedProfiles;
    onChange: (next: UsedProfiles) => void;
    disabled?: boolean;
    needed?: readonly string[];
}) {
    const [profiles, setProfiles] = useState<ProfilesResponseModelProfiles | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [expanded, setExpanded] = useState<string[]>([]);
    const fh = useFieldHelp("DraftResponseModel");
    const ft = useFieldTitle("DraftResponseModel");
    const neededKey = needed.join(",");
    const missing = stillMissing(needed, value);

    useEffect(() => {
        if (neededKey) setOpen(true);
    }, [neededKey]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const resp = await API.getProfiles({});
                if (cancelled) return;
                if (!resp.success) {
                    setLoadError(resp.error?.message || "The profiles could not be loaded.");
                    return;
                }
                setProfiles(resp.profiles ?? {});
            } catch (e) {
                if (!cancelled) setLoadError(errorText(e, "The profiles could not be loaded."));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const groups = useMemo<Group[]>(() => {
        const out: Group[] = profileGroups(profiles).map((g) => ({
            type: g.type,
            label: g.label,
            entries: g.profiles.map((p) => ({ name: p.name, doc: p.doc, missing: false })),
        }));
        if (profiles === null) return out;
        for (const type of needed) {
            if (!out.some((g) => g.type === type)) {
                out.push({ type, label: profileTypeLabel(type), entries: [] });
            }
        }
        for (const [type, names] of Object.entries(value)) {
            let group = out.find((g) => g.type === type);
            if (!group) {
                group = { type, label: profileTypeLabel(type), entries: [] };
                out.push(group);
            }
            for (const name of names) {
                if (!group.entries.some((e) => e.name === name)) {
                    group.entries.push({ name, doc: "", missing: true });
                }
            }
        }
        return out;
    }, [profiles, value, needed]);

    if (!loadError && profiles !== null && groups.length === 0) return null;

    const chosen = Object.values(value).flat();
    const total = groups.reduce((n, g) => n + g.entries.length, 0);
    const visible = groups
        .map((group) => ({
            group,
            ...profilesToShow(
                group.entries,
                value[group.type] ?? [],
                query,
                expanded.includes(group.type),
            ),
        }))
        .filter((v) => v.shown.length > 0 || !query.trim() || missing.includes(v.group.type));

    const title = ft("usedProfiles", "Profiles for the AI to use");

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) setQuery("");
            }}
        >
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={`${title}: ${chosen.length ? chosen.join(", ") : "none chosen"}`}
                    className={
                        "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring " +
                        (loadError
                            ? "border-destructive/50 text-destructive"
                            : missing.length
                              ? "border-amber-500/60 text-amber-700 dark:text-amber-400"
                              : "text-muted-foreground")
                    }
                >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="min-w-0 truncate">
                        {chosen.length ? (
                            <span className="font-mono">{chosenSummary(chosen)}</span>
                        ) : (
                            "Profiles"
                        )}
                    </span>
                </button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                collisionPadding={16}
                className="max-h-[min(70vh,var(--radix-popover-content-available-height))] w-[min(22rem,calc(100vw-2rem))] space-y-3 overflow-y-auto"
            >
                <div className="sticky -top-4 z-10 -mx-4 -mt-4 space-y-2 bg-popover px-4 pt-4 pb-1">
                    <HoverTip tip={fh("usedProfiles")}>
                        <div className="w-fit cursor-help text-sm font-medium">{title}</div>
                    </HoverTip>
                    {total >= PROFILE_SEARCH_FROM ? (
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                                aria-hidden
                            />
                            <input
                                type="search"
                                aria-label="Find a profile"
                                placeholder={uiText("placeholder.findProfile")}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="h-8 w-full rounded-md border bg-background pr-2 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                            />
                        </div>
                    ) : null}
                </div>
                <div id="draft-used-profiles">
                    {loadError ? (
                        <p className="text-sm text-destructive">{loadError}</p>
                    ) : profiles === null ? (
                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            Loading profiles…
                        </p>
                    ) : (
                        <div className="grid gap-3">
                            {visible.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No profile matches “{query.trim()}”.
                                </p>
                            ) : null}
                            {visible.map(({ group: g, shown, hidden }) => (
                                <fieldset
                                    key={g.type}
                                    data-needed={missing.includes(g.type) || undefined}
                                    className={
                                        "min-w-0 space-y-1.5" +
                                        (missing.includes(g.type)
                                            ? " rounded-md bg-amber-500/[0.08] p-2 ring-1 ring-amber-500/40"
                                            : "")
                                    }
                                >
                                    <legend className="float-left flex w-full items-baseline gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        {g.label}
                                        {g.entries.length > 1 ? (
                                            <span className="font-normal normal-case tracking-normal text-muted-foreground/70">
                                                {g.entries.length}
                                            </span>
                                        ) : null}
                                    </legend>
                                    {missing.includes(g.type) ? (
                                        <p className="clear-left text-xs text-amber-700 dark:text-amber-400">
                                            {g.entries.length
                                                ? uiText("draft.profileNeeded")
                                                : uiText("draft.profileNoneOfKind")}
                                        </p>
                                    ) : null}
                                    {shown.map((entry) => {
                                        const id = `used-profile-${g.type}-${entry.name}`;
                                        const checked = (value[g.type] ?? []).includes(entry.name);
                                        return (
                                            <label
                                                key={entry.name}
                                                htmlFor={id}
                                                className="clear-left flex items-start gap-2 text-sm"
                                            >
                                                <Checkbox
                                                    id={id}
                                                    className="mt-0.5"
                                                    checked={checked}
                                                    disabled={disabled}
                                                    onCheckedChange={(c) =>
                                                        onChange(
                                                            toggleUsedProfile(
                                                                value,
                                                                g.type,
                                                                entry.name,
                                                                c === true,
                                                            ),
                                                        )
                                                    }
                                                />
                                                <span className="min-w-0">
                                                    <span className="block font-mono text-xs">
                                                        {entry.name}
                                                    </span>
                                                    {entry.missing ? (
                                                        <span className="block text-xs text-muted-foreground">
                                                            {uiText("draft.profileNotConfigured")}
                                                        </span>
                                                    ) : entry.doc.trim() ? (
                                                        <span
                                                            className="block truncate text-xs text-muted-foreground"
                                                            title={entry.doc}
                                                        >
                                                            {entry.doc}
                                                        </span>
                                                    ) : null}
                                                </span>
                                            </label>
                                        );
                                    })}
                                    {hidden > 0 || expanded.includes(g.type) ? (
                                        <button
                                            type="button"
                                            className="clear-left text-xs font-medium text-primary hover:underline"
                                            onClick={() =>
                                                setExpanded((list) =>
                                                    list.includes(g.type)
                                                        ? list.filter((t) => t !== g.type)
                                                        : [...list, g.type],
                                                )
                                            }
                                        >
                                            {hidden > 0
                                                ? `Show all ${g.entries.length}`
                                                : "Show fewer"}
                                        </button>
                                    ) : null}
                                </fieldset>
                            ))}
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
