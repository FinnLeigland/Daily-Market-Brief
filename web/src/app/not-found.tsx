import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="label mb-3 !text-accent">404</div>
      <h1 className="text-2xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
      <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-ink-2">
        The link may be old, or the page may have moved. Everything is reachable from the dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/app" className="rounded-lg bg-accent px-4 py-2 text-[13px] font-medium text-bg transition hover:brightness-110">
          Open the dashboard
        </Link>
        <Link href="/" className="rounded-lg border border-line-2 px-4 py-2 text-[13px] text-ink-2 transition hover:text-ink">
          Home
        </Link>
      </div>
    </div>
  );
}
