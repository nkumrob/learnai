import type { Metadata } from "next";
import Link from "next/link";
import { getLink, listLinkResults } from "@/lib/server/v2/db";
import { findChallenge } from "@/lib/v2/challenges";
import { Buddy, Stars } from "@/components/v2/Buddy";
import { SubmissionView } from "@/components/v2/SubmissionView";
import { CopyButton } from "@/components/v2/CopyButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Challenge results",
  robots: { index: false, follow: false },
};

interface CheckLite { label: string; pass: boolean; hidden?: boolean; caseId?: string }

export default async function ResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { token } = await params;
  const { key } = await searchParams;
  const link = await getLink(token);

  if (!link || !key || key !== link.adminKey) {
    return (
      <main className="v2-wrap py-16">
        <div className="v2-card v2-card-lg flex flex-col items-start gap-4">
          <Buddy mood="oops" />
          <h1 className="v2-h2">We can&apos;t show these results.</h1>
          <p className="v2-muted font-semibold">Results need the private link you got when you made the challenge.</p>
          <Link href="/v2/hire" className="v2-btn v2-btn-primary">Make a new challenge →</Link>
        </div>
      </main>
    );
  }

  const challenge = findChallenge(link.challenge);
  const results = await listLinkResults(token);
  // Keep each candidate's best attempt (results are sorted by score desc).
  const seen = new Set<string>();
  const best = results.filter((r) => {
    const k = r.candidate.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const avg = best.length ? Math.round(best.reduce((s, r) => s + r.score, 0) / best.length) : 0;

  return (
    <main>
      <section className="v2-wrap pt-6 pb-8 md:pt-10">
        <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-yellow)" }}>Private results</span>
        <h1 className="v2-h2 mt-4">{link.label}</h1>
        <p className="v2-muted mt-2 text-lg font-semibold">{challenge?.title ?? link.challenge}</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
          <div className="v2-card v2-card-sm v2-fill" style={{ ["--fill" as string]: "var(--c-blue)" }}>
            <div className="v2-display text-4xl">{best.length}</div>
            <div className="v2-small">{best.length === 1 ? "candidate" : "candidates"}</div>
          </div>
          <div className="v2-card v2-card-sm v2-fill" style={{ ["--fill" as string]: "var(--c-green)" }}>
            <div className="v2-display text-4xl">{avg}</div>
            <div className="v2-small">average best score</div>
          </div>
        </div>
      </section>

      <section className="v2-wrap pb-16">
        {best.length === 0 ? (
          <div className="v2-card v2-card-lg flex flex-col gap-4">
            <Buddy mood="think" color="var(--c-blue)" />
            <h2 className="v2-h3">No one has finished yet.</h2>
            <p className="v2-muted font-semibold">Share the candidate link. Results show up here as soon as someone submits.</p>
            <div className="flex flex-wrap items-center gap-3">
              <code className="v2-mono break-all text-sm font-semibold">/v2/challenge/{token}</code>
              <CopyButton text={`/v2/challenge/${token}`} label="Copy path" />
            </div>
          </div>
        ) : (
          <ol className="space-y-4">
            {best.map((r, i) => {
              const payload = r.payload as { submission?: unknown; checks?: CheckLite[] } | null;
              const checks = payload?.checks ?? [];
              const passed = checks.filter((c) => c.pass).length;
              return (
                <li key={r.id} className="v2-card">
                  <details>
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-3">
                      <span className="v2-display w-8 text-2xl">{i + 1}</span>
                      <span className="min-w-0 flex-1 text-lg font-extrabold">{r.candidate}</span>
                      <span className="v2-display text-3xl">{r.score}</span>
                      <Stars n={r.stars} />
                      <span className="v2-small v2-muted hidden sm:inline">
                        {checks.length ? `${passed}/${checks.length} checks` : ""}
                      </span>
                      <span className="v2-small v2-muted">
                        {new Date(r.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <span className="v2-btn v2-btn-sm" aria-hidden>See work</span>
                    </summary>
                    <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
                      <SubmissionView submission={payload?.submission ?? null} />
                      <ul className="space-y-2">
                        {checks.map((c, j) => (
                          <li key={j} className="v2-check" data-pass={c.pass}>
                            <span className="v2-dot" aria-hidden>{c.pass ? "✓" : "×"}</span>
                            <span className="min-w-0">
                              {c.label}
                              {c.hidden && <span className="v2-muted"> (hidden test)</span>}
                              <span className="sr-only">{c.pass ? " passed" : " failed"}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
  );
}
