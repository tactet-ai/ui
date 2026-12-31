import { useCallback, useEffect, useRef, useState } from "react";
import { usePersistentState } from "./pagedList";
import { defaultReportRange, renewStaleRange, type ReportRange } from "./ReportRange";
import { errorText } from "./apiError";
import { onUserChange } from "@/shared/userState";

const reportCache = new Map<string, unknown>();

onUserChange(() => reportCache.clear());

export function useReportRange(key: string, initial?: ReportRange) {
    const [stored, setStored] = usePersistentState<ReportRange>(
        `${key}.range`,
        initial ?? defaultReportRange,
    );
    const [range, setRange] = useState<ReportRange>(() => renewStaleRange(stored));
    useEffect(() => {
        setStored(range);
    }, [range, setStored]);
    return [range, setRange] as const;
}

export const useReportViewState = usePersistentState;

export type CachedReport<T> = {
    data: T | null;
    loading: boolean;
    error: string | null;
    stale: boolean;
    refresh: () => void;
};

export function useCachedReport<T>(cacheKey: string, load: () => Promise<T>): CachedReport<T> {
    const [data, setData] = useState<T | null>(() => (reportCache.get(cacheKey) as T) ?? null);
    const [dataKey, setDataKey] = useState(cacheKey);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [forced, setForced] = useState(0);

    const loadRef = useRef(load);
    loadRef.current = load;
    const requestRef = useRef(0);
    const handledForced = useRef(0);

    const run = useCallback(async (key: string) => {
        const request = ++requestRef.current;
        setLoading(true);
        setError(null);
        try {
            const result = await loadRef.current();
            reportCache.set(key, result);
            if (request !== requestRef.current) return;
            setData(result);
        } catch (e) {
            if (request !== requestRef.current) return;
            setError(errorText(e, "Failed to load the report."));
            setData(null);
        }
        setDataKey(key);
        setLoading(false);
    }, []);

    useEffect(() => {
        const force = forced !== handledForced.current;
        handledForced.current = forced;
        if (force) reportCache.delete(cacheKey);
        const cached = reportCache.get(cacheKey) as T | undefined;
        if (cached !== undefined) {
            requestRef.current++;
            setData(cached);
            setDataKey(cacheKey);
            setError(null);
            setLoading(false);
            return;
        }
        void run(cacheKey);
    }, [cacheKey, forced, run]);

    const refresh = useCallback(() => setForced((n) => n + 1), []);

    const stale = dataKey !== cacheKey;
    return { data, loading: loading || stale, error: stale ? null : error, stale, refresh };
}
