import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CHALLENGE_SLUGS, findChallenge, LAB_INFO } from "@/lib/v2/challenges";
import { MOVE_BY_ID } from "@/lib/v2/moves";
import { getPublished } from "@/lib/server/v2/db";
import { LabRunner } from "@/components/v2/LabRunner";
import { absoluteUrl } from "@/lib/core/site";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return CHALLENGE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = findChallenge(slug);
  if (!c) return {};
  return {
    title: `${c.title}: ${LAB_INFO[c.lab].name}`,
    description: `${c.brief} A free ${c.minutes}-minute hands-on AI challenge.`,
    alternates: { canonical: absoluteUrl(`/v2/labs/${slug}`) },
  };
}

export default async function LabPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ fork?: string; replay?: string }>;
}) {
  const { slug } = await params;
  const { fork, replay } = await searchParams;
  const c = findChallenge(slug);
  if (!c) notFound();
  const blind = replay === "1";
  let initial: unknown;
  let forkedFrom: string | null = null;
  if (fork && !blind) {
    const p = await getPublished(fork).catch(() => null);
    if (p && p.challenge === slug) {
      initial = (p.payload as { submission?: unknown })?.submission;
      forkedFrom = p.title;
    }
  }
  const info = LAB_INFO[c.lab];
  const move = MOVE_BY_ID[c.move];

  return (
    <main>
      <section className="v2-fill" style={{ ["--fill" as string]: info.color, borderBottom: "var(--bw) solid var(--line)" }}>
        <div className="v2-wrap py-8 md:py-10">
          <nav aria-label="Breadcrumb" className="v2-small">
            <Link href="/v2/labs" className="underline">Labs</Link> / {info.name}
          </nav>
          <h1 className="v2-h2 mt-3">{c.title}</h1>
          <p className="mt-3 max-w-2xl text-lg font-semibold">{c.brief}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="v2-tag v2-tag-plain">{move.name}</span>
            <span className="v2-tag v2-tag-plain">Level {c.level}</span>
            <span className="v2-tag v2-tag-plain">{c.minutes} min</span>
            {blind && <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-yellow)" }}>Ghost replay: no hints</span>}
            {forkedFrom && <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-pink)" }}>Forked: {forkedFrom}</span>}
          </div>
        </div>
      </section>
      <div className="v2-wrap py-8">
        <LabRunner challenge={c} initial={initial} blind={blind} />
        {c.lesson && (
          <p className="v2-muted mt-8 font-semibold">
            Want the theory first?{" "}
            <Link className="underline" href={`/track/${c.lesson.track}/${c.lesson.module}`}>Read the lesson this practises →</Link>
          </p>
        )}
      </div>
    </main>
  );
}
