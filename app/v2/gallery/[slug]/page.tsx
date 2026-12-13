import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublished, listPublished } from "@/lib/server/v2/db";
import { findChallenge, LAB_INFO } from "@/lib/v2/challenges";
import { LENS_BY_ID, MOVE_BY_ID } from "@/lib/v2/moves";
import type { LensId } from "@/lib/v2/types";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/core/site";
import { JsonLd } from "@/components/JsonLd";
import { SubmissionView } from "@/components/v2/SubmissionView";
import { ForkButton } from "@/components/v2/ForkButton";
import { GalleryCard } from "@/components/v2/GalleryCard";
import { Buddy } from "@/components/v2/Buddy";

export const dynamic = "force-dynamic";

// User-written text goes into JSON-LD: strip angle brackets so it can never
// close the script tag.
const safe = (s: string) => s.replace(/[<>]/g, "");

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublished(slug);
  if (!item) return { title: "Not found" };
  const challenge = findChallenge(item.challenge);
  const kind = challenge?.lab === "prompt" ? "AI prompt" : "AI workflow";
  const url = absoluteUrl(`/v2/gallery/${slug}`);
  const description = item.summary.slice(0, 155);
  return {
    title: `${kind}: ${item.title}`,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${kind}: ${item.title} - ${SITE_NAME}`, description, url, type: "article" },
    twitter: { card: "summary_large_image", title: `${kind}: ${item.title}`, description },
  };
}

export default async function PublishedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getPublished(slug);
  if (!item) notFound();
  const challenge = findChallenge(item.challenge);
  const lab = challenge ? LAB_INFO[challenge.lab] : null;
  const move = challenge ? MOVE_BY_ID[challenge.move] : null;
  const lens = item.lens && item.lens in LENS_BY_ID ? LENS_BY_ID[item.lens as LensId] : null;
  const submission = (item.payload as { submission?: unknown } | null)?.submission ?? null;
  const related = (await listPublished({ challenge: item.challenge, limit: 4 })).filter((r) => r.slug !== item.slug).slice(0, 3);
  const url = absoluteUrl(`/v2/gallery/${slug}`);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: safe(item.title),
    description: safe(item.summary),
    url,
    dateCreated: new Date(item.createdAt).toISOString(),
    isAccessibleForFree: true,
    learningResourceType: lab?.name ?? "AI workflow",
    teaches: move?.name,
    ...(item.author ? { author: { "@type": "Person", name: safe(item.author) } } : {}),
    publisher: { "@type": "Organization", name: SITE_NAME, "@id": `${SITE_URL}/#org` },
    interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/ShareAction", userInteractionCount: item.forks },
  };

  return (
    <main>
      <JsonLd data={jsonLd} />
      <section className="v2-wrap pt-6 pb-10 md:pt-10">
        <Link href="/v2/gallery" className="v2-small v2-muted hover:underline">← Gallery</Link>
        <div className="mt-5 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <div>
            <div className="flex flex-wrap gap-2">
              {lab && <span className="v2-tag" style={{ ["--fill" as string]: lab.color }}>{lab.name}</span>}
              {lens && <span className="v2-tag" style={{ ["--fill" as string]: lens.color }}>{lens.name}</span>}
              {move && <span className="v2-tag">{move.name}</span>}
            </div>
            <h1 className="v2-h2 mt-4">{item.title}</h1>
            <p className="v2-muted mt-4 max-w-2xl text-lg font-semibold">{challenge?.brief ?? item.summary}</p>
            <p className="v2-small v2-muted mt-3">
              {item.author ? (
                item.authorHandle ? (
                  <>Shared by <Link href={`/v2/p/${item.authorHandle}`} className="underline">{item.author}</Link></>
                ) : (
                  <>Shared by {item.author}</>
                )
              ) : (
                <>Shared by a LearnAI learner</>
              )}{" "}
              · {new Date(item.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <div className="mt-8"><SubmissionView submission={submission} /></div>
          </div>

          <aside className="v2-card v2-card-lg lg:sticky lg:top-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex gap-6">
                <div>
                  <div className="v2-display text-5xl">{item.score}</div>
                  <div className="v2-small v2-muted">checked score</div>
                </div>
                <div>
                  <div className="v2-display text-5xl">{item.forks}</div>
                  <div className="v2-small v2-muted">{item.forks === 1 ? "fork" : "forks"}</div>
                </div>
              </div>
              <Buddy mood="happy" color={lab?.color ?? "var(--c-yellow)"} size={64} />
            </div>
            <p className="mt-5 text-[15px] font-semibold">
              This passed LearnAI&apos;s checks{challenge ? ` in ${challenge.title}` : ""}. Fork it to run it on the same cases, change it, and make it yours.
            </p>
            <div className="mt-5"><ForkButton slug={item.slug} /></div>
            {challenge && (
              <Link href={`/v2/labs/${challenge.slug}`} className="v2-btn v2-btn-block mt-3">Start from scratch instead</Link>
            )}
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="v2-wrap pb-16">
          <h2 className="v2-h3 mb-5">More takes on the same task</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <li key={r.slug}><GalleryCard item={r} /></li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
