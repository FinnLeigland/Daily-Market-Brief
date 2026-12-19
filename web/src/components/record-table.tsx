"use client";

import { useMemo, useState } from "react";
import type { RecordRow } from "@/lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
};
const pct = (x: number | null) =>
  x == null ? "—" : `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(1)}%`;
const tone = (x: number | null) => (x == null || x === 0 ? "text-ink-2" : x > 0 ? "text-up" : "text-down");
const usd = (x: number | null) => (x == null ? "—" : `$${x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

type Filter = "All" | "Final" | "Open";

export function RecordTable({ rows }: { rows: RecordRow[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [sector, setSector] = useState("All sectors");
  const [limit, setLimit] = useState(30);
  const sectors = useMemo(() => ["All sectors", ...Array.from(new Set(rows.map((r) => r.sector))).sort()], [rows]);
  const shown = useMemo(
    () => rows.filter((r) => (filter === "All" || r.status === filter) && (sector === "All sectors" || r.sector === sector)),
    [rows, filter, sector],
  );

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <div className="flex rounded-lg border border-line p-0.5">
          {(["All", "Final", "Open"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setLimit(30);
              }}
              className={`rounded-md px-2.5 py-1 text-[12px] transition ${filter === f ? "bg-accent/15 text-ink" : "text-ink-3 hover:text-ink-2"}`}
            >
              {f === "Final" ? "Graded" : f === "Open" ? "Still open" : "All"}
            </button>
          ))}
        </div>
        <select
          value={sector}
          onChange={(e) => {
            setSector(e.target.value);
            setLimit(30);
          }}
          className="h-8 rounded-lg border border-line bg-panel px-2 text-[12px] text-ink-2 outline-none"
          aria-label="Sector"
        >
          {sectors.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className="label ml-auto">{shown.length} ideas</span>
      </div>
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[760px] text-[12.5px]">
          <thead>
            <tr className="border-b border-line text-left">
              {["Picked", "Sector", "Stock", "Call", "Price then", "Now", "Return", "vs. sector", "Held", "Result"].map((h, i) => (
                <th key={h} className={`label px-3 py-2.5 font-normal ${i >= 4 && i <= 8 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.slice(0, limit).map((r) => (
              <tr key={`${r.date}${r.sector}${r.ticker}`} className="border-b border-line last:border-0 hover:bg-white/[0.02]">
                <td className="num px-3 py-2 text-ink-2">{short(r.date)}</td>
                <td className="px-3 py-2 text-ink-2">{r.sector}</td>
                <td className="px-3 py-2 font-semibold text-ink">{r.ticker}</td>
                <td className={`px-3 py-2 ${r.lean === "up" ? "text-up" : "text-down"}`}>{r.lean === "up" ? "▲ Up" : "▼ Down"}</td>
                <td className="num px-3 py-2 text-right text-ink-2">{usd(r.price)}</td>
                <td className="num px-3 py-2 text-right text-ink-2">{usd(r.now)}</td>
                <td className={`num px-3 py-2 text-right ${tone(r.ret)}`}>{pct(r.ret)}</td>
                <td className={`num px-3 py-2 text-right ${tone(r.vsSector)}`}>{pct(r.vsSector)}</td>
                <td className="num px-3 py-2 text-right text-ink-3">{r.held}d</td>
                <td className={`px-3 py-2 ${r.right ? "text-up" : "text-down"}`}>
                  {r.right ? "Right" : "Wrong"}
                  {r.status === "Open" ? <span className="text-ink-3"> so far</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length > limit ? (
        <button
          onClick={() => setLimit((l) => l + 60)}
          className="w-full border-t border-line py-2.5 text-[12.5px] text-ink-2 transition hover:bg-white/[0.03] hover:text-ink"
        >
          Show more ({shown.length - limit} left)
        </button>
      ) : null}
    </div>
  );
}
