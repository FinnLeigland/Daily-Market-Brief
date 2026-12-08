import { fmt, isNum, signed } from "@/lib/format";

export const REGIME_COLOR: Record<string, string> = {
  Goldilocks: "#3ccf91",
  Reflation: "#f3b53f",
  Stagflation: "#f2706b",
  Slowdown: "#6aa5ff",
};

/** Horizontal bars diverging from zero. */
export function BarList({ rows, unit = "", digits = 1 }: { rows: { label: string; value: number | null }[]; unit?: string; digits?: number }) {
  const max = Math.max(1e-9, ...rows.map((r) => Math.abs(r.value ?? 0)));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => {
        const v = r.value ?? 0;
        const w = (Math.abs(v) / max) * 50;
        return (
          <div key={r.label} className="grid grid-cols-[minmax(0,10rem)_1fr_3.5rem] items-center gap-3 text-[12.5px]">
            <span className="truncate text-ink-2">{r.label}</span>
            <div className="relative h-4">
              <div className="absolute inset-y-0 left-1/2 w-px bg-line-2" />
              <div
                className={`absolute inset-y-0.5 rounded-sm ${v >= 0 ? "bg-up/70" : "bg-down/70"}`}
                style={v >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
              />
            </div>
            <span className={`num text-right ${v > 0 ? "text-up" : v < 0 ? "text-down" : "text-ink-3"}`}>
              {signed(r.value, digits, unit)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Red/green heat colour for a value relative to a symmetric scale. */
export function heat(v: number | null | undefined, scale: number) {
  if (!isNum(v)) return "transparent";
  const a = Math.min(1, Math.abs(v) / scale) * 0.55;
  return v >= 0 ? `rgba(60, 207, 145, ${a})` : `rgba(242, 112, 107, ${a})`;
}

/** Growth momentum (x) vs. inflation momentum (y), with the four regimes as quadrants. */
export function RegimeQuadrant({ growth, inflation, now }: { growth: number | null; inflation: number | null; now: string }) {
  const S = 220;
  const lim = Math.max(1.5, Math.abs(growth ?? 0) * 1.25, Math.abs(inflation ?? 0) * 1.25);
  const px = (v: number) => S / 2 + (v / lim) * (S / 2 - 14);
  const py = (v: number) => S / 2 - (v / lim) * (S / 2 - 14);
  const quads = [
    { name: "Stagflation", x: 0, y: 0 },
    { name: "Reflation", x: S / 2, y: 0 },
    { name: "Slowdown", x: 0, y: S / 2 },
    { name: "Goldilocks", x: S / 2, y: S / 2 },
  ];
  return (
    <figure className="w-full max-w-[260px]">
    <svg viewBox={`0 0 ${S} ${S}`} className="w-full" role="img" aria-label={`Current regime: ${now}`}>
      {quads.map((q) => (
        <g key={q.name}>
          <rect
            x={q.x + 1}
            y={q.y + 1}
            width={S / 2 - 2}
            height={S / 2 - 2}
            rx={8}
            fill={REGIME_COLOR[q.name]}
            fillOpacity={q.name === now ? 0.16 : 0.04}
            stroke={REGIME_COLOR[q.name]}
            strokeOpacity={q.name === now ? 0.5 : 0.12}
          />
          <text
            x={q.x + (q.x ? S / 2 - 10 : 10)}
            y={q.y + (q.y ? S / 2 - 10 : 18)}
            textAnchor={q.x ? "end" : "start"}
            fontSize="9.5"
            fontFamily="var(--font-mono)"
            letterSpacing="0.06em"
            fill={q.name === now ? REGIME_COLOR[q.name] : "var(--color-ink-3)"}
          >
            {q.name.toUpperCase()}
          </text>
        </g>
      ))}
      {isNum(growth) && isNum(inflation) ? (
        <g>
          <circle cx={px(growth)} cy={py(inflation)} r={11} fill={REGIME_COLOR[now] ?? "var(--color-accent)"} fillOpacity={0.2} />
          <circle cx={px(growth)} cy={py(inflation)} r={5} fill={REGIME_COLOR[now] ?? "var(--color-accent)"} stroke="var(--color-bg)" strokeWidth={2} />
        </g>
      ) : null}
    </svg>
      <figcaption className="label mt-2 flex justify-between !text-[9.5px]">
        <span>Growth momentum →</span>
        <span>Inflation ↑</span>
      </figcaption>
    </figure>
  );
}

export function fmtUnit(v: number | null, digits: number, unit: string) {
  if (!isNum(v)) return "—";
  return unit === "%" ? `${fmt(v, digits)}%` : unit === "k" ? `${fmt(v, digits)}k` : `${fmt(v, digits)}${unit ? ` ${unit}` : ""}`;
}
