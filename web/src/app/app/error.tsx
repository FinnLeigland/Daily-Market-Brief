"use client";

import Link from "next/link";
import { useEffect } from "react";

// Shown inside the app shell if a page fails to load its data and there's no earlier copy to fall back on.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <div className="label mb-3 !text-warn">Couldn&apos;t load this page</div>
      <h1 className="text-xl font-semibold tracking-tight">The latest data didn&apos;t come through</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
        This is usually a brief hiccup reaching the data source. Trying again normally fixes it.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={() => retry()}
          className="rounded-lg bg-accent px-4 py-2 text-[13px] font-medium text-bg transition hover:brightness-110"
        >
          Try again
        </button>
        <Link href="/app" className="rounded-lg border border-line-2 px-4 py-2 text-[13px] text-ink-2 transition hover:text-ink">
          Go to the dashboard
        </Link>
      </div>
    </div>
  );
}
