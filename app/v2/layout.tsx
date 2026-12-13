import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Bricolage_Grotesque, Schibsted_Grotesk } from "next/font/google";
import { V2Header, V2TabBar } from "@/components/v2/Shell";
import { V2Footer } from "@/components/v2/Footer";
import "./v2.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], display: "swap" });
const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "LearnAI Labs - get good at AI on your real work", template: "%s - LearnAI Labs" },
  description:
    "Bring a task from your week, practise it in live AI sandboxes, get coached, and prove it with a portfolio. Free.",
  alternates: { canonical: "/v2" },
  // Preview while V2 is reviewed. Remove this (and add V2 routes to the
  // sitemap) when V2 launches.
  robots: { index: false, follow: true },
};

export type Design = "pop" | "clay";

export default async function V2Layout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const design: Design = store.get("v2design")?.value === "clay" ? "clay" : "pop";
  return (
    <div className={`v2 ${bricolage.variable} ${schibsted.variable}`} data-design={design} id="v2-root">
      <V2Header design={design} />
      <div className="pb-24 lg:pb-0">{children}</div>
      <V2Footer />
      <V2TabBar />
    </div>
  );
}
