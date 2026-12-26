import type { Tone } from "./types";

export const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export function fmt(x: number | null | undefined, digits = 1): string {
  if (!isNum(x)) return "—";
  return x.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function signed(x: number | null | undefined, digits = 1, unit = ""): string {
  if (!isNum(x)) return "—";
  const s = fmt(Math.abs(x), digits);
  const r = Number(s.replace(/,/g, ""));
  return `${x > 0 && r !== 0 ? "+" : x < 0 && r !== 0 ? "−" : ""}${s}${unit}`;
}

export const pct = (x: number | null | undefined, digits = 1) => signed(x, digits, "%");

export function money(x: number | null | undefined, digits = 2): string {
  return isNum(x) ? `$${fmt(x, digits)}` : "—";
}

export function toneOf(x: number | null | undefined): Tone {
  if (!isNum(x) || x === 0) return "flat";
  return x > 0 ? "up" : "down";
}

export const toneText: Record<Tone, string> = {
  good: "text-up",
  up: "text-up",
  bad: "text-down",
  down: "text-down",
  warn: "text-warn",
  flat: "text-ink-2",
};

export const toneDot: Record<Tone, string> = {
  good: "bg-up",
  up: "bg-up",
  bad: "bg-down",
  down: "bg-down",
  warn: "bg-warn",
  flat: "bg-ink-3",
};

export const tonePill: Record<Tone, string> = {
  good: "border-up/30 bg-up/10 text-up",
  up: "border-up/30 bg-up/10 text-up",
  bad: "border-down/30 bg-down/10 text-down",
  down: "border-down/30 bg-down/10 text-down",
  warn: "border-warn/30 bg-warn/10 text-warn",
  flat: "border-line-2 bg-white/5 text-ink-2",
};

export const toneStroke: Record<Tone, string> = {
  good: "var(--color-up)",
  up: "var(--color-up)",
  bad: "var(--color-down)",
  down: "var(--color-down)",
  warn: "var(--color-warn)",
  flat: "var(--color-ink-3)",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-07" -> "Dec 7, 2026" (or "Dec 7" with year=false). Parsed by hand so server and browser agree. */
export function day(iso: string | null | undefined, year = true): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m) return iso;
  if (!d || iso.length <= 7) return `${MONTHS[m - 1]} ${y}`;
  return year ? `${MONTHS[m - 1]} ${d}, ${y}` : `${MONTHS[m - 1]} ${d}`;
}

/** "Mon, Dec 7" style label for a calendar date. */
export function weekday(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd}, ${MONTHS[m - 1]} ${d}`;
}

/** Eastern-time clock for a UTC ISO timestamp, e.g. "9:18 AM ET". */
export function etTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return (
    new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }) +
    " ET"
  );
}
