import type { Metadata } from "next";
import { LineChart, type LineSeries } from "@/components/line-chart";
import { Rich } from "@/components/rich";
import { Empty, Help, PageHeader, Pill, Section, Stat, WarnNote } from "@/components/ui";
import { heat } from "@/components/viz";
import { getData } from "@/lib/data";
import { isNum, signed, toneText, toneOf } from "@/lib/format";
import type { Rotation, Tone } from "@/lib/types";

export const metadata: Metadata = { title: "Sector Rotation" };

const QUAD: Record<string, { tone: Tone; color: string }> = {
  Leading: { tone: "good", color: "#3ccf91" },
  Weakening: { tone: "warn", color: "#f3b53f" },
  Lagging: { tone: "bad", color: "#f2706b" },
  Improving: { tone: "flat", color: "#6aa5ff" },
};

const TAIL = 6; // weeks of tail on the rotation graph
const LEAD = ["#3ccf91", "#7ee0b5", "#b6edd3"];
const LAG = ["#f2706b", "#f59b97", "#f8c3c0"];

export default async function RotationPage() {
  const r = await getData("rotation");
  if (!r) return <Empty what="Sector rotation" />;

  const lines: LineSeries[] = r.race.lines.map((l) => {
    const li = r.race.leaders.indexOf(l.etf);
    const gi = r.race.laggards.indexOf(l.etf);
    return {
      name: `${l.sector} (${l.etf})`,
      color: li >= 0 ? LEAD[li] : gi >= 0 ? LAG[gi] : "#67768f",
      values: l.v,
      faint: li < 0 && gi < 0,
    };
  });

  return (
    <>
      <PageHeader kicker="Sector Rotation" title="Where is money moving?">
        Each sector ETF compared with the S&amp;P 500. Relative strength above zero means the sector has beaten the market
        over that window; the rotation graph shows whether that lead is growing or fading.
      </PageHeader>

      <Section id="overview" title="Where money is moving" sub="Select Sector SPDR ETFs vs. the S&P 500 · ranked by 3-month relative strength">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="panel p-6">
            <ul className="space-y-2.5 text-[14px] leading-relaxed text-ink-2">
              {r.overview.map((o, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-2.5 size-1 shrink-0 rounded-full bg-accent" />
                  <span>
                    <Rich text={o} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-3">
            <Stat
              label="Breadth"
              value={`${r.breadth.above} of ${r.breadth.total}`}
              sub="sectors above their 200-day average"
              tone={r.breadth.above / Math.max(1, r.breadth.total) >= 0.6 ? "text-up" : r.breadth.above / Math.max(1, r.breadth.total) <= 0.4 ? "text-down" : "text-ink"}
            />
            <Stat
              label="Risk appetite, 1 month"
              value={signed(r.riskChange, 1, " pts")}
              sub="cyclicals vs. defensives"
              tone={toneText[toneOf(r.riskChange)]}
            />
          </div>
        </div>
      </Section>

      <Section id="scoreboard" title="Relative-strength scoreboard" sub="Each sector's return minus the S&P 500's, in percentage points">
        <Scoreboard r={r} />
      </Section>

      <Section id="race" title="Leadership race" sub="Six months of each sector vs. the S&P 500 · above 100 means it has beaten the market">
        <div className="panel p-5">
          <LineChart dates={r.race.d} series={lines} digits={1} refLine={{ value: 100, label: "S&P 500" }} height={300} />
          <Help className="mt-3">
            The three leaders are in green and the three laggards in red; the rest are grey. Hover to see every sector on a
            given day.
          </Help>
        </div>
      </Section>

      <Section id="rrg" title="Relative rotation graph" sub="Weekly · vs. S&P 500 · tails show the last six weeks, dot is this week">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="panel p-4">
            <RRG r={r} />
          </div>
          <div className="panel p-5 text-[13px] leading-relaxed text-ink-2">
            <div className="label mb-3">How to read it</div>
            <ul className="space-y-2.5">
              <li>
                <b className="text-up">Leading</b>: beating the market, and the lead is growing.
              </li>
              <li>
                <b className="text-warn">Weakening</b>: still ahead, but losing momentum.
              </li>
              <li>
                <b className="text-down">Lagging</b>: behind the market and falling further back.
              </li>
              <li>
                <b className="text-accent">Improving</b>: still behind, but catching up.
              </li>
            </ul>
            <p className="help mt-4 text-[12.5px] text-ink-3">
              Sectors tend to rotate clockwise: Improving → Leading → Weakening → Lagging. The horizontal axis is the
              strength ratio (100 = matching the market); the vertical axis is its momentum.
            </p>
          </div>
        </div>
      </Section>

      <Section id="risk" title="Risk appetite" sub="Equal-weight cyclicals (XLK, XLY, XLI, XLF) relative to defensives (XLU, XLP, XLV) over the past year">
        <div className="panel p-5">
          <LineChart
            dates={r.riskLine.d}
            series={[{ name: "Cyclicals minus defensives", color: "#6aa5ff", values: r.riskLine.v }]}
            unit="%"
            refLine={{ value: 0 }}
            area
            height={200}
          />
          <Help className="mt-3">
            Rising means investors are favoring economically sensitive sectors (tech, discretionary, financials,
            industrials) over defensive ones (staples, utilities, health care): a risk-on tilt.
          </Help>
        </div>
        <WarnNote>{r.caution}</WarnNote>
      </Section>
    </>
  );
}

function Scoreboard({ r }: { r: Rotation }) {
  const cols = ["1W", "1M", "3M", "6M"] as const;
  return (
    <div className="panel scroll-thin overflow-x-auto">
      <table className="w-full min-w-[720px] text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-left">
            <th className="label px-4 py-3 font-normal">#</th>
            <th className="label py-3 font-normal">Sector</th>
            {cols.map((c) => (
              <th key={c} className="label px-2 py-3 text-right font-normal">
                {c}
              </th>
            ))}
            <th className="label px-2 py-3 text-right font-normal">vs. 200-day</th>
            <th className="label px-4 py-3 font-normal">Quadrant</th>
          </tr>
        </thead>
        <tbody>
          {r.scoreboard.map((s) => (
            <tr key={s.etf} className="border-b border-line last:border-0 hover:bg-white/[0.02]">
              <td className="px-4 py-2">
                <span className="num text-ink">{s.rank}</span>
                {s.rankChange ? (
                  <span className={`num ml-1.5 text-[10.5px] ${s.rankChange > 0 ? "text-up" : "text-down"}`}>
                    {s.rankChange > 0 ? "▲" : "▼"}
                    {Math.abs(s.rankChange)}
                  </span>
                ) : null}
              </td>
              <td className="py-2">
                <span className="font-medium text-ink">{s.sector}</span>
                <span className="label ml-2 !text-[9.5px]">{s.etf}</span>
              </td>
              {cols.map((c) => (
                <td key={c} className="px-1 py-1">
                  <div className="num rounded px-2 py-1 text-right text-ink" style={{ background: heat(s[c], c === "1W" ? 4 : c === "1M" ? 7 : 14) }}>
                    {signed(s[c], 1)}
                  </div>
                </td>
              ))}
              <td className={`num px-2 py-2 text-right ${toneText[toneOf(s.vs200)]}`}>{signed(s.vs200, 1, "%")}</td>
              <td className="px-4 py-2">
                <span className="flex items-center gap-1.5">
                  {s.quadrantBefore && s.quadrantBefore !== s.quadrant ? (
                    <>
                      <span className="text-[11.5px] text-ink-3">{s.quadrantBefore}</span>
                      <span className="text-ink-3">→</span>
                    </>
                  ) : null}
                  <Pill tone={QUAD[s.quadrant]?.tone ?? "flat"}>{s.quadrant}</Pill>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RRG({ r }: { r: Rotation }) {
  const W = 640;
  const H = 440;
  const P = 34;
  const xs = r.rrg.flatMap((s) => s.x.filter(isNum));
  const ys = r.rrg.flatMap((s) => s.y.filter(isNum));
  const dx = Math.max(2, ...xs.map((v) => Math.abs(v - 100))) * 1.12;
  const dy = Math.max(2, ...ys.map((v) => Math.abs(v - 100))) * 1.12;
  const px = (v: number) => P + ((v - (100 - dx)) / (2 * dx)) * (W - 2 * P);
  const py = (v: number) => H - P - ((v - (100 - dy)) / (2 * dy)) * (H - 2 * P);
  const cx = px(100);
  const cy = py(100);
  const quads = [
    { name: "Improving", x: P, y: P, w: cx - P, h: cy - P, ax: P + 8, ay: P + 16, anchor: "start" },
    { name: "Leading", x: cx, y: P, w: W - P - cx, h: cy - P, ax: W - P - 8, ay: P + 16, anchor: "end" },
    { name: "Lagging", x: P, y: cy, w: cx - P, h: H - P - cy, ax: P + 8, ay: H - P - 8, anchor: "start" },
    { name: "Weakening", x: cx, y: cy, w: W - P - cx, h: H - P - cy, ax: W - P - 8, ay: H - P - 8, anchor: "end" },
  ] as const;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Relative rotation graph">
      {quads.map((q) => (
        <g key={q.name}>
          <rect x={q.x} y={q.y} width={q.w} height={q.h} fill={QUAD[q.name].color} fillOpacity={0.05} />
          <text x={q.ax} y={q.ay} textAnchor={q.anchor} fontSize="10" fontFamily="var(--font-mono)" letterSpacing="0.08em" fill={QUAD[q.name].color} fillOpacity={0.8}>
            {q.name.toUpperCase()}
          </text>
        </g>
      ))}
      <line x1={P} x2={W - P} y1={cy} y2={cy} stroke="var(--color-line-2)" />
      <line x1={cx} x2={cx} y1={P} y2={H - P} stroke="var(--color-line-2)" />
      <text x={W - P} y={H - 10} textAnchor="end" fontSize="10" fill="var(--color-ink-3)">
        Relative strength →
      </text>
      <text x={P} y={18} fontSize="10" fill="var(--color-ink-3)">
        ↑ Momentum
      </text>
      {r.rrg.map((s) => {
        const pts = s.x
          .map((x, i) => [x, s.y[i]] as const)
          .filter((p): p is readonly [number, number] => isNum(p[0]) && isNum(p[1]))
          .slice(-TAIL);
        if (!pts.length) return null;
        const color = QUAD[s.quadrant]?.color ?? "#a2afc3";
        const [lx, ly] = pts[pts.length - 1];
        return (
          <g key={s.etf}>
            <polyline
              points={pts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={color}
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            {pts.slice(0, -1).map(([x, y], i) => (
              <circle key={i} cx={px(x)} cy={py(y)} r={1.6} fill={color} fillOpacity={0.35 + (0.4 * i) / pts.length} />
            ))}
            <circle cx={px(lx)} cy={py(ly)} r={5} fill={color} stroke="var(--color-panel)" strokeWidth={1.5}>
              <title>{`${s.sector}: ${s.quadrant}`}</title>
            </circle>
            <text x={px(lx) + 8} y={py(ly) + 3.5} fontSize="10.5" fontWeight={600} fill="var(--color-ink)">
              {s.etf}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
