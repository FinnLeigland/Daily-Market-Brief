import { day } from "@/lib/format";
import type { TapeItem } from "@/lib/types";
import { QuoteChange, quoteValue } from "../quote";
import { Spark } from "../spark";

export function Tape({ items }: { items: TapeItem[] }) {
  if (!items.length) return <div className="h-9" />;
  const row = (dup: boolean) =>
    items.map((t) => (
      <div key={`${t.ticker}${dup}`} className="flex shrink-0 items-center gap-2.5 px-5 text-[12px]" aria-hidden={dup}>
        <span className="label !text-[10px] !text-ink-2">{t.label}</span>
        <span className="num text-ink">{quoteValue(t.kind, t.last)}</span>
        <QuoteChange change={t.change} unit={t.unit} />
        <span className="label !text-[9px]">{day(t.date, false)}</span>
      </div>
    ));
  return (
    <div className="no-scrollbar relative flex h-9 items-center overflow-hidden">
      <div className="tape-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-bg to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-bg to-transparent" />
    </div>
  );
}

export function Watchlist({ items }: { items: TapeItem[] }) {
  return (
    <div className="space-y-0.5">
      {items.map((t) => (
        <div key={t.ticker} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px]">
          <div className="w-14 min-w-0">
            <div className="truncate font-medium text-ink">{t.label}</div>
            <div className="num text-[10.5px] text-ink-3">{quoteValue(t.kind, t.last)}</div>
          </div>
          <Spark values={t.spark} width={64} height={22} fill={false} className="flex-1" />
          <QuoteChange change={t.change} unit={t.unit} className="w-14 text-right text-[11px]" />
        </div>
      ))}
    </div>
  );
}
