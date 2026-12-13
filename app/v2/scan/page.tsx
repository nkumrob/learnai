import type { Metadata } from "next";
import { ScanFlow } from "@/components/v2/ScanFlow";

export const metadata: Metadata = {
  title: "Find your AI gap",
  description: "A few real situations in the apps you use. See exactly what you can and can't do with AI yet.",
  alternates: { canonical: "/v2/scan" },
};

export default function ScanPage() {
  return (
    <main className="v2-wrap pt-6 pb-20 md:pt-12">
      <ScanFlow />
    </main>
  );
}
