import type { Metadata } from "next";
import { ComingSoon } from "@/components/soon";

export const metadata: Metadata = { title: "Stock Lab" };

export default function Page() {
  return <ComingSoon title="Stock Lab" />;
}
