import type { Metadata } from "next";
import { RecordTable } from "@/components/record-table";
import { Spark } from "@/components/spark";
import { Empty, Help, PageHeader, Pill, Section, Stat, WarnNote } from "@/components/ui";
import { getData } from "@/lib/data";
import { day, etTime, fmt, money, pct, signed, toneText, toneOf, weekday } from "@/lib/format";
import type { CalendarEvent, Headline, PickCard, Screen, Tone } from "@/lib/types";

export const metadata: Metadata = { title: "Equity Screen" };

export default async function ScreenPage() {
  const s = await getData("screen");
  if (!s) return <Empty what="The equity screen" />;
  const up = s.cards.filter((c) => c.lean === "up").length;

  return (
    <>
      <PageHeader kicker={`Equity Screen · ${day(s.day)}`} title="One call per sector, every day">
        Each morning the screen scores every stock in each sector against its peers on momentum, trend, valuation, growth
        and analyst upside, then makes one up-or-down call on the stock that stands out most. Every call is saved and
        graded after {s.horizon} trading days.
      </PageHeader>

      <Section
        id="picks"
        title="Today's picks"
        sub={`${s.cards.length} sectors · ${up} up, ${s.cards.length - up} down · price at the pick, change on the latest session`}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {s.cards.map((c) => (
            <Pick key={`${c.sector}${c.ticker}`} c={c} />
          ))}
        </div>
        <WarnNote>
          These are screens, not recommendations. The backtest below finds no reliable edge in the price signals, and the
          live record is shown in full, good or bad.
        </WarnNote>
      </Section>

      <Catalysts s={s} />
      <Backtest s={s} />

      <Section id="record" title="Track record" sub={`Every past idea, graded after ${s.horizon} trading days (about a month)`}>
        <RecordSummary s={s} />
        <Help className="mb-3 mt-3">
          A useful screen should show &lsquo;up&rsquo; calls rising more than &lsquo;down&rsquo; calls over time. A dozen
          ideas is noise; judge it after a few months.
        </Help>
        {s.record.length ? (
          <RecordTable rows={s.record} />
        ) : (
          <div className="panel p-6 text-[13px] text-ink-2">
            The record starts today. Each idea is saved with its price at the pick; from tomorrow this table shows the return
            since the pick, how it did against its sector ETF, and whether the call was right.
          </div>
        )}
      </Section>
    </>
  );
}

