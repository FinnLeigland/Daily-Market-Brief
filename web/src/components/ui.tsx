import type { ReactNode } from "react";
import type { Tone } from "@/lib/types";
import { tonePill, toneDot } from "@/lib/format";

export function PageHeader({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      <div className="label mb-2 text-accent">{kicker}</div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink md:text-[28px]">{title}</h1>
      {children ? <div className="help mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">{children}</div> : null}
    </header>
  );
}

export function Section({
  id,
  title,
  sub,
  right,
  children,
}: {
  id?: string;
  title: string;
  sub?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-28 first:mt-0">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
          {sub ? <p className="mt-0.5 text-[12.5px] text-ink-3">{sub}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Pill({ tone = "flat", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11.5px] font-medium ${tonePill[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Dot({ tone = "flat" }: { tone?: Tone }) {
  return <span className={`inline-block size-1.5 shrink-0 rounded-full ${toneDot[tone]}`} />;
}

/** A caveat the "Hide warnings" toggle can hide. */
export function WarnNote({ children }: { children: ReactNode }) {
  return (
    <div className="warn-note mt-4 flex gap-3 rounded-lg border border-warn/20 bg-warn/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-ink-2">
      <svg viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0 text-warn" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      </svg>
      <div>{children}</div>
    </div>
  );
}

/** Plain-English explanation the "Hide explanations" toggle can hide. */
export function Help({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`help text-[12.5px] leading-relaxed text-ink-3 ${className}`}>{children}</p>;
}

export function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: string;
}) {
  return (
    <div className="panel px-4 py-3">
      <div className="label">{label}</div>
      <div className={`num mt-1.5 text-xl font-medium ${tone ?? "text-ink"}`}>{value}</div>
      {sub ? <div className="mt-1 text-[12px] text-ink-3">{sub}</div> : null}
    </div>
  );
}

export function Empty({ what }: { what: string }) {
  return (
    <div className="panel px-5 py-8 text-center text-sm text-ink-3">
      {what} isn&apos;t available right now. The data refreshes every 15 minutes during market hours; check back shortly.
    </div>
  );
}
