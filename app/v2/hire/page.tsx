import type { Metadata } from "next";
import { CHALLENGES, LAB_INFO } from "@/lib/v2/challenges";
import type { Challenge } from "@/lib/v2/types";
import { HireForm } from "@/components/v2/HireForm";
import { Buddy } from "@/components/v2/Buddy";

export const metadata: Metadata = {
  title: "Hire with a challenge: a free AI skills test",
  description: "Send candidates a real 5-minute AI task. See their actual work and which checks it passed, not just a score. Free.",
  alternates: { canonical: "/v2/hire" },
};

const ORDER: Challenge["lab"][] = ["prompt", "tasting", "workflow", "agent", "rag"];

export default function HirePage() {
  const groups = ORDER.map((lab) => ({
    lab,
    name: LAB_INFO[lab].name,
    color: LAB_INFO[lab].color,
    items: CHALLENGES.filter((c) => c.lab === lab).map(({ slug, title, brief, minutes, level }) => ({ slug, title, brief, minutes, level })),
  })).filter((g) => g.items.length > 0);

  return (
    <main>
      <section className="v2-wrap pt-6 pb-10 md:pt-10">
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <h1 className="v2-h1">
              Hire with a <span className="v2-highlight" style={{ ["--hl" as string]: "var(--c-green)" }}>challenge.</span>
            </h1>
            <p className="v2-muted mt-5 max-w-lg text-lg font-semibold">
              Candidates do a real 5-minute AI task. You see their work and every check it passed. Free.
            </p>
          </div>
          <ol className="grid grid-cols-3 gap-3">
            {[
              ["1", "Pick a task", "var(--c-yellow)"],
              ["2", "Send the link", "var(--c-blue)"],
              ["3", "Read their work", "var(--c-green)"],
            ].map(([n, t, c]) => (
              <li key={n} className="v2-card v2-card-sm v2-fill flex flex-col gap-2" style={{ ["--fill" as string]: c }}>
                <span className="v2-display text-4xl">{n}</span>
                <span className="text-[15px] font-extrabold leading-tight">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="v2-wrap pb-16">
        <div className="mb-6 flex items-center gap-4">
          <Buddy mood="think" color="var(--c-green)" size={56} />
          <h2 className="v2-h3">Which task should they do?</h2>
        </div>
        <HireForm groups={groups} />
      </section>
    </main>
  );
}
