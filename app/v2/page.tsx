import Link from "next/link";
import { GapMap } from "@/components/v2/GapMap";
import { AppWindow } from "@/components/v2/sim/AppWindow";
import { MiniTasting } from "@/components/v2/MiniTasting";
import { Buddy } from "@/components/v2/Buddy";
import { LabGlyph } from "@/components/v2/LabGlyph";
import { JsonLd } from "@/components/JsonLd";
import { CHALLENGES, LAB_INFO } from "@/lib/v2/challenges";
import { TASTING_ITEMS } from "@/lib/v2/content/tasting";
import { TRACK_DEFS } from "@/lib/server/content/tracks-definition";
import { listPublished } from "@/lib/server/v2/db";
import { absoluteUrl, SITE_NAME } from "@/lib/core/site";

export const dynamic = "force-dynamic";

const LEVEL_COLORS = ["var(--c-green)", "var(--c-blue)", "var(--c-yellow)", "var(--c-orange)", "var(--c-purple)"];

export default async function V2Home() {
  let gallery: Awaited<ReturnType<typeof listPublished>> = [];
  try {
    gallery = await listPublished({ limit: 6 });
  } catch {
    gallery = [];
  }
  const labs = Object.entries(LAB_INFO) as [keyof typeof LAB_INFO, (typeof LAB_INFO)[keyof typeof LAB_INFO]][];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} Labs challenges`,
    itemListElement: CHALLENGES.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": "LearningResource", name: c.title, description: c.brief, url: absoluteUrl(`/v2/labs/${c.slug}`), isAccessibleForFree: true },
    })),
  };

  return (
    <main>
      <JsonLd data={jsonLd} />

      {/* HERO: find your gap */}
      <section className="v2-wrap pt-6 pb-14 md:pt-12 md:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="v2-sticker">Free</span>
              <span className="v2-sticker">No sign-up</span>
            </div>
            <h1 className="v2-h1 mt-6">
              What&apos;s your
              <br />
              <span className="v2-highlight">AI gap?</span>
            </h1>
            <p className="v2-muted mt-5 max-w-md text-lg">Real situations in the apps you use. See what you can and can&apos;t do with AI yet, then close it by doing.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/v2/scan" className="v2-btn v2-btn-primary">Find my gap →</Link>
              <Link href="/v2/labs" className="v2-btn">Browse the labs</Link>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      {/* AI TASTING */}
      <section className="v2-band v2-rounded-top">
        <div className="v2-wrap v2-section">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="v2-h2">
              AI tasting.
              <br />
              <span className="v2-accent-text">Which would you send?</span>
            </h2>
            <p className="v2-muted max-w-sm font-medium">Tips go stale every model update. Spotting a wrong answer never does.</p>
          </div>
          <div className="mt-8">
            <MiniTasting item={TASTING_ITEMS[0]} />
          </div>
        </div>
      </section>

      {/* LABS */}
      <section className="v2-wrap v2-section">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <h2 className="v2-h2">Five labs. Try, fail, fix.</h2>
          <Link href="/v2/labs" className="v2-btn v2-btn-sm">All {CHALLENGES.length} challenges →</Link>
        </div>
        <div className="v2-rail mt-8 md:grid md:grid-cols-5 md:overflow-visible">
          {labs.map(([kind, info]) => {
            const count = CHALLENGES.filter((c) => c.lab === kind).length;
            return (
              <Link
                key={kind}
                href={`/v2/labs#${kind}`}
                className="v2-card v2-fill v2-press flex w-[72vw] max-w-[260px] flex-col justify-between md:w-auto md:max-w-none"
                style={{ ["--fill" as string]: info.color, minHeight: 210 }}
              >
                <span className="flex items-start justify-between gap-2">
                  <LabGlyph kind={kind} size={64} />
                  <span className="v2-small opacity-70">{count}</span>
                </span>
                <span>
                  <span className="v2-h3 block">{info.name}</span>
                  <span className="mt-1 block text-[14.5px] opacity-75">{info.blurb}</span>
                </span>
              </Link>
            );
          })}
        </div>
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {["Try it in a live sandbox", "Auto-check, with hidden tests", "Coach hint, never the answer", "Retry and earn up to 3 stars", "Saved to your portfolio"].map((s, i) => (
            <li key={s} className="v2-soft flex items-center gap-3 p-4 font-semibold">
              <span className="v2-key" aria-hidden>{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </section>

      {/* PROOF */}
      <section style={{ background: "var(--surface-2)" }}>
        <div className="v2-wrap v2-section grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <h2 className="v2-h2">Watch your gap close.</h2>
            <p className="v2-muted mt-4 max-w-md text-lg">
              Every challenge you pass fills in your map. Your first try is saved, so you can redo it blind later and see how far you&apos;ve come.
            </p>
            <Link href="/v2/skills" className="v2-btn v2-btn-ink mt-6">See my progress →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="v2-card">
              <div className="v2-kicker">Ghost replay · example</div>
              <div className="mt-3 flex items-end gap-3">
                <div className="v2-soft flex-1 p-3">
                  <div className="v2-small v2-muted">First try</div>
                  <div className="v2-display text-5xl">41</div>
                </div>
                <div className="flex-1 rounded-[var(--r)] p-3" style={{ background: "var(--good-bg)" }}>
                  <div className="v2-small" style={{ color: "var(--good)" }}>Now</div>
                  <div className="v2-display text-5xl">88</div>
                </div>
              </div>
            </div>
            <div className="v2-card">
              <div className="v2-kicker">You can now · example</div>
              <ul className="mt-3 space-y-2 text-[15px]">
                {["Spot a made-up fact", "Get answers in the shape I need", "Add a person check to an automation"].map((t) => (
                  <li key={t} className="flex gap-2"><span style={{ color: "var(--good)" }} aria-hidden>✓</span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="v2-card sm:col-span-2 flex items-center gap-4">
              <Buddy mood="cheer" size={64} />
              <div>
                <div className="v2-h3">Proof, not just a certificate</div>
                <p className="v2-muted mt-1">What you can do, with real work behind it, on one page. Add it to LinkedIn.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY + TEAMS */}
      <section className="v2-wrap v2-section">
        <h2 className="v2-h2">Steal a workflow. Share yours.</h2>
        {gallery.length > 0 ? (
          <div className="v2-rail mt-8 md:grid md:grid-cols-3 md:overflow-visible">
            {gallery.map((g) => (
              <Link key={g.slug} href={`/v2/gallery/${g.slug}`} className="v2-card v2-press w-[78vw] max-w-[340px] md:w-auto md:max-w-none">
                <div className="v2-kicker v2-muted">{g.forks} forks · score {g.score}</div>
                <div className="v2-h3 mt-2">{g.title}</div>
                <p className="v2-muted mt-2 line-clamp-2 text-[15px] font-medium">{g.summary}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="v2-muted mt-4 max-w-lg text-lg font-medium">
            The gallery fills up as people pass a lab and publish what they built. Be the first.
          </p>
        )}
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Link href="/v2/teams" className="v2-card v2-card-lg v2-fill v2-press" style={{ ["--fill" as string]: "var(--c-blue)" }}>
            <div className="v2-kicker">For managers</div>
            <div className="v2-h3 mt-2">Team AI audit</div>
            <p className="mt-2 font-medium">Everyone names what eats their week. You get a heat map of where AI helps and who needs which lab.</p>
          </Link>
          <Link href="/v2/hire" className="v2-card v2-card-lg v2-fill v2-press" style={{ ["--fill" as string]: "var(--c-pink)" }}>
            <div className="v2-kicker">For hiring</div>
            <div className="v2-h3 mt-2">Hire with a challenge</div>
            <p className="mt-2 font-medium">Send candidates a free 5-minute AI task. See their actual work, not just a CV line.</p>
          </Link>
        </div>
      </section>

      {/* THE COURSE (V1) */}
      <section className="v2-band">
        <div className="v2-wrap v2-section">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <h2 className="v2-h2">
              Want the full course?
              <br />
              <span className="v2-accent-text">5 levels, 50 lessons.</span>
            </h2>
            <Link href="/placement" className="v2-btn v2-btn-primary">Find your level →</Link>
          </div>
          <div className="v2-rail mt-8 md:grid md:grid-cols-5 md:items-end md:overflow-visible">
            {TRACK_DEFS.map((t, i) => (
              <Link
                key={t.slug}
                href={`/track/${t.slug}`}
                className="v2-card v2-fill v2-press flex w-[64vw] max-w-[240px] flex-col justify-between md:w-auto md:max-w-none"
                style={{ ["--fill" as string]: LEVEL_COLORS[i], minHeight: 180 + i * 40 }}
              >
                <span className="v2-small">{t.modules.length} lessons</span>
                <span>
                  <span className="v2-display block text-5xl">0{i + 1}</span>
                  <span className="v2-h3 mt-1 block">{t.title}</span>
                </span>
              </Link>
            ))}
          </div>
          <p className="v2-muted mt-6 font-medium">Finish a level, pass every check, and earn a certificate anyone can verify.</p>
        </div>
      </section>
    </main>
  );
}

/** Example gap map in an app window: what you get after the scan. */
function HeroPreview() {
  return (
    <AppWindow app="assistant" title="Your AI gap · example" status={<span className="sim-pill">Example</span>}>
      <div className="p-5 md:p-6">
        <GapMap
          compact
          skills={[
            { skill: "judgment", level: 3, first: 2, need: 4 },
            { skill: "prompting", level: 4, first: 2, need: 4 },
            { skill: "everyday", level: 4, first: 3, need: 4 },
            { skill: "automation", level: 1, first: 1, need: 3 },
            { skill: "agents", level: 0, first: 0, need: 2 },
            { skill: "building", level: 1, first: 0, need: 2 },
          ]}
        />
        <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] p-3" style={{ background: "var(--surface-2)" }}>
          <span className="text-[14px]">Next: add a person check to an automation</span>
          <span className="sim-pill sim-pill-busy">Close it</span>
        </div>
      </div>
    </AppWindow>
  );
}
