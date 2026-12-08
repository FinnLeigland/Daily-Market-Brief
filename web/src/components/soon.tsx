import Link from "next/link";
import { STREAMLIT_URL } from "@/lib/nav";

export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="label mb-3 text-accent">Coming soon</div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
        {title} is moving to this version next. Until then it&apos;s available on the classic version of the dashboard.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <a
          href={STREAMLIT_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-accent px-4 py-2 text-[13px] font-medium text-bg transition hover:brightness-110"
        >
          Open the classic version
        </a>
        <Link href="/app" className="rounded-lg border border-line-2 px-4 py-2 text-[13px] text-ink-2 transition hover:text-ink">
          Back to the dashboard
        </Link>
      </div>
    </div>
  );
}
