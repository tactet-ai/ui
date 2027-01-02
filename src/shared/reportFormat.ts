export const CHART_COLOR_PRIMARY = { light: "#2a78d6", dark: "#3987e5" };
export const CHART_COLOR_DANGER = { light: "#d03b3b", dark: "#e66767" };

export function fmtDuration(ms?: number): string {
    if (ms == null) return "—";
    if (Math.round(ms) < 1000) return `${Math.round(ms)} ms`;
    const s = Math.round(ms) / 1000;
    if (s < 60) return Number.isInteger(s) ? `${s} s` : `${s.toFixed(s < 10 ? 2 : 1)} s`;
    const totalMinutes = Math.round(s / 60);
    if (totalMinutes < 60) {
        const wholeSeconds = Math.round(s);
        const seconds = wholeSeconds % 60;
        const minutes = Math.floor(wholeSeconds / 60);
        return seconds ? `${minutes} min ${seconds} s` : `${minutes} min`;
    }
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
}

export function fmtCost(v?: number): string {
    if (v == null || !Number.isFinite(v)) return "—";
    if (v === 0) return "$0";
    if (v > 0 && v < 0.00005) return "<$0.0001";
    const digits = v >= 100 ? 0 : v >= 1 ? 2 : 4;
    return `$${v.toFixed(digits)}`;
}

export function fmtRate(v?: number, runs?: number): string {
    if (v == null || !Number.isFinite(v) || runs === 0) return "—";
    const pct = v * 100;
    if (pct > 0 && pct < 0.05) return "<0.1%";
    return `${pct.toFixed(pct > 0 && pct < 10 ? 1 : 0)}%`;
}

export function fmtCount(v?: number): string {
    if (v == null || !Number.isFinite(v)) return "—";
    return v.toLocaleString();
}

export function ariaSort(
    active: boolean,
    dir: "asc" | "desc",
): "ascending" | "descending" | "none" {
    if (!active) return "none";
    return dir === "asc" ? "ascending" : "descending";
}

export function fmtEpoch(epochMs?: number): string {
    if (!epochMs) return "—";
    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(epochMs));
}

export type TrendPoint = { bucketStart: number } & Record<string, number | undefined>;

export type TrendFillRange = { start: number; end: number; bucketMs: number | undefined };

const MAX_FILL_BUCKETS = 400;

export function fillTrend(
    data: TrendPoint[],
    series: string[],
    fill: TrendFillRange | undefined,
    gaps = false,
): TrendPoint[] {
    const bucketMs = fill?.bucketMs;
    if (!fill || !bucketMs || bucketMs <= 0 || data.length === 0) return data;
    if ((fill.end - fill.start) / bucketMs > MAX_FILL_BUCKETS) return data;

    const byStart = new Map(data.map((p) => [p.bucketStart, p]));
    const offset = ((data[0].bucketStart % bucketMs) + bucketMs) % bucketMs;
    const first = fill.start - ((((fill.start - offset) % bucketMs) + bucketMs) % bucketMs);

    const zero = gaps ? {} : Object.fromEntries(series.map((k) => [k, 0]));
    const out: TrendPoint[] = [];
    for (let t = first; t <= fill.end; t += bucketMs) {
        out.push(byStart.get(t) ?? { bucketStart: t, ...zero });
    }
    return out;
}

export function bucketFormatter(hourly: boolean): (ts: number) => string {
    const fmt = new Intl.DateTimeFormat(
        undefined,
        hourly
            ? { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" }
            : { month: "short", day: "2-digit", timeZone: "UTC" },
    );
    return (ts: number) => fmt.format(new Date(ts));
}
