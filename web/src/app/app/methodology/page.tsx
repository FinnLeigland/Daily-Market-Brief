import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/ui";
import { GITHUB_URL } from "@/lib/nav";

export const metadata: Metadata = { title: "Methodology" };

const BLOCKS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Data and refresh",
    body: (
      <>
        Prices come from Yahoo Finance, economic series from FRED (St. Louis Fed), headlines from Google News feeds for
        major outlets, and the calendar from the Federal Reserve&apos;s FOMC schedule and the BLS release calendar. A
        scheduled GitHub Actions job rebuilds the prices, headlines and picks every 15 minutes on weekdays during market
        hours, the slower economic pages every hour, and everything again each morning.
        This site serves those prebuilt files, so a page never waits on a data provider.
      </>
    ),
  },
  {
    title: "Economic regime",
    body: (
      <>
        Growth momentum is the six-month change in the three-month average of industrial production&apos;s year-over-year
        growth; inflation momentum is the same for CPI. Their signs place each month in one of four regimes: Goldilocks
        (growth up, inflation down), Reflation (both up), Stagflation (growth down, inflation up) and Slowdown (both down).
        A switch only counts once the new reading holds for two months. Sector returns by regime use a two-month lag, since
        each month&apos;s data is only published the following month.
      </>
    ),
  },
  {
    title: "Recession probability",
    body: (
      <>
        A logistic regression estimates the chance the economy is in an NBER-dated recession at some point in the next 12
        months, from three inputs: the 12-month average of the 10-year minus 3-month Treasury spread, the Sahm-rule
        unemployment gap, and industrial production growth. It is trained on data since 1982. As an honest check, a copy
        fitted only through 2005 is scored on 2006 onward, which covers 2008 and 2020; that out-of-sample AUC is shown on
        the Macro page.
      </>
    ),
  },
  {
    title: "Market trend filter",
    body: (
      <>
        The S&amp;P 500 is &ldquo;in&rdquo; when it closes a month above its 200-day average and in T-bills otherwise.
        Tested since 1994, the rule mostly reduces drawdowns rather than raising returns.
      </>
    ),
  },
  {
    title: "Sector rotation",
    body: (
      <>
        Relative strength is each sector ETF&apos;s return minus the S&amp;P 500&apos;s over 1 week to 6 months. The rotation
        graph is a simplified RRG built from weekly prices: the horizontal axis is the sector&apos;s strength ratio against
        the index (100 = matching it), the vertical axis is that ratio&apos;s recent momentum. Backtests since 1999 find
        that neither quadrants nor trend labels predict the next month on their own, and the site says so where they appear.
      </>
    ),
  },
  {
    title: "Equity Screen",
    body: (
      <>
        Within each sector, every candidate is scored against its peers on five signals: momentum (35%), trend (20%),
        valuation (15%), revenue growth (15%) and analyst upside (15%). Each signal is a robust z-score (distance from the
        group median, scaled by the median absolute deviation), so one outlier can&apos;t distort the rest. The stock with
        the strongest score in either direction becomes the day&apos;s call, and a stock can&apos;t be featured again for
        10 days. Every call is saved with its price and graded after 21 trading days, against both zero and its sector ETF.
        The price signals are backtested monthly without look-ahead, and the result is reported with its t-stat, edge or
        not.
      </>
    ),
  },
];

export default function MethodologyPage() {
  return (
    <>
      <PageHeader kicker="Methodology" title="How the numbers are made">
        Every model here is simple on purpose, tested out of sample where it can be, and shown with its weaknesses. The full
        code is open source.
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        {BLOCKS.map((b) => (
          <div key={b.title} className="panel p-6">
            <h2 className="text-[15px] font-semibold tracking-tight">{b.title}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{b.body}</p>
          </div>
        ))}
      </div>
      <Section title="Source code" sub="Python models and data pipeline, plus this Next.js site">
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="text-[13.5px] text-accent hover:underline">
          github.com/FinnLeigland/Daily-Market-Brief
        </a>
      </Section>
    </>
  );
}
