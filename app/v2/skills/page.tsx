import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/lib/server/session";
import { loadGap, loadProgress } from "@/lib/server/v2/progress";
import { findChallenge, LAB_INFO } from "@/lib/v2/challenges";
import { CONCEPT_BY_ID } from "@/lib/v2/concepts";
import { PATCH_NOTES } from "@/lib/v2/patchNotes";
import { GapLegend, GapMap } from "@/components/v2/GapMap";
import { Stars } from "@/components/v2/Buddy";
import { ProfileForm } from "@/components/v2/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My progress", robots: { index: false } };

export default async function SkillsPage() {
  const session = await getCurrentSession();
  if (!session) return null;
  const [p, gap] = await Promise.all([loadProgress(session.id), loadGap(session.id)]);
  const note = PATCH_NOTES[0];
  const { state } = gap;
  const can = state.can.map((id) => CONCEPT_BY_ID[id]);
  const grew = state.skills.some((s) => s.first !== null && s.level > s.first);

  return (
    <main className="v2-wrap pb-16">
      <section className="flex flex-col gap-4 py-8 md:flex-row md:items-end md:justify-between md:py-12">
        <h1 className="v2-h1">Your progress</h1>
        {p.streak.count > 1 && <span className="v2-sticker">Active {p.streak.count} days in a row</span>}
      </section>

      {!state.scanned ? (
        <Link href="/v2/scan" className="v2-card v2-card-lg v2-press mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="v2-h3">Find your AI gap</div>
            <p className="v2-muted mt-1">A few real situations. Then this page shows your map and what to do next.</p>
          </div>
          <span className="v2-btn v2-btn-primary">Find my gap →</span>
        </Link>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section className="v2-card v2-card-lg">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="v2-h3">Your gap map</h2>
              <Link href="/v2/gap" className="v2-small underline">Details</Link>
            </div>
            <div className="mt-5"><GapMap skills={state.skills} /></div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <GapLegend />
              {grew && (
                <span className="v2-small v2-muted flex items-center gap-2">
                  <i className="inline-block h-2 w-5 rounded-full" style={{ background: "color-mix(in srgb, var(--accent-ink) 55%, var(--good))" }} />
                  New since your first scan
                </span>
              )}
            </div>
          </section>
          <div className="grid content-start gap-6">
            {gap.next && (
              <Link href="/v2/next" className="v2-card v2-card-lg v2-press">
                <div className="v2-kicker">Up next</div>
                <div className="v2-h3 mt-2">{gap.next.title}</div>
                <p className="v2-muted mt-1 text-[15px]">{gap.next.brief}</p>
                <span className="v2-btn v2-btn-primary mt-5">Keep going →</span>
              </Link>
            )}
            <section className="v2-card">
              <div className="v2-kicker">You can</div>
              {can.length ? (
                <ul className="mt-3 grid gap-2">
                  {can.slice(0, 8).map((c) => (
                    <li key={c.id} className="flex gap-2 text-[15px]"><span style={{ color: "var(--good)" }} aria-hidden>✓</span>{c.can}</li>
                  ))}
                </ul>
              ) : (
                <p className="v2-muted mt-2 text-[15px]">Pass your first challenge and it shows up here.</p>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Ghost replay */}
      <section className="mt-10">
        <h2 className="v2-h2">Ghost replay</h2>
        <p className="v2-muted mt-2">Your first try against your best. Replay blind to prove it stuck.</p>
        {p.progress.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.progress.map((g) => {
              const c = findChallenge(g.challenge);
              if (!c) return null;
              return (
                <div key={g.challenge} className="v2-card flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="v2-tag" style={{ ["--fill" as string]: LAB_INFO[c.lab].color }}>{LAB_INFO[c.lab].name}</span>
                    <Stars n={g.best.stars} size={18} />
                  </div>
                  <div className="v2-h3">{c.title}</div>
                  <div className="flex items-end gap-3">
                    <div className="v2-soft flex-1 p-3"><div className="v2-small v2-muted">First</div><div className="v2-display text-4xl">{g.first.score}</div></div>
                    <div className="flex-1 rounded-[var(--r)] p-3" style={{ background: "var(--good-bg)" }}><div className="v2-small" style={{ color: "var(--good)" }}>Best</div><div className="v2-display text-4xl">{g.best.score}</div></div>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/v2/labs/${c.slug}?replay=1`} className="v2-btn v2-btn-sm">Replay blind</Link>
                    <Link href={`/v2/labs/${c.slug}`} className="v2-btn v2-btn-sm">Open</Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="v2-soft mt-6 p-5">Your attempts will line up here.</p>
        )}
      </section>

      {/* Coming back */}
      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <Link href="/v2/review" className="v2-card v2-press">
          <div className="v2-kicker">Quick refresher</div>
          <div className="v2-h3 mt-2">{p.reviews.due ? "Ready for you" : "Nothing due right now"}</div>
          <p className="v2-muted mt-1 text-[15px]">Things you learned come back so they stick.</p>
        </Link>
        <Link href={`/v2/labs/${note.challenge}`} className="v2-card v2-press">
          <div className="v2-kicker">What changed in AI · week of {note.week}</div>
          <div className="v2-h3 mt-2">{note.title}</div>
          <p className="v2-muted mt-1 text-[15px]">{note.note}</p>
        </Link>
      </section>

      {/* Portfolio */}
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="v2-card v2-card-lg">
          <h2 className="v2-h3">Your portfolio</h2>
          <p className="v2-muted mb-4 mt-1">One page with what you can do, your best work and certificates.</p>
          <ProfileForm initialName={p.profile?.displayName ?? ""} initialPublic={p.profile?.isPublic ?? true} handle={p.profile?.handle ?? null} />
        </div>
        <div className="v2-card v2-card-lg">
          <h2 className="v2-h3">Certificates</h2>
          {p.certs.length ? (
            <ul className="mt-4 space-y-2">
              {p.certs.map((c) => (
                <li key={c.verifyToken}><Link href={`/verify/${c.verifyToken}`} className="v2-soft flex justify-between p-3 font-medium"><span>{c.trackTitle}</span><span>Verify →</span></Link></li>
              ))}
            </ul>
          ) : (
            <p className="v2-muted mt-3">Finish a level of the course to earn one. <Link className="underline" href="/placement">Find your level →</Link></p>
          )}
        </div>
      </section>
    </main>
  );
}
