import type { Metadata } from "next";
import { ComingSoon } from "@/components/soon";

export const metadata: Metadata = { title: "Analyst Desk" };

export default function Page() {
  return <ComingSoon title="Analyst Desk" />;
}
