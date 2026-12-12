import type { Metadata } from "next";
import { LineChart } from "@/components/line-chart";
import { Spark } from "@/components/spark";
import { Dot, Empty, Help, PageHeader, Pill, Section, Stat, WarnNote } from "@/components/ui";
import { BarList, fmtUnit, heat, REGIME_COLOR, RegimeQuadrant } from "@/components/viz";
import { getData } from "@/lib/data";
import { day, fmt, signed, toneText } from "@/lib/format";
import type { Macro, MonitorRow } from "@/lib/types";

export const metadata: Metadata = { title: "Macro & Regime" };

export default async function MacroPage() {
  const m = await getData("macro");
  if (!m) return <Empty what="The macro view" />;
  const { regime, recession, charts } = m;
  const riskTone = (recession.prob ?? 0) >= 40 ? "bad" : (recession.prob ?? 0) >= (recession.baseRate ?? 0) ? "warn" : "good";
  const recessionsSince1982 = charts.recessions.filter(([, b]) => b >= "1982-01-01");

  return (
    <>
      <PageHeader kicker="Macro & Regime" title="Where are we in the economic cycle?">
        The regime comes from the six-month change in smoothed industrial-production growth and CPI inflation; a switch
        only counts once the new reading holds for two months. Each regime has historically favored different sectors.
      </PageHeader>

      {/* hero */}
      <div className="panel relative overflow-hidden">
        <div
          className="pointer-events-none absolute -left-20 -top-32 size-96 rounded-full blur-3xl"
          style={{ background: REGIME_COLOR[regime.now] ?? "var(--color-accent)", opacity: 0.08 }}
        />
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:p-8">
          <div>
            <div className="label">Current regime</div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="text-4xl font-semibold tracking-tight md:text-5xl" style={{ color: REGIME_COLOR[regime.now] }}>
                {regime.now}
              </span>
              <Pill tone={riskTone} className="!text-[12px]">
                Recession odds {fmt(recession.prob, 0)}%
              </Pill>
            </div>
            <div className="num mt-2 text-[13px] text-ink-2">{regime.short}</div>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-2">{regime.description}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[12px]">
              <Meta k="Data as of" v={day(regime.asOf)} />
              <Meta k="Growth momentum" v={signed(regime.growthMomentum, 2)} />
              <Meta k="Inflation momentum" v={signed(regime.inflationMomentum, 2)} />
              <Meta k="Base rate" v={`${fmt(recession.baseRate, 0)}%`} />
            </div>
          </div>
          <div className="flex items-center justify-center md:w-64">
            <RegimeQuadrant growth={regime.growthMomentum} inflation={regime.inflationMomentum} now={regime.now} />
          </div>
        </div>
        {m.timeline.length ? (
          <div className="border-t border-line px-6 py-4 md:px-8">
            <div className="label mb-2">Recent regimes</div>
            <div className="flex gap-1">
              {[...m.timeline].reverse().map((t) => (
                <div key={t.start} className="min-w-0" style={{ flex: t.months }}>
                  <div className="h-1.5 rounded-full" style={{ background: REGIME_COLOR[t.regime] }} />
                  <div className="mt-1.5 truncate text-[11px] text-ink-2">{t.regime}</div>
                  <div className="num truncate text-[10px] text-ink-3">
                    {day(t.start)}
                    {t.months > 1 ? ` – ${day(t.end)}` : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <Section id="summary" title="Model & market summary" sub="Each row is one input to the view, with the evidence behind it">
        <div className="panel divide-y divide-line">
          {m.assessment.map((a) => (
            <div key={a.key} className="grid gap-2 px-5 py-3.5 md:grid-cols-[11rem_13rem_1fr] md:items-center md:gap-4">
              <div className="label !text-ink-2">{a.key}</div>
              <div>
                <Pill tone={a.tone}>
                  <Dot tone={a.tone} />
                  {a.value}
                </Pill>
              </div>
              <div className="text-[13px] leading-relaxed text-ink-2">{a.detail}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="monitor" title="Monitored signals" sub="Latest reading, the trend over two years, and the change from six months ago">
        <div className="space-y-5">
          {m.monitor.map((g) => (
            <div key={g.group}>
              <div className="label mb-2">{g.group}</div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {g.rows.map((r) => (
                  <Signal key={r.label} r={r} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="growth" title="Growth & jobs" sub="Monthly · FRED">
        <div className="grid gap-4 lg:grid-cols-3">
          <ChartCard title="Industrial production" sub="Year over year">
            <LineChart dates={charts.ipYoy.d} series={[{ name: "Industrial production", color: "#6aa5ff", values: charts.ipYoy.v }]} unit="%" refLine={{ value: 0 }} area height={170} />
          </ChartCard>
          <ChartCard title="Nonfarm payrolls" sub="Monthly change, thousands">
            <LineChart dates={charts.payrolls.d} series={[{ name: "Payrolls", color: "#3ccf91", values: charts.payrolls.v }]} unit="k" digits={0} refLine={{ value: 0 }} area height={170} />
          </ChartCard>
          <ChartCard title="Unemployment rate" sub="Percent of the labor force">
            <LineChart dates={charts.unrate.d} series={[{ name: "Unemployment", color: "#f3b53f", values: charts.unrate.v }]} unit="%" height={170} />
          </ChartCard>
        </div>
      </Section>

      <Section id="inflation" title="Inflation & rates" sub="CPI monthly · rates weekly · FRED">
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Consumer prices" sub="Year over year · dashed line is the Fed's 2% target">
            <LineChart
              dates={charts.cpi.d}
              series={[
                { name: "CPI", color: "#f2706b", values: charts.cpi.v },
                { name: "Core CPI", color: "#f3b53f", values: charts.core.v },
              ]}
              unit="%"
              refLine={{ value: 2, label: "2% target" }}
            />
          </ChartCard>
          <ChartCard title="Policy rate and Treasury yields" sub="Percent">
            <LineChart
              dates={charts.fed.d}
              series={[
                { name: "Fed funds", color: "#a2afc3", values: charts.fed.v },
                { name: "2-year", color: "#6aa5ff", values: charts.y2.v },
                { name: "10-year", color: "#3ccf91", values: charts.y10.v },
              ]}
              unit="%"
              digits={2}
            />
          </ChartCard>
        </div>
      </Section>

      <Section id="recession" title="Recession risk" sub="Probability the economy is in a recession at some point in the next 12 months · shaded bars are NBER recessions">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="panel p-5 lg:col-span-2">
            <LineChart
              dates={charts.recessionProb.d}
              series={[{ name: "Recession probability", color: "#f2706b", values: charts.recessionProb.v }]}
              unit="%"
              digits={0}
              bands={recessionsSince1982}
              refLine={recession.baseRate != null ? { value: recession.baseRate, label: "Base rate" } : undefined}
              area
              yMin={0}
              height={240}
            />
            <Help className="mt-3">
              A logistic regression on the 10Y–3M Treasury spread (12-month average), the Sahm-rule unemployment gap and
              industrial-production growth, fitted to NBER recession dates since 1982. Fitted through 2005 and scored on 2006
              onward, its AUC is {fmt(recession.aucOos, 2)} (0.5 is a coin flip, 1.0 is perfect). The signals on the right are
              context, not all of them model inputs.
            </Help>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="12-month odds" value={`${fmt(recession.prob, 0)}%`} tone={toneText[riskTone]} />
              <Stat label="Base rate" value={`${fmt(recession.baseRate, 0)}%`} sub="Share of all months" />
            </div>
            <div className="panel divide-y divide-line">
              {recession.lights.map((l) => (
                <div key={l.name} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-1.5">
                    <Dot tone={l.tone} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[12.5px] text-ink">{l.name}</span>
                      <span className={`num text-[12.5px] ${toneText[l.tone]}`}>{l.value}</span>
                    </div>
                    <div className="help text-[11.5px] text-ink-3">{l.why}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section id="playbook" title="Regime playbook" sub="Average excess return vs. the S&P 500 in each regime, percentage points per year">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="panel p-5">
            <div className="label mb-3">In {regime.now}</div>
            <BarList rows={m.playbook.map((p) => ({ label: p.sector, value: p.value }))} digits={0} />
          </div>
          <RegimeTable m={m} />
        </div>
        <WarnNote>{m.playbookCaution}</WarnNote>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {m.regimeShares.map((r) => (
            <div key={r.regime} className="panel px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: REGIME_COLOR[r.regime] }} />
                <span className="text-[13px] font-medium">{r.regime}</span>
              </div>
              <div className="num mt-2 text-lg">{fmt(r.share, 0)}%</div>
              <div className="text-[11.5px] text-ink-3">
                of months · avg {fmt(r.avg, 0)} mo, longest {fmt(r.longest, 0)}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <span className="label mr-2">{k}</span>
      <span className="num text-ink-2">{v}</span>
    </div>
  );
}

function ChartCard({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="panel p-5">
      <div className="mb-3">
        <div className="text-[13.5px] font-medium">{title}</div>
        {sub ? <div className="text-[11.5px] text-ink-3">{sub}</div> : null}
      </div>
      {children}
    </div>
  );
}

function Signal({ r }: { r: MonitorRow }) {
  const changeText =
    r.unit === "%" ? signed(r.change, r.digits, " pts") : r.unit === "k" ? signed(r.change, r.digits, "k") : signed(r.change, r.digits, ` ${r.unit}`);
  return (
    <div className="panel p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] text-ink">{r.label}</div>
          <div className="label mt-0.5 !text-[9.5px]">
            {r.src} · {day(r.asOf)}
          </div>
        </div>
        <Dot tone={r.tone} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <div className="num text-[22px] font-medium leading-none">{fmtUnit(r.latest, r.digits, r.unit)}</div>
          <div className={`num mt-1.5 text-[11.5px] ${toneText[r.tone]}`}>{changeText} vs. 6 mo ago</div>
        </div>
        <Spark
          values={r.spark}
          width={110}
          height={36}
          color={r.tone === "good" ? "var(--color-up)" : r.tone === "bad" ? "var(--color-down)" : "var(--color-accent)"}
        />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-2.5 text-[11.5px]">
        <Cell k="Prior" v={fmtUnit(r.prior, r.digits, r.unit)} />
        <Cell k="6 mo" v={fmtUnit(r.sixAgo, r.digits, r.unit)} />
        <Cell k="1 yr" v={fmtUnit(r.yearAgo, r.digits, r.unit)} />
      </div>
    </div>
  );
}

function Cell({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="label !text-[9.5px]">{k}</div>
      <div className="num text-ink-2">{v}</div>
    </div>
  );
}

function RegimeTable({ m }: { m: Macro }) {
  const t = m.regimeTable;
  const scale = Math.max(5, ...t.values.flat().map((v) => Math.abs(v ?? 0))) * 0.8;
  return (
    <div className="panel scroll-thin overflow-x-auto p-5">
      <table className="w-full min-w-[460px] text-[12px]">
        <thead>
          <tr>
            <th className="label pb-2 text-left font-normal">Sector</th>
            {t.regimes.map((r) => (
              <th key={r} className="pb-2 text-right font-normal">
                <span className="label" style={{ color: r === m.regime.now ? REGIME_COLOR[r] : undefined }}>
                  {r}
                </span>
                <div className="num text-[10px] text-ink-3">{t.months[r]} mo</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.sectors.map((s, j) => (
            <tr key={s} className="border-t border-line">
              <td className="py-1.5 pr-3 text-ink-2">{s}</td>
              {t.regimes.map((r, i) => (
                <td key={r} className="py-1 pl-1">
                  <div className="num rounded px-2 py-1 text-right text-ink" style={{ background: heat(t.values[i][j], scale) }}>
                    {signed(t.values[i][j], 1)}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
