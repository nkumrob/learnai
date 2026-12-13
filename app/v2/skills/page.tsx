import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/lib/server/session";
import { loadProgress } from "@/lib/server/v2/progress";
import { findChallenge, dailyChallenge, LAB_INFO, CHALLENGES } from "@/lib/v2/challenges";
import { formatMinutes, LENS_BY_ID } from "@/lib/v2/moves";
import { PATCH_NOTES } from "@/lib/v2/patchNotes";
import { SkillRadar } from "@/components/v2/SkillRadar";
import { Buddy, Stars } from "@/components/v2/Buddy";
import { ProfileForm } from "@/components/v2/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My progress", robots: { index: false } };

export default async function SkillsPage() {
  const session = await getCurrentSession();
  if (!session) return null;
  const p = await loadProgress(session.id);
  const passed = p.best.filter((b) => b.passed);
  const daily = dailyChallenge();
  const note = PATCH_NOTES[0];
  const winWord = p.custom ? LENS_BY_ID[p.custom.lens].winWord : "hours back";
  const empty = p.attempts.length === 0;

  return (
    <main className="v2-wrap pb-16">
      <section className="flex flex-col gap-6 py-8 md:flex-row md:items-end md:justify-between md:py-12">
        <div>
          <h1 className="v2-h1">Your progress</h1>
          <p className="v2-muted mt-3 text-lg font-semibold">
            {empty ? "Nothing yet. Your first challenge takes 3 minutes." : `${passed.length} of ${CHALLENGES.length} challenges passed.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="v2-card v2-card-sm v2-fill" style={{ ["--fill" as string]: "var(--c-orange)" }}>
            <div className="v2-display text-4xl">{p.streak.count}</div>
            <div className="v2-small">day streak{p.streak.doneToday ? " · done today" : ""}</div>
          </div>
          <div className="v2-card v2-card-sm">
            <div className="v2-display text-4xl">{p.streak.freezesLeft}</div>
            <div className="v2-small v2-muted">streak freezes</div>
          </div>
          {p.streak.milestone && (
            <div className="v2-card v2-card-sm v2-fill v2-pop-in" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
              <div className="v2-display text-4xl">{p.streak.milestone}</div>
              <div className="v2-small">day milestone</div>
            </div>
          )}
        </div>
      </section>

      {empty && (
        <Link href="/v2/labs/spot-the-fake" className="v2-card v2-card-lg v2-fill v2-press mb-8 flex items-center gap-5" style={{ ["--fill" as string]: "var(--c-green)" }}>
          <Buddy mood="happy" size={70} color="var(--surface)" />
          <div>
            <div className="v2-h3">Start with Spot the fake</div>
            <p className="font-semibold">Five rounds, three minutes. Your skill map starts filling in.</p>
          </div>
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* Skill map */}
        <section className="v2-card v2-card-lg">
          <h2 className="v2-h3">Skill map</h2>
          <p className="v2-muted v2-small mt-1">Grows only from passed challenges. 0 to 5.</p>
          <div className="mt-4 grid place-items-center"><SkillRadar skills={p.skills} /></div>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {p.skills.map((s) => (
              <li key={s.id} className="v2-soft flex items-center justify-between px-3 py-2 text-[15px] font-bold">
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: s.color, border: "2px solid var(--line)" }} />{s.name}</span>
                <span>{s.level}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Hours ledger */}
        <section className="v2-card v2-card-lg v2-fill" style={{ ["--fill" as string]: "var(--c-green)" }}>
          <h2 className="v2-h3">Hours back</h2>
          <p className="v2-small mt-1 opacity-80">Your own estimates for things you now do with AI each week.</p>
          <div className="v2-display mt-4 text-7xl">{formatMinutes(p.totalMinutes)}<span className="text-2xl">/week</span></div>
          <div className="v2-small mt-1">{winWord}</div>
          {p.hours.length ? (
            <ul className="mt-5 space-y-2">
              {p.hours.map((h) => (
                <li key={h.challenge} className="v2-card v2-card-sm flex justify-between gap-3 font-bold" style={{ color: "var(--ink)" }}>
                  <span>{h.label}</span><span>{formatMinutes(h.minutes)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 font-semibold">Pass a challenge and tap &ldquo;Add to my hours&rdquo; to start your ledger.</p>
          )}
        </section>
      </div>

      {/* Ghost replay */}
      <section className="mt-10">
        <h2 className="v2-h2">Ghost replay</h2>
        <p className="v2-muted mt-2 font-semibold">Your first try against your best. Replay blind to prove it stuck.</p>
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
                    <div className="v2-soft flex-1 p-3" style={{ background: "color-mix(in srgb, var(--c-green) 45%, var(--surface))" }}><div className="v2-small">Best</div><div className="v2-display text-4xl">{g.best.score}</div></div>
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
          <p className="v2-soft mt-6 p-5 font-semibold">Your attempts will line up here.</p>
        )}
      </section>

      {/* Habit row */}
      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <Link href={`/v2/labs/${daily.slug}`} className="v2-card v2-fill v2-press" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
          <div className="v2-kicker">Today · 1 challenge keeps the streak</div>
          <div className="v2-h3 mt-2">{daily.title}</div>
          <p className="mt-1 font-semibold">{daily.minutes} min →</p>
        </Link>
        <Link href="/v2/review" className="v2-card v2-press">
          <div className="v2-kicker v2-muted">Spaced review</div>
          <div className="v2-display mt-2 text-5xl">{p.reviews.due}</div>
          <p className="v2-muted font-semibold">due now{p.reviews.upcoming ? ` · ${p.reviews.upcoming} coming back later` : ""}</p>
        </Link>
        <Link href={`/v2/labs/${note.challenge}`} className="v2-card v2-press">
          <div className="v2-kicker v2-muted">Patch notes · week of {note.week}</div>
          <div className="v2-h3 mt-2">{note.title}</div>
          <p className="v2-muted mt-1 text-[15px] font-semibold">{note.note}</p>
        </Link>
      </section>

      {/* You can now */}
      {passed.length > 0 && (
        <section className="mt-10 v2-card v2-card-lg">
          <h2 className="v2-h3">You can now…</h2>
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {passed.map((b) => {
              const c = findChallenge(b.challenge);
              return c ? (
                <li key={b.challenge} className="v2-check" data-pass="true"><span className="v2-dot" aria-hidden>✓</span><span>{c.brief}</span></li>
              ) : null;
            })}
          </ul>
        </section>
      )}

      {/* Portfolio */}
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="v2-card v2-card-lg">
          <h2 className="v2-h3">Your portfolio</h2>
          <p className="v2-muted mb-4 mt-1 font-semibold">One page with your skill map, hours back, best work and certificates.</p>
          <ProfileForm initialName={p.profile?.displayName ?? ""} initialPublic={p.profile?.isPublic ?? true} handle={p.profile?.handle ?? null} />
        </div>
        <div className="v2-card v2-card-lg">
          <h2 className="v2-h3">Certificates</h2>
          {p.certs.length ? (
            <ul className="mt-4 space-y-2">
              {p.certs.map((c) => (
                <li key={c.verifyToken}><Link href={`/verify/${c.verifyToken}`} className="v2-soft flex justify-between p-3 font-bold"><span>{c.trackTitle}</span><span>Verify →</span></Link></li>
              ))}
            </ul>
          ) : (
            <p className="v2-muted mt-3 font-semibold">Finish a level of the course to earn one. <Link className="underline" href="/placement">Find your level →</Link></p>
          )}
        </div>
      </section>
    </main>
  );
}
