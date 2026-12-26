import { Shell } from "@/components/shell/shell";
import { Tape, Watchlist } from "@/components/shell/tape";
import { getData } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const [tape, meta] = await Promise.all([getData("tape"), getData("meta")]);
  return (
    <Shell
      tape={<Tape items={tape ?? []} />}
      watchlist={<Watchlist items={tape ?? []} />}
      generatedAt={meta?.generatedAt ?? null}
      savedCopySince={meta?.savedCopySince ?? null}
    >
      {children}
    </Shell>
  );
}
