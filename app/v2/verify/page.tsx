import type { Metadata } from "next";
import { VerifyForm } from "@/components/v2/VerifyForm";
import { Buddy } from "@/components/v2/Buddy";

export const metadata: Metadata = {
  title: "Verify a LearnAI certificate",
  description: "Paste a LearnAI certificate link or code to see its public verification page.",
  alternates: { canonical: "/v2/verify" },
};

export default function VerifyPage() {
  return (
    <main className="v2-wrap pt-6 pb-16 md:pt-10">
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div>
          <h1 className="v2-h1">
            Is it <span className="v2-highlight" style={{ ["--hl" as string]: "var(--c-green)" }}>real?</span>
          </h1>
          <p className="v2-muted mt-5 max-w-md text-lg font-semibold">Every LearnAI certificate has its own public page. Paste the link or code to check it.</p>
        </div>
        <div className="hidden justify-center lg:flex"><Buddy mood="think" color="var(--c-green)" size={140} /></div>
      </div>
      <div className="mt-10"><VerifyForm /></div>
    </main>
  );
}
