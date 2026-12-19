"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { GITHUB_URL, NAV, STREAMLIT_URL, type NavItem } from "@/lib/nav";
import { Icon } from "./icon";

type Props = {
  children: ReactNode;
  tape: ReactNode;
  watchlist: ReactNode;
  generatedAt: string | null;
  savedCopySince: string | null;
};

export function Shell({ children, tape, watchlist, generatedAt, savedCopySince }: Props) {
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setPalette((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // While the phone menu is open: Escape closes it and the page behind it doesn't scroll.
  useEffect(() => {
    if (!menu) return;
    const undo = lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => {
      undo();
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <div className="min-h-dvh md:pl-60">
      {/* sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-panel transition-transform md:translate-x-0 ${
          menu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5 px-5 pb-5 pt-5">
          <Logo />
          <div className="leading-tight">
            <div className="text-[13.5px] font-semibold tracking-tight">Daily Market Brief</div>
            <div className="label !text-[9.5px]">Macro & equity research</div>
          </div>
        </Link>
        <nav className="scroll-thin flex-1 overflow-y-auto px-3">
          {NAV.map((g) => (
            <div key={g.group} className="mb-5">
              <div className="label px-2 pb-1.5">{g.group}</div>
              {g.items.map((it) => (
                <NavLink key={it.href} item={it} active={isActive(pathname, it.href)} onNavigate={() => setMenu(false)} />
              ))}
            </div>
          ))}
          <div className="mb-5">
            <div className="label px-2 pb-1.5">Watchlist</div>
            {watchlist}
          </div>
        </nav>
        <div className="border-t border-line px-5 py-3.5 text-[11.5px] text-ink-3">
          <Updated generatedAt={generatedAt} savedCopySince={savedCopySince} />
          <div className="mt-1.5 flex gap-3">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="hover:text-ink">
              Source
            </a>
            <a href={STREAMLIT_URL} target="_blank" rel="noreferrer" className="hover:text-ink">
              Classic version
            </a>
          </div>
        </div>
      </aside>
      {menu ? <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMenu(false)} /> : null}

      {/* top bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-bg">
        <div className="flex h-14 items-center gap-3 px-4 md:px-6">
          <button
            className="-ml-1 rounded-md p-1.5 text-ink-2 hover:bg-white/5 md:hidden"
            onClick={() => setMenu(true)}
            aria-label="Open menu"
          >
            <Icon name="menu" className="size-5" />
          </button>
          <button
            onClick={() => setPalette(true)}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-left text-[13px] text-ink-3 transition hover:border-line-2 hover:text-ink-2 md:max-w-sm"
          >
            <Icon name="search" />
            <span className="truncate">Jump to a page or section</span>
            <kbd className="num ml-auto hidden rounded border border-line-2 px-1.5 py-px text-[10.5px] sm:inline">⌘K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <Toggle cls="hide-help" label="explanations" />
            <Toggle cls="hide-warn" label="warnings" />
          </div>
        </div>
        <div className="border-t border-line">{tape}</div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 pb-24 pt-7 md:px-8">{children}</main>

      {palette ? <Palette onClose={() => setPalette(false)} /> : null}
    </div>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(href + "/");
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`group flex items-center gap-2.5 rounded-md px-2 py-[7px] text-[13px] transition ${
        active ? "bg-accent/10 text-ink" : "text-ink-2 hover:bg-white/[0.04] hover:text-ink"
      }`}
    >
      <Icon name={item.icon} className={`size-4 ${active ? "text-accent" : "text-ink-3 group-hover:text-ink-2"}`} />
      {item.label}
      {item.soon ? (
        <span className="label ml-auto rounded border border-line-2 px-1 py-px !text-[9px]">Soon</span>
      ) : null}
    </Link>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" fillOpacity="0.14" />
      <path
        d="M7 21.5 12.5 15l4 3.5L24.5 10"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="10" r="2" fill="var(--color-accent)" />
    </svg>
  );
}

// The data job runs at least once a day, weekends included; anything older means it has stopped.
const STALE_MINUTES = 30 * 60;

function Updated({
  generatedAt,
  savedCopySince,
  compact = false,
}: {
  generatedAt: string | null;
  savedCopySince: string | null;
  compact?: boolean;
}) {
  const now = useSyncExternalStore(subscribeMinute, currentMinute, () => null);
  if (!generatedAt) return <div>Waiting for the first data run</div>;
  const mins = now ? Math.max(0, Math.round((now - Date.parse(generatedAt)) / 60000)) : null;
  const age =
    mins == null
      ? ""
      : mins < 1
        ? "just now"
        : mins < 60
          ? `${mins} min ago`
          : mins < 2880
            ? `${Math.round(mins / 60)} hr ago`
            : `${Math.round(mins / 1440)} days ago`;
  const stale = mins != null && mins > STALE_MINUTES;
  return (
    <div className="flex items-center gap-2" title={stale ? "The scheduled data refresh hasn't run recently" : undefined}>
      <span className={`size-1.5 shrink-0 rounded-full ${stale ? "bg-down" : savedCopySince ? "bg-warn" : "bg-up"}`} />
      <span className="whitespace-nowrap">
        {compact ? "" : stale ? "Data may be out of date · " : "Data updated "}
        <span suppressHydrationWarning>{age}</span>
      </span>
    </div>
  );
}

function lockScroll() {
  const prev = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  return () => {
    document.body.style.overflow = prev;
  };
}

function subscribeMinute(cb: () => void) {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
}
const currentMinute = () => Math.floor(Date.now() / 60_000) * 60_000;

function subscribeHtmlClass(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

function Toggle({ cls, label }: { cls: "hide-help" | "hide-warn"; label: string }) {
  const hidden = useSyncExternalStore(
    subscribeHtmlClass,
    () => document.documentElement.classList.contains(cls),
    () => false,
  );
  function flip() {
    const next = !hidden;
    document.documentElement.classList.toggle(cls, next);
    try {
      localStorage.setItem(`dmb:${cls}`, next ? "1" : "0");
    } catch {}
  }
  return (
    <button
      onClick={flip}
      aria-pressed={hidden}
      className={`h-8 rounded-lg border px-2.5 text-[12px] transition ${
        hidden ? "border-accent/40 bg-accent/10 text-ink" : "border-line text-ink-2 hover:border-line-2 hover:text-ink"
      }`}
    >
      <span className="hidden sm:inline">{hidden ? "Show" : "Hide"} </span>
      <span className="sm:hidden">{hidden ? "+" : "−"} </span>
      {label}
    </button>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const all = useMemo(
    () =>
      NAV.flatMap((g) =>
        g.items.flatMap((it) => [
          { key: it.href, title: it.label, hint: it.soon ? "Coming soon" : g.group, href: it.href },
          ...(it.sections ?? []).map(([id, t]) => ({ key: `${it.href}#${id}`, title: t, hint: it.label, href: `${it.href}#${id}` })),
        ]),
      ),
    [],
  );
  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return all;
    return all.filter((i) => `${i.title} ${i.hint}`.toLowerCase().includes(s));
  }, [q, all]);

  useEffect(() => {
    input.current?.focus();
    return lockScroll();
  }, []);
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh]" onClick={onClose}>
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-line-2 bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Jump to"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Icon name="search" className="size-4 text-ink-3" />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(s + 1, items.length - 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              }
              if (e.key === "Enter" && items[sel]) go(items[sel].href);
            }}
            placeholder="Jump to a page or section…"
            className="h-12 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-3"
          />
          <kbd className="num rounded border border-line-2 px-1.5 py-px text-[10.5px] text-ink-3">esc</kbd>
        </div>
        <div ref={listRef} className="scroll-thin max-h-[50vh] overflow-y-auto p-1.5">
          {items.length ? (
            items.map((it, i) => (
              <button
                key={it.key}
                data-i={i}
                onMouseMove={() => setSel(i)}
                onClick={() => go(it.href)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] ${
                  i === sel ? "bg-accent/12 text-ink" : "text-ink-2"
                }`}
              >
                <span>{it.title}</span>
                <span className="label !text-[9.5px]">{it.hint}</span>
              </button>
            ))
          ) : (
            <div className="px-3 py-6 text-center text-[13px] text-ink-3">No match</div>
          )}
        </div>
      </div>
    </div>
  );
}
