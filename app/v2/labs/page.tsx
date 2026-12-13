import type { Metadata } from "next";
import Link from "next/link";
import { CHALLENGES, LAB_INFO, dailyChallenge } from "@/lib/v2/challenges";
import { LENSES, MOVE_BY_ID } from "@/lib/v2/moves";
import { getCurrentSession } from "@/lib/server/session";
import { listAttempts, summarise } from "@/lib/server/v2/db";
import { Stars } from "@/components/v2/Buddy";
import type { LensId } from "@/lib/v2/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Labs: practise AI on real tasks",
  description: "Live sandboxes for prompts, workflows, agents and RAG, plus AI tasting. Auto-checked, coached, free.",
  alternates: { canonical: "/v2/labs" },
};

export default async function LabsPage({ searchParams }: { searchParams: Promise<{ lens?: string }> }) {
  const { lens } = await searchParams;
  const session = await getCurrentSession();
  const progress = session ? summarise(await listAttempts(session.id)) : [];
  const best = new Map(progress.map((p) => [p.challenge, p.best]));
  const daily = dailyChallenge();
  const activeLens = LENSES.find((l) => l.id === lens)?.id as LensId | undefined;
  const list = activeLens ? CHALLENGES.filter((c) => c.lenses.includes(activeLens)) : CHALLENGES;
  const kinds = Object.keys(LAB_INFO) as (keyof typeof LAB_INFO)[];

  return (
    <main className="v2-wrap pb-16">
      <section className="grid gap-6 py-8 md:grid-cols-[1.2fr_1fr] md:items-end md:py-12">
        <div>
          <h1 className="v2-h1">Labs</h1>
          <p className="v2-muted mt-4 max-w-md text-lg font-semibold">
            {CHALLENGES.length} challenges, 3 to 6 minutes each. Real cases, hidden tests, a coach when you&apos;re stuck.
          </p>
        </div>
        <Link href={`/v2/labs/${daily.slug}`} className="v2-card v2-card-lg v2-fill v2-press" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
          <div className="v2-kicker">Today&apos;s challenge</div>
          <div className="v2-h3 mt-2">{daily.title}</div>
          <p className="mt-1 font-semibold">{daily.brief}</p>
          <div className="v2-small mt-3">{LAB_INFO[daily.lab].name} · {daily.minutes} min →</div>
        </Link>
      </section>

      <div role="group" aria-label="Filter by where you want time back" className="flex flex-wrap gap-2">
        <Link href="/v2/labs" className="v2-chip" aria-pressed={!activeLens}>Everything</Link>
        {LENSES.map((l) => (
          <Link key={l.id} href={`/v2/labs?lens=${l.id}`} className="v2-chip" aria-pressed={activeLens === l.id} style={{ ["--fill" as string]: l.color }}>
            {l.name}
          </Link>
        ))}
      </div>

      {kinds.map((kind) => {
        const items = list.filter((c) => c.lab === kind);
        if (!items.length) return null;
        const info = LAB_INFO[kind];
        return (
          <section key={kind} id={kind} className="mt-12 scroll-mt-6">
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 rounded-full" style={{ background: info.color, border: "2px solid var(--line)" }} aria-hidden />
              <h2 className="v2-h3">{info.name}</h2>
              <span className="v2-muted v2-small hidden sm:inline">{info.blurb}</span>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((c) => {
                const b = best.get(c.slug);
                return (
                  <Link key={c.slug} href={`/v2/labs/${c.slug}`} className="v2-card v2-press flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="v2-tag" style={{ ["--fill" as string]: MOVE_BY_ID[c.move].color }}>{MOVE_BY_ID[c.move].name}</span>
                      {b ? <Stars n={b.stars} size={18} /> : <span className="v2-small v2-muted">L{c.level} · {c.minutes} min</span>}
                    </div>
                    <div className="v2-h3">{c.title}</div>
                    <p className="v2-muted text-[15px] font-semibold">{c.brief}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
