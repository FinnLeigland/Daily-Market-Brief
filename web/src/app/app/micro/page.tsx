import type { Metadata } from "next";
import { ComingSoon } from "@/components/soon";

export const metadata: Metadata = { title: "Micro" };

export default function Page() {
  return <ComingSoon title="Micro" />;
}
