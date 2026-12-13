import type { Metadata } from "next";
import Link from "next/link";
import { listPublished } from "@/lib/server/v2/db";
import { GalleryCard } from "@/components/v2/GalleryCard";
import { LENSES, LENS_BY_ID } from "@/lib/v2/moves";
import type { LensId } from "@/lib/v2/types";
import { Buddy } from "@/components/v2/Buddy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery: AI workflows people actually use",
  description: "Real prompts and workflows that passed LearnAI's checks. Copy one into your own lab and make it yours.",
  alternates: { canonical: "/v2/gallery" },
};

const LENS_IDS = LENSES.map((l) => l.id);

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ lens?: string }> }) {
  const { lens: raw } = await searchParams;
  const lens = LENS_IDS.includes(raw as LensId) ? (raw as LensId) : undefined;
  const items = await listPublished({ lens, limit: 60 });

  return (
    <main>
      <section className="v2-wrap pt-6 pb-10 md:pt-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="v2-h1">
              Steal this <span className="v2-highlight" style={{ ["--hl" as string]: "var(--c-pink)" }}>workflow.</span>
            </h1>
            <p className="v2-muted mt-4 max-w-md text-lg font-semibold">Prompts and workflows that passed real checks. Fork one, make it yours.</p>
          </div>
          <div className="hidden md:block"><Buddy mood="happy" color="var(--c-pink)" size={96} /></div>
        </div>

        <nav aria-label="Filter by lens" className="v2-rail mt-8">
          <Link href="/v2/gallery" className="v2-chip" aria-pressed={!lens}>Everything</Link>
          {LENSES.map((l) => (
            <Link
              key={l.id}
              href={`/v2/gallery?lens=${l.id}`}
              className="v2-chip"
              aria-pressed={lens === l.id}
              style={{ ["--fill" as string]: l.color }}
            >
              {l.name}
            </Link>
          ))}
        </nav>
      </section>

      <section className="v2-wrap pb-16">
        {items.length === 0 ? (
          <EmptyGallery lensName={lens ? LENS_BY_ID[lens].name : null} />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => (
              <li key={it.slug}>
                <GalleryCard item={it} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function EmptyGallery({ lensName }: { lensName: string | null }) {
  return (
    <div className="v2-card v2-card-lg v2-fill flex flex-col items-start gap-5 md:flex-row md:items-center" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
      <Buddy mood="think" color="var(--surface)" size={92} />
      <div className="flex-1">
        <h2 className="v2-h2">{lensName ? `Nothing for ${lensName} yet.` : "The gallery is waiting for you."}</h2>
        <p className="mt-3 max-w-lg text-lg font-semibold">Pass any lab, then hit Publish. Your workflow shows up here for others to fork.</p>
      </div>
      <Link href="/v2/labs" className="v2-btn v2-btn-ink">Pick a lab →</Link>
    </div>
  );
}
