import type { Metadata } from "next";
import { Rich } from "@/components/rich";
import { Spark } from "@/components/spark";
import { QuoteChange, quoteValue } from "@/components/quote";
import { Empty, PageHeader, Pill, Section, WarnNote } from "@/components/ui";
import { getData } from "@/lib/data";
import { day, etTime, pct, toneText, toneOf } from "@/lib/format";
import type { Article, SectorCard } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DigestPage() {
  const [d, meta] = await Promise.all([getData("digest"), getData("meta")]);
  if (!d) return <Empty what="Today's brief" />;
  return (
    <>
      <PageHeader kicker={`Dashboard · ${meta?.session ? `${day(meta.session)} close` : "latest session"}`} title="Today's market brief">
        What happened in the latest session, which sectors are leading, and what&apos;s worth reading. Prices are end of day
        for the latest completed session; intraday moves refresh every 15 minutes.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="panel relative overflow-hidden p-6 lg:col-span-2">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/10 blur-3xl" />
          <div className="label mb-3">The brief</div>
          <div className="space-y-2.5 text-[15px] leading-relaxed text-ink-2">
            {d.brief.map((s, i) => (
              <p key={i}>
                <Rich text={s} />
              </p>
            ))}
          </div>
        </div>
        {d.term ? (
          <div className="panel flex flex-col p-6">
            <div className="label mb-3">Term of the day</div>
            <div className="text-lg font-semibold tracking-tight">{d.term.term}</div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{d.term.definition}</p>
          </div>
        ) : null}
      </div>

      <Section id="pulse" title="Market pulse" sub="Latest session · change from the prior close">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {d.pulse.map((p) => (
            <div key={p.label} className="panel px-4 py-3.5">
              <div className="label">{p.label}</div>
              <div className="num mt-2 text-[19px] font-medium">{quoteValue(p.kind, p.value)}</div>
              <QuoteChange change={p.change} unit={p.unit} className="mt-0.5 block text-[12.5px]" />
            </div>
          ))}
        </div>
      </Section>

      <Section id="sectors" title="Sectors to watch" sub="Sector ETFs, plus Global X AIQ for AI · trend from 50- and 200-day averages">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {d.sectors.map((s) => (
            <Sector key={s.etf} s={s} />
          ))}
        </div>
        <WarnNote>{d.caution}</WarnNote>
      </Section>

      <Section id="reading" title="Worth reading" sub="From Reuters, CNBC, Yahoo Finance, WSJ, Bloomberg and others · last 48 hours">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {d.reading.map((a) => (
            <ArticleCard key={a.link} a={a} />
          ))}
        </div>
      </Section>
    </>
  );
}

function Sector({ s }: { s: SectorCard }) {
  return (
    <div className="panel flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[15px] font-semibold tracking-tight">{s.name}</div>
          <div className="label mt-0.5">{s.etf}</div>
        </div>
        <Pill tone={s.trendTone}>{s.trend}</Pill>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="label">Today</div>
          <div className={`num mt-1 text-2xl font-medium ${toneText[toneOf(s.d1)]}`}>{pct(s.d1, 2)}</div>
        </div>
        <Spark values={s.spark} width={150} height={44} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
        {(
          [
            ["1W", s.w1],
            ["1M", s.m1],
            ["YTD", s.ytd],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <div className="label">{k}</div>
            <div className={`num mt-0.5 text-[13px] ${toneText[toneOf(v)]}`}>{pct(v)}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-ink-2">{s.note}</p>
      {s.movers.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {s.movers.map((m) => (
            <span key={m.ticker} className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white/[0.02] px-2 py-0.5 text-[11.5px]">
              <span className="font-medium">{m.ticker}</span>
              <span className={`num ${toneText[toneOf(m.change)]}`}>{pct(m.change)}</span>
            </span>
          ))}
        </div>
      ) : null}
      {s.headline ? (
        <a
          href={s.headline.link}
          target="_blank"
          rel="noreferrer"
          className="mt-auto block border-t border-line pt-3 text-[12.5px] leading-snug text-ink-2 hover:text-ink [&]:mt-4"
        >
          {s.headline.title}
          <span className="label ml-1.5 !text-[9.5px]">{s.headline.source}</span>
        </a>
      ) : null}
    </div>
  );
}

function ArticleCard({ a }: { a: Article }) {
  return (
    <a
      href={a.link}
      target="_blank"
      rel="noreferrer"
      className="panel group flex flex-col p-4 transition hover:border-line-2 hover:bg-panel-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="label !text-accent">{a.tag ?? "Markets"}</span>
        <span className="label !text-[9.5px]">
          {a.published ? `${day(a.published, false)} · ${etTime(a.published)}` : ""}
        </span>
      </div>
      <div className="mt-2 text-[13.5px] font-medium leading-snug text-ink group-hover:text-white">{a.title}</div>
      <div className="mt-auto pt-3 text-[11.5px] text-ink-3">{a.source}</div>
    </a>
  );
}
