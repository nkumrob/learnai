import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProfileByHandle } from "@/lib/server/v2/db";
import { loadProgress } from "@/lib/server/v2/progress";
import { findChallenge, LAB_INFO } from "@/lib/v2/challenges";
import { formatMinutes, LENS_BY_ID } from "@/lib/v2/moves";
import { SkillRadar } from "@/components/v2/SkillRadar";
import { Buddy, Stars } from "@/components/v2/Buddy";
import { absoluteUrl, SITE_NAME } from "@/lib/core/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  const p = await getProfileByHandle(handle).catch(() => null);
  if (!p || !p.isPublic) return { title: "Portfolio", robots: { index: false } };
  return {
    title: `${p.displayName}'s AI portfolio`,
    description: `Hands-on AI work by ${p.displayName}, checked by ${SITE_NAME}: skill map, hours back and best challenges.`,
    alternates: { canonical: absoluteUrl(`/v2/p/${p.handle}`) },
  };
}

function linkedInAdd(name: string, issued: string, url: string, id: string) {
  const d = new Date(issued);
  const q = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name,
    organizationName: SITE_NAME,
    issueYear: String(d.getUTCFullYear()),
    issueMonth: String(d.getUTCMonth() + 1),
    certUrl: url,
    certId: id,
  });
  return `https://www.linkedin.com/profile/add?${q.toString()}`;
}

export default async function PortfolioPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const profile = await getProfileByHandle(handle);
  if (!profile || !profile.isPublic) notFound();
  const p = await loadProgress(profile.sessionId);
  const passed = p.best.filter((b) => b.passed).sort((a, b) => b.score - a.score);
  const shareUrl = absoluteUrl(`/v2/p/${profile.handle}`);

  return (
    <main className="v2-wrap pb-16">
      <section className="grid gap-6 py-8 md:grid-cols-[1.3fr_1fr] md:items-center md:py-12">
        <div>
          <div className="v2-kicker v2-muted">AI portfolio · checked by LearnAI</div>
          <h1 className="v2-h1 mt-3">{profile.displayName}</h1>
          {profile.lens && <span className="v2-tag mt-4" style={{ ["--fill" as string]: LENS_BY_ID[profile.lens].color }}>{LENS_BY_ID[profile.lens].name}</span>}
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="v2-btn v2-btn-primary" target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}>Share on LinkedIn</a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="v2-card v2-fill" style={{ ["--fill" as string]: "var(--c-green)" }}>
            <div className="v2-display text-5xl">{formatMinutes(p.totalMinutes)}</div>
            <div className="v2-small">back each week (self-reported)</div>
          </div>
          <div className="v2-card v2-fill" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
            <div className="v2-display text-5xl">{passed.length}</div>
            <div className="v2-small">challenges passed</div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="v2-card v2-card-lg">
          <h2 className="v2-h3">Skill map</h2>
          <div className="mt-4 grid place-items-center"><SkillRadar skills={p.skills} /></div>
        </section>
        <section className="v2-card v2-card-lg">
          <h2 className="v2-h3">Best work</h2>
          {passed.length ? (
            <ul className="mt-4 grid gap-3">
              {passed.map((b) => {
                const c = findChallenge(b.challenge);
                if (!c) return null;
                return (
                  <li key={b.challenge} className="v2-soft flex items-center justify-between gap-3 p-3">
                    <div>
                      <div className="font-semibold">{c.title}</div>
                      <div className="v2-small v2-muted">{LAB_INFO[c.lab].name} · first {b.firstScore} → best {b.score}</div>
                    </div>
                    <Stars n={b.stars} size={18} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 flex items-center gap-4"><Buddy mood="think" size={56} /><p className="v2-muted font-medium">Work will show up here as challenges are passed.</p></div>
          )}
        </section>
      </div>

      {p.published.length > 0 && (
        <section className="mt-10">
          <h2 className="v2-h2">Published</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.published.map((w) => (
              <Link key={w.slug} href={`/v2/gallery/${w.slug}`} className="v2-card v2-press">
                <div className="v2-kicker v2-muted">{w.forks} forks</div>
                <div className="v2-h3 mt-1">{w.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {p.certs.length > 0 && (
        <section className="mt-10">
          <h2 className="v2-h2">Certificates</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {p.certs.map((c) => {
              const url = absoluteUrl(`/verify/${c.verifyToken}`);
              return (
                <div key={c.verifyToken} className="v2-card flex flex-col gap-3">
                  <div className="v2-h3">{c.trackTitle}</div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/verify/${c.verifyToken}`} className="v2-btn v2-btn-sm">Verify</Link>
                    <a className="v2-btn v2-btn-sm v2-btn-primary" target="_blank" rel="noopener noreferrer" href={linkedInAdd(`${c.trackTitle} (${SITE_NAME})`, c.issuedAt, url, c.verifyToken)}>Add to LinkedIn</a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