function Pick({ c }: { c: PickCard }) {
  const isUp = c.lean === "up";
  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className={`h-0.5 ${isUp ? "bg-up/70" : "bg-down/70"}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="label">{c.sector}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-semibold tracking-tight">{c.ticker}</span>
              <span className="truncate text-[12px] text-ink-3">{c.name}</span>
            </div>
          </div>
          <Pill tone={isUp ? "up" : "down"} className="!text-[12px]">
            {isUp ? "▲ Up" : "▼ Down"}
          </Pill>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <div className="num text-[17px]">{money(c.price)}</div>
            <div className="text-[11.5px] text-ink-3">
              <span className={`num ${toneText[toneOf(c.today)]}`}>{pct(c.today, 2)}</span> latest session · {c.conviction} conviction
            </div>
          </div>
          <Spark values={c.spark} width={120} height={38} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 border-t border-line p-5 text-[12.5px] leading-relaxed">
        {c.thesis ? <p className="text-ink">{c.thesis}</p> : null}
        <div>
          <div className="label mb-1.5">Why</div>
          <ul className="space-y-1.5 text-ink-2">
            {c.reasons.map((r) => (
              <li key={r} className="flex gap-2">
                <span className={`mt-2 size-1 shrink-0 rounded-full ${isUp ? "bg-up" : "bg-down"}`} />
                {r}
              </li>
            ))}
          </ul>
        </div>
        {c.risk ? (
          <div>
            <div className="label mb-1">Key risk</div>
            <p className="text-ink-2">{c.risk}</p>
          </div>
        ) : null}
        {c.invalidation ? (
          <div className="mt-auto rounded-lg border border-line bg-white/[0.02] px-3 py-2">
            <div className="label mb-0.5 !text-warn">Invalidation</div>
            <p className="text-ink-2">{c.invalidation}</p>
          </div>
        ) : null}
      </div>
    </article>
  );
}

const dirTone = (v: number): Tone => (v > 0 ? "up" : v < 0 ? "down" : "flat");
const dirMark = (v: number) => (v > 0 ? "▲" : v < 0 ? "▼" : "•");

function Effects({ h }: { h: Headline }) {
  const chips = [
    ...Object.entries(h.sectors).map(([k, v]) => ({ k, v })),
    ...Object.entries(h.tickers).map(([k, v]) => ({ k, v, ticker: true })),
  ];
  if (!chips.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <Pill key={c.k} tone={dirTone(c.v)} className={"ticker" in c ? "font-semibold" : ""}>
          {dirMark(c.v)} {c.k}
        </Pill>
      ))}
    </div>
  );
}

function Catalysts({ s }: { s: Screen }) {
  const { headlines, calendar, alsoReporting, readBy } = s.catalysts;
  return (
    <Section
      id="catalysts"
      title="Catalysts"
      sub="What today's news could move, and what's on the calendar for the next three weeks"
      right={<span className="label">{readBy === "claude" ? "Headlines read by Claude" : "Headlines read by rules"}</span>}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="panel divide-y divide-line">
          <div className="label px-5 py-3">In the news</div>
          {headlines.length ? (
            headlines.map((h) => (
              <div key={h.link} className="px-5 py-3.5">
                <a href={h.link} target="_blank" rel="noreferrer" className="text-[13.5px] font-medium leading-snug text-ink hover:text-white">
                  {h.title}
                </a>
                <div className="label mt-1 !text-[9.5px]">
                  {h.source}
                  {h.published ? ` · ${day(h.published, false)} ${etTime(h.published)}` : ""}
                  {h.mentionsPick ? <span className="ml-2 !text-accent">Mentions a pick</span> : null}
                </div>
                <Effects h={h} />
                {h.why ? <p className="help mt-2 text-[12px] leading-relaxed text-ink-3">{h.why}</p> : null}
              </div>
            ))
          ) : (
            <div className="px-5 py-6 text-[13px] text-ink-3">No market-moving headlines in the last day.</div>
          )}
        </div>
        <div className="panel self-start">
          <div className="label px-5 py-3">Coming up</div>
          <div className="divide-y divide-line border-t border-line">
            {calendar.length ? calendar.map((e) => <Event key={`${e.date}${e.event}`} e={e} />) : (
              <div className="px-5 py-6 text-[13px] text-ink-3">Nothing scheduled in the next three weeks.</div>
            )}
          </div>
          {alsoReporting.length ? (
            <div className="border-t border-line px-5 py-3 text-[12px] text-ink-3">
              <span className="label mr-2">Also reporting</span>
              {alsoReporting.join(", ")}
            </div>
          ) : null}
        </div>
      </div>
      <Help className="mt-3">
        ▲ and ▼ mark the direction a headline points for a sector or stock; • means it&apos;s relevant but the direction
        isn&apos;t clear from the headline alone.
      </Help>
    </Section>
  );
}

function Event({ e }: { e: CalendarEvent }) {
  return (
    <div className="flex gap-4 px-5 py-3">
      <div className="w-20 shrink-0">
        <div className="num text-[12px] text-ink">{weekday(e.date)}</div>
        <div className="label mt-0.5 !text-[9px]">{e.kind === "macro" ? "Macro" : "Earnings"}</div>
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-ink">
          {e.event}
          {e.pick ? <span className="label ml-2 !text-accent">Pick</span> : null}
        </div>
        <p className="mt-0.5 text-[12px] leading-relaxed text-ink-3">{e.note}</p>
        {e.sectors.length ? <div className="mt-1 text-[11px] text-ink-3">Most exposed: {e.sectors.join(", ")}</div> : null}
      </div>
    </div>
  );
}

function Backtest({ s }: { s: Screen }) {
  const b = s.backtest;
  if (!b) return null;
  const vt: Tone = b.verdict === "Evidence of an edge" ? "good" : b.verdict === "Weak, not reliable" ? "warn" : b.verdict === "Works in reverse" ? "bad" : "flat";
  return (
    <Section id="backtest" title="Has this kind of pick worked?" sub="Backtest of the screen's price signals · monthly, last 10 years">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="'Up' picks vs. group" value={signed(b.upAvg, 2, " pts")} tone={toneText[toneOf(b.upAvg)]} />
        <Stat label="'Down' picks vs. group" value={signed(b.downAvg, 2, " pts")} tone={toneText[toneOf(-(b.downAvg ?? 0))]} />
        <Stat label="Spread per month" value={signed(b.spread, 2, " pts")} />
        <Stat label="t-stat" value={fmt(b.t, 1)} />
        <Stat label="Calls right" value={`${fmt(b.hitRate, 0)}%`} />
        <Stat label="Verdict" value={<span className="text-[15px]">{b.verdict}</span>} tone={toneText[vt]} />
      </div>
      <Help className="mt-3">
        Each month since {day(b.start)}, in each sector, the strongest and weakest stock on momentum and trend were scored on
        the next month&apos;s return against their group&apos;s average ({b.months} months, {b.calls.toLocaleString("en-US")}{" "}
        calls). A t-stat above about 2 is the usual bar for &lsquo;probably not luck&rsquo;.
      </Help>
      <WarnNote>
        <b className="text-ink">If anything, this result is too kind.</b> The candidates are today&apos;s largest holdings,
        which are by definition stocks that went on to do well (survivorship bias), so the test flatters momentum.
        Valuation, growth and analyst targets can&apos;t be tested at all, because their history isn&apos;t available as
        it was known at the time.
      </WarnNote>
    </Section>
  );
}

function RecordSummary({ s }: { s: Screen }) {
  const r = s.recordSummary;
  const whole = (x: number | null) => (x == null ? "—" : `${fmt(x, 0)}%`);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Stat label="Ideas so far" value={r.ideas} />
      <Stat label="Graded (final)" value={r.final} />
      <Stat label="Right, final calls" value={whole(r.hit_final)} tone={(r.hit_final ?? 50) >= 50 ? "text-up" : "text-down"} />
      <Stat label="Right so far, all" value={whole(r.hit_all)} tone={(r.hit_all ?? 50) >= 50 ? "text-up" : "text-down"} />
      <Stat label="Avg move, 'up' calls" value={pct(r.up_avg)} tone={toneText[toneOf(r.up_avg)]} />
      <Stat label="Avg move, 'down' calls" value={pct(r.down_avg)} tone={toneText[toneOf(-(r.down_avg ?? 0))]} />
    </div>
  );
}
