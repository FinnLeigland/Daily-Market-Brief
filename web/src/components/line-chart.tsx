"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

export type LineSeries = {
  name: string;
  color: string;
  values: (number | null)[];
  /** draw thinner and fainter, for context lines */
  faint?: boolean;
  dashed?: boolean;
};

type Props = {
  dates: string[];
  series: LineSeries[];
  height?: number;
  unit?: string; // appended to values: "%", "k", " pts", ""
  digits?: number;
  /** shaded periods, e.g. recessions: [start, end] ISO dates */
  bands?: [string, string][];
  bandLabel?: string;
  /** horizontal reference line, e.g. 0, 2 (inflation target) or 100 (relative strength) */
  refLine?: { value: number; label?: string };
  legend?: boolean;
  /** fill under the first series */
  area?: boolean;
  /** fixed y range */
  yMin?: number;
  yMax?: number;
};

type Geometry = ReturnType<typeof geometry>;

const W = 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parse(d: string) {
  const [y, m, dd] = d.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, dd || 1);
}

function niceTicks(lo: number, hi: number, count = 4) {
  if (hi === lo) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

function fmtVal(v: number | null | undefined, digits: number, unit: string) {
  if (v == null || !Number.isFinite(v)) return "—";
  const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${v < 0 ? "−" : ""}${s}${unit}`;
}

function fmtDate(t: number, spanDays: number, long = false) {
  const d = new Date(t);
  const m = MONTHS[d.getUTCMonth()];
  const y = d.getUTCFullYear();
  if (long) return spanDays > 400 && d.getUTCDate() === 1 ? `${m} ${y}` : `${m} ${d.getUTCDate()}, ${y}`;
  if (spanDays > 3 * 365) return String(y);
  if (spanDays > 200) return `${m} ’${String(y).slice(2)}`;
  return `${m} ${d.getUTCDate()}`;
}

function geometry(p: Required<Pick<Props, "dates" | "series" | "height">> & Props) {
  const ts = p.dates.map(parse);
  const t0 = ts[0] ?? 0;
  const t1 = ts[ts.length - 1] ?? 1;
  const vals = p.series.flatMap((s) => s.values.filter((v): v is number => v != null && Number.isFinite(v)));
  if (p.refLine) vals.push(p.refLine.value);
  let lo = p.yMin ?? Math.min(...vals);
  let hi = p.yMax ?? Math.max(...vals);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) [lo, hi] = [0, 1];
  const padY = (hi - lo || Math.abs(hi) || 1) * 0.08;
  if (p.yMin == null) lo -= padY;
  if (p.yMax == null) hi += padY;
  const H = p.height;
  const x = (t: number) => (t1 === t0 ? W / 2 : ((t - t0) / (t1 - t0)) * W);
  const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * (H - 12);
  const paths = p.series.map((s) => {
    let d = "";
    let pen = false;
    s.values.forEach((v, i) => {
      if (v == null || !Number.isFinite(v)) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(ts[i]).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  });
  const spanDays = (t1 - t0) / 864e5;
  const xticks = Array.from({ length: 5 }, (_, k) => t0 + ((t1 - t0) * (k + 0.5)) / 5);
  const shaded = (p.bands ?? [])
    .map(([a, b]) => [Math.max(parse(a), t0), Math.min(parse(b), t1)] as const)
    .filter(([a, b]) => b > a);
  return { ts, t0, t1, lo, hi, x, y, H, paths, yticks: niceTicks(lo, hi), xticks, spanDays, shaded };
}

/** Index of the date nearest to `t` (dates are sorted). */
function nearest(ts: number[], t: number) {
  let lo = 0;
  let hi = ts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ts[mid] < t) lo = mid;
    else hi = mid;
  }
  return Math.abs(ts[hi] - t) < Math.abs(ts[lo] - t) ? hi : lo;
}

export function LineChart(props: Props) {
  const { series, height = 220, unit = "", digits = 1, bandLabel = "Recession", refLine, legend = true } = props;
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [hover, setHover] = useState<number | null>(null);
  const [compact, setCompact] = useState(false);
  const g = useMemo(() => geometry({ ...props, height }), [props, height]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      const clientX = e.clientX;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const r = box.current?.getBoundingClientRect();
        if (!r || !g.ts.length) return;
        const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        setCompact(r.width < 480);
        setHover(nearest(g.ts, g.t0 + f * (g.t1 - g.t0)));
      });
    },
    [g],
  );
  const onLeave = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setHover(null);
  }, []);

  return (
    <div className="select-none">
      {legend && series.length > 1 ? (
        <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
          {series.map((s) => (
            <span key={s.name} className={`inline-flex items-center gap-1.5 ${s.faint ? "opacity-60" : ""}`}>
              <span className="h-0.5 w-3 rounded" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
          {g.shaded.length ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-3 rounded-sm bg-white/10" />
              {bandLabel}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="flex">
        <div
          ref={box}
          className="relative flex-1 touch-pan-y"
          style={{ height }}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={onLeave}
        >
          <Plot g={g} series={series} refLine={refLine} area={props.area} />
          {hover != null ? <Hover g={g} series={series} i={hover} unit={unit} digits={digits} compact={compact} /> : null}
        </div>
        <YAxis g={g} height={height} digits={digits} unit={unit} />
      </div>
      <XAxis g={g} />
    </div>
  );
}

/** The lines, grid and shading. Memoized so moving the pointer only redraws the hover layer. */
const Plot = memo(function Plot({
  g,
  series,
  refLine,
  area,
}: {
  g: Geometry;
  series: LineSeries[];
  refLine?: Props["refLine"];
  area?: boolean;
}) {
  return (
    <>
      <svg viewBox={`0 0 ${W} ${g.H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        {g.shaded.map(([a, b], i) => (
          <rect key={i} x={g.x(a)} width={g.x(b) - g.x(a)} y={0} height={g.H} fill="rgba(255,255,255,0.06)" />
        ))}
        {g.yticks.map((v) => (
          <line key={v} x1={0} x2={W} y1={g.y(v)} y2={g.y(v)} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
        ))}
        {refLine ? (
          <line
            x1={0}
            x2={W}
            y1={g.y(refLine.value)}
            y2={g.y(refLine.value)}
            stroke="var(--color-ink-3)"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {area && g.paths[0] ? <path d={`${g.paths[0]}L${W},${g.H}L0,${g.H}Z`} fill={series[0].color} opacity={0.08} /> : null}
        {series.map((s, i) => (
          <path
            key={s.name}
            d={g.paths[i]}
            fill="none"
            stroke={s.color}
            strokeWidth={s.faint ? 1 : 1.75}
            strokeOpacity={s.faint ? 0.45 : 1}
            strokeDasharray={s.dashed ? "5 4" : undefined}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {refLine?.label ? (
        <span className="label pointer-events-none absolute left-1 -translate-y-full pb-0.5 !text-[9.5px]" style={{ top: g.y(refLine.value) }}>
          {refLine.label}
        </span>
      ) : null}
    </>
  );
});

function Hover({
  g,
  series,
  i,
  unit,
  digits,
  compact,
}: {
  g: Geometry;
  series: LineSeries[];
  i: number;
  unit: string;
  digits: number;
  compact: boolean;
}) {
  const max = compact ? 5 : 8;
  const hx = (g.x(g.ts[i]) / W) * 100;
  const rows = series
    .map((s) => ({ s, v: s.values[i] }))
    .filter((r): r is { s: LineSeries; v: number } => r.v != null && Number.isFinite(r.v));
  if (series.length > 4) rows.sort((a, b) => b.v - a.v);
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute inset-y-0 w-px bg-ink-3/50" style={{ left: `${hx}%` }} />
      {rows.map(({ s, v }) => (
        <span
          key={s.name}
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg"
          style={{ left: `${hx}%`, top: g.y(v), background: s.color }}
        />
      ))}
      <div
        className={`absolute top-1 z-10 rounded-md border border-line-2 bg-panel-2 px-2.5 py-2 shadow-xl ${compact ? "min-w-28 text-[10.5px]" : "min-w-36 text-[11.5px]"} ${
          hx > 60 ? "-translate-x-[calc(100%+10px)]" : "translate-x-[10px]"
        }`}
        style={{ left: `${hx}%` }}
      >
        <div className="label mb-1 !text-[9.5px]">{fmtDate(g.ts[i], g.spanDays, true)}</div>
        {rows.slice(0, max).map(({ s, v }) => (
          <div key={s.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-ink-2">
              <span className="size-1.5 rounded-full" style={{ background: s.color }} />
              {s.name}
            </span>
            <span className="num text-ink">{fmtVal(v, digits, unit)}</span>
          </div>
        ))}
        {rows.length > max ? <div className="mt-0.5 text-[10.5px] text-ink-3">+{rows.length - max} more</div> : null}
      </div>
    </div>
  );
}

const YAxis = memo(function YAxis({ g, height, digits, unit }: { g: Geometry; height: number; digits: number; unit: string }) {
  return (
    <div className="relative w-11 shrink-0" style={{ height }} aria-hidden>
      {g.yticks.map((v) => (
        <span key={v} className="num absolute right-0 -translate-y-1/2 whitespace-nowrap text-[10.5px] text-ink-3" style={{ top: g.y(v) }}>
          {fmtVal(v, Math.abs(g.hi - g.lo) < 4 && digits > 0 ? 1 : 0, unit === "%" ? "%" : "")}
        </span>
      ))}
    </div>
  );
});

const XAxis = memo(function XAxis({ g }: { g: Geometry }) {
  return (
    <div className="relative mr-11 mt-1 h-4" aria-hidden>
      {g.xticks.map((t) => (
        <span
          key={t}
          className="num absolute -translate-x-1/2 whitespace-nowrap text-[10.5px] text-ink-3"
          style={{ left: `${(g.x(t) / W) * 100}%` }}
        >
          {fmtDate(t, g.spanDays)}
        </span>
      ))}
    </div>
  );
});
