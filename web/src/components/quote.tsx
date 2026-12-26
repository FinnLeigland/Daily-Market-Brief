import { fmt, signed, toneText, toneOf } from "@/lib/format";

export function quoteValue(kind: string, v: number | null) {
  if (kind === "yield") return `${fmt(v, 2)}%`;
  return fmt(v, 2);
}

export function QuoteChange({ change, unit, className = "" }: { change: number | null; unit: string; className?: string }) {
  const text = unit === "bp" ? signed(change, 1, " bp") : signed(change, 2, "%");
  return <span className={`num ${toneText[toneOf(change)]} ${className}`}>{text}</span>;
}
