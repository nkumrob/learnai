import type { Metadata } from "next";
import Link from "next/link";
import { MOVES } from "@/lib/v2/moves";
import { TeamCreate } from "@/components/v2/TeamCreate";
import { Buddy } from "@/components/v2/Buddy";

export const metadata: Metadata = {
  title: "Team AI audit: find where AI gives your team time back",
  description: "Everyone names what eats their week. You get a heat map of which tasks AI can help with, and the labs to train each one. Free.",
  alternates: { canonical: "/v2/teams" },
};

export default function TeamsPage() {
  // A decorative preview of the heat map so people see the output first.
  const preview = [
    [3, 0, 1, 2, 0, 0, 3, 0, 2],
    [1, 2, 0, 0, 3, 0, 1, 0, 3],
    [0, 3, 2, 1, 0, 2, 0, 1, 1],
    [2, 1, 0, 3, 1, 0, 2, 0, 0],
  ];
  return (
    <main>
      <section className="v2-wrap pt-6 pb-10 md:pt-10">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h1 className="v2-h1">
              Where does your team <span className="v2-highlight" style={{ ["--hl" as string]: "var(--c-orange)" }}>lose time?</span>
            </h1>
            <p className="v2-muted mt-5 max-w-lg text-lg font-medium">
              Everyone names what eats their week. You get a heat map of where AI helps, and the labs to train it.
            </p>
          </div>
          <div className="v2-card v2-card-lg" aria-hidden>
            <div className="mb-3 flex items-center justify-between">
              <span className="v2-kicker">Example heat map</span>
              <Buddy mood="think" color="var(--c-orange)" size={48} bob={false} label="" />
            </div>
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${MOVES.length}, minmax(0, 1fr))` }}>
              {preview.flatMap((row, r) =>
                row.map((v, c) => (
                  <span
                    key={`${r}-${c}`}
                    className="aspect-square rounded-md"
                    style={{
                      background: v ? `color-mix(in srgb, ${MOVES[c].color} ${25 + v * 25}%, var(--surface))` : "var(--surface-2)",
                      border: "1.5px solid var(--line)",
                    }}
                  />
                )),
              )}
            </div>
            <div className="mt-2 grid gap-1.5 text-center text-[10px] font-semibold" style={{ gridTemplateColumns: `repeat(${MOVES.length}, minmax(0, 1fr))` }}>
              {MOVES.map((m) => <span key={m.id} className="truncate">{m.verb}</span>)}
            </div>
          </div>
        </div>
      </section>
      <section className="v2-wrap pb-10">
        <TeamCreate />
      </section>
      <section className="v2-wrap pb-16">
        <div className="v2-soft flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
          <p className="text-lg font-semibold">Want us to run training with your team, school or organisation?</p>
          <Link href="/partners" className="v2-btn v2-btn-ink">Partner with LearnAI →</Link>
        </div>
      </section>
    </main>
  );
}
