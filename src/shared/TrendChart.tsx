import { useMemo, type CSSProperties, type ReactNode } from "react";
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from "@/components/ui/chart";
import { Line, LineChart, XAxis, YAxis } from "recharts";
import { bucketFormatter, fillTrend, type TrendFillRange, type TrendPoint } from "./reportFormat";

export type { TrendFillRange, TrendPoint };

const padYDomain = ([dataMin, dataMax]: readonly [number, number]): [number, number] => {
    const span = dataMax - dataMin;
    if (span === 0 && dataMax === 0) return [-0.1, 1];
    const pad = span > 0 ? span * 0.1 : Math.max(Math.abs(dataMax) * 0.1, 1);
    return [dataMin - pad, dataMax + pad];
};

const SECOND_SERIES_DASH = "4 3";

function Swatch({ cfg, dashed }: { cfg?: ChartConfig[string]; dashed: boolean }) {
    const light = cfg?.theme?.light ?? cfg?.color ?? "currentColor";
    const dark = cfg?.theme?.dark ?? cfg?.color ?? "currentColor";
    return (
        <span
            className={
                dashed
                    ? "inline-block h-0 w-4 shrink-0 border-t-2 border-dashed border-[var(--sw-l)] [.dark_&]:border-[var(--sw-d)]"
                    : "inline-block h-0 w-4 shrink-0 border-t-2 border-solid border-[var(--sw-l)] [.dark_&]:border-[var(--sw-d)]"
            }
            style={{ "--sw-l": light, "--sw-d": dark } as CSSProperties}
        />
    );
}

export function TrendSection({
    hourly,
    title = "Trends",
    columnsClassName = "sm:grid-cols-2 lg:grid-cols-3",
    children,
}: {
    hourly: boolean;
    title?: string;
    columnsClassName?: string;
    children: ReactNode;
}) {
    return (
        <div>
            <div className="mb-2 flex items-baseline justify-between gap-3">
                <div className="text-sm font-medium">{title}</div>
                <div className="text-xs text-muted-foreground">
                    {hourly ? "hourly buckets" : "daily buckets (UTC days)"}
                </div>
            </div>
            <div className={`grid gap-x-6 gap-y-4 ${columnsClassName}`}>{children}</div>
        </div>
    );
}

export function TrendChart({
    title,
    data,
    config,
    series,
    hourly,
    fillRange,
    gaps = false,
    valueFormatter,
    className = "aspect-auto h-24 w-full",
}: {
    title: string;
    data: TrendPoint[];
    config: ChartConfig;
    series: string[];
    hourly: boolean;
    fillRange?: TrendFillRange;
    gaps?: boolean;
    valueFormatter?: (v: number) => string;
    className?: string;
}) {
    const fmtBucket = useMemo(() => bucketFormatter(hourly), [hourly]);

    const filled = useMemo(
        () => fillTrend(data, series, fillRange, gaps),
        [data, fillRange, gaps, series.join(",")],
    );

    return (
        <div className="grid row-span-2 grid-rows-subgrid">
            <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <div className="whitespace-nowrap text-xs font-medium text-muted-foreground">
                    {title}
                </div>
                {series.length > 1 && (
                    <div className="flex items-center gap-2">
                        {series.map((key, index) => (
                            <span
                                key={key}
                                className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground"
                            >
                                <Swatch cfg={config[key]} dashed={index > 0} />
                                {config[key]?.label}
                            </span>
                        ))}
                    </div>
                )}
            </div>
            <ChartContainer config={config} className={className}>
                <LineChart data={filled} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                    <XAxis
                        dataKey="bucketStart"
                        type="number"
                        domain={["dataMin", "dataMax"]}
                        tickFormatter={fmtBucket}
                        tickLine={false}
                        axisLine={{ stroke: "var(--color-border)" }}
                        minTickGap={48}
                        interval="preserveStartEnd"
                    />
                    <YAxis hide domain={padYDomain} />
                    <ChartTooltip
                        content={
                            <ChartTooltipContent
                                labelFormatter={(_label, items) => {
                                    const ts = items?.[0]?.payload?.bucketStart as
                                        number | undefined;
                                    return ts != null ? fmtBucket(ts) : "";
                                }}
                                formatter={
                                    valueFormatter
                                        ? (value, name, item) => (
                                              <>
                                                  <div
                                                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                                      style={{ backgroundColor: item.color }}
                                                  />
                                                  <div className="flex flex-1 items-center justify-between leading-none">
                                                      <span className="text-muted-foreground">
                                                          {(config[name as string]
                                                              ?.label as string) ?? name}
                                                      </span>
                                                      <span className="text-foreground font-mono font-medium tabular-nums">
                                                          {valueFormatter(Number(value))}
                                                      </span>
                                                  </div>
                                              </>
                                          )
                                        : undefined
                                }
                            />
                        }
                    />
                    {series.map((key, index) => (
                        <Line
                            key={key}
                            dataKey={key}
                            type="monotone"
                            stroke={`var(--color-${key})`}
                            strokeDasharray={index > 0 ? SECOND_SERIES_DASH : undefined}
                            strokeWidth={2}
                            isAnimationActive={false}
                            dot={
                                filled.length <= 1
                                    ? { r: 3, strokeWidth: 0, fill: `var(--color-${key})` }
                                    : gaps
                                      ? (props: { cx?: number; cy?: number; index?: number }) => {
                                            const i = props.index ?? -1;
                                            const at = (j: number) => filled[j]?.[key];
                                            const alone =
                                                at(i) != null &&
                                                at(i - 1) == null &&
                                                at(i + 1) == null;
                                            return alone && props.cx != null && props.cy != null ? (
                                                <circle
                                                    key={`${key}-${i}`}
                                                    cx={props.cx}
                                                    cy={props.cy}
                                                    r={3}
                                                    fill={`var(--color-${key})`}
                                                />
                                            ) : (
                                                <g key={`${key}-${i}`} />
                                            );
                                        }
                                      : false
                            }
                            activeDot={{ r: 3 }}
                        />
                    ))}
                </LineChart>
            </ChartContainer>
        </div>
    );
}
