import Link from "next/link";
import { QuoteChange, quoteValue } from "@/components/quote";
import { Rich } from "@/components/rich";
import { Icon } from "@/components/shell/icon";
import { Pill } from "@/components/ui";
import { REGIME_COLOR } from "@/components/viz";
import { getData } from "@/lib/data";
import { day, fmt } from "@/lib/format";
import { GITHUB_URL } from "@/lib/nav";
import type { Tone } from "@/lib/types";

const INSIDE = [
  {
    href: "/app",
    title: "Daily brief",
    body: "What moved in the latest session, sector trends with their leaders and laggards, and the reading worth your time.",
  },
  {
    href: "/app/macro",
    title: "Macro & regime",
    body: "Where the economy sits in the growth and inflation cycle, the 12-month recession probability, and the signals behind both.",
  },
  {
    href: "/app/rotation",
    title: "Sector rotation",
    body: "Relative strength against the S&P 500, a leadership race, a rotation graph and a read on risk appetite.",
  },
  {
    href: "/app/screen",
    title: "Equity screen",
    body: "One up-or-down call per sector each day with the reasons and risks, upcoming catalysts and a full graded track record.",
  },
];

export default async function Landing() {
  const [l, meta] = await Promise.all([getData("landing"), getData("meta")]);
  const r = l?.regime;
  const prob = r?.recessionProb ?? null;
  const base = r?.baseRate ?? null;
  const riskTone: Tone = prob == null ? "flat" : prob >= 40 ? "bad" : base != null && prob >= base ? "warn" : "good";
  const riskWord = prob == null ? "" : prob >= 40 ? "elevated" : base != null && prob >= base ? "above average" : "below average";

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(106,165,255,0.14),transparent)]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.25]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-line) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 20%, black, transparent)",
        }}
      />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
            <rect width="32" height="32" rx="8" fill="var(--color-accent)" fillOpacity="0.14" />
            <path d="M7 21.5 12.5 15l4 3.5L24.5 10" fill="none" stroke="var(--color-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="24.5" cy="10" r="2" fill="var(--color-accent)" />
          </svg>
          <span className="text-[14px] font-semibold tracking-tight">Daily Market Brief</span>
        </div>
        <nav className="flex items-center gap-1 text-[13px]">
          <Link href="/app/methodology" className="hidden rounded-md px-3 py-1.5 text-ink-2 hover:text-ink sm:block">
            Methodology
          </Link>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="hidden rounded-md px-3 py-1.5 text-ink-2 hover:text-ink sm:block">
            Source
          </a>
          <Link href="/app" className="ml-2 rounded-lg border border-line-2 bg-panel px-3.5 py-1.5 text-ink transition hover:border-accent/50">
            Open the dashboard
          </Link>
        </nav>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-20 pt-10 md:pt-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <div className="label mb-4 !text-accent">
              Today&apos;s read{meta?.session ? ` · ${day(meta.session)} close` : ""}
            </div>
            {r ? (
              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight md:text-[56px]">
                <span style={{ color: REGIME_COLOR[r.now] }}>{r.now}</span>, with recession odds{" "}
                <span className="text-ink-2">{riskWord}.</span>
              </h1>
            ) : (
              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight md:text-[56px]">Macro & equity research, every morning.</h1>
            )}
            <div className="mt-6 max-w-xl space-y-2 text-[15.5px] leading-relaxed text-ink-2">
              {(l?.brief ?? []).map((s, i) => (
                <p key={i}>
                  <Rich text={s} />
                </p>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/app"
                className="group inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-[14px] font-medium text-bg transition hover:brightness-110"
              >
                Open the dashboard
                <Icon name="arrow" className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/app/screen"
                className="inline-flex items-center rounded-lg border border-line-2 px-5 py-2.5 text-[14px] text-ink-2 transition hover:text-ink"
              >
                See today&apos;s picks
              </Link>
            </div>
          </div>

          <div className="panel overflow-hidden shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="label">The model view</span>
              <span className="label !text-[9.5px]">{r ? `Macro data to ${day(r.asOf)}` : ""}</span>
            </div>
            <dl className="divide-y divide-line">
              <Row k="Regime">
                {r ? (
                  <>
                    <span className="font-medium" style={{ color: REGIME_COLOR[r.now] }}>
                      {r.now}
                    </span>
                    <span className="num ml-2 text-[12px] text-ink-3">{r.short}</span>
                  </>
                ) : (
                  "—"
                )}
              </Row>
              <Row k="Recession, 12 mo">
                <Pill tone={riskTone}>{prob == null ? "—" : `${fmt(prob, 0)}%`}</Pill>
                {base != null ? <span className="ml-2 text-[12px] text-ink-3">vs. {fmt(base, 0)}% base rate</span> : null}
              </Row>
              {r?.trend ? (
                <Row k="Market trend">
                  <Pill tone={r.trend.tone}>{r.trend.value}</Pill>
                  <div className="mt-1 text-[11.5px] leading-snug text-ink-3">{r.trend.detail.split(/\.\s+(?=[A-Z])/)[0].replace(/\.$/, "")}.</div>
                </Row>
              ) : null}
              {l?.screen ? (
                <Row k="Today's calls">
                  <div className="flex flex-wrap gap-1.5">
                    {l.screen.picks.map((p) => (
                      <span
                        key={`${p.sector}${p.ticker}`}
                        title={p.sector}
                        className={`num rounded-md border px-1.5 py-0.5 text-[11.5px] ${
                          p.lean === "up" ? "border-up/30 text-up" : "border-down/30 text-down"
                        }`}
                      >
                        {p.lean === "up" ? "▲" : "▼"} {p.ticker}
                      </span>
                    ))}
                  </div>
                </Row>
              ) : null}
            </dl>
            {l?.pulse?.length ? (
              <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
                {l.pulse.map((p) => (
                  <div key={p.label} className="border-line px-4 py-3 [&:not(:last-child)]:border-r">
                    <div className="label !text-[9.5px]">{p.label}</div>
                    <div className="num mt-1 text-[13.5px]">{quoteValue(p.kind, p.value)}</div>
                    <QuoteChange change={p.change} unit={p.unit} className="text-[11.5px]" />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <section className="mt-24">
          <div className="label mb-4">What&apos;s inside</div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INSIDE.map((c) => (
              <Link key={c.href} href={c.href} className="panel group p-5 transition hover:border-line-2 hover:bg-panel-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14.5px] font-semibold tracking-tight">{c.title}</h2>
                  <Icon name="arrow" className="size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-accent" />
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{c.body}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-16 grid gap-6 border-t border-line pt-10 text-[13px] leading-relaxed text-ink-2 md:grid-cols-3">
          <div>
            <div className="label mb-2">Tested, not asserted</div>
            Every signal is backtested without look-ahead, and the result is shown next to it, including when it finds no edge.
          </div>
          <div>
            <div className="label mb-2">Graded in public</div>
            Every daily stock call is saved with its price and graded after a month. The full record stays on the site.
          </div>
          <div>
            <div className="label mb-2">Always fresh</div>
            Prices, headlines and picks rebuild every 15 minutes during market hours, so pages load instantly.
          </div>
        </section>
      </main>

      <footer className="relative border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-[12px] text-ink-3">
          <span>For research and education. Not investment advice.</span>
          <span>Data: Yahoo Finance, FRED, Federal Reserve, BLS</span>
        </div>
      </footer>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] items-start gap-3 px-5 py-3.5">
      <dt className="label pt-0.5">{k}</dt>
      <dd className="min-w-0 text-[13.5px]">{children}</dd>
    </div>
  );
}
