"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Challenge } from "@/lib/v2/types";
import { CONCEPT_BY_ID } from "@/lib/v2/concepts";
import type { SubmitResult } from "./labs/types";
import { Buddy, Stars } from "./Buddy";
import { ConceptCard } from "./ConceptCard";
import { OpenInTool } from "./OpenInTool";

const GATE_NOTE: Record<string, string> = {
  "no-key": "Practice mode: no live AI model is connected, so we graded how your prompt is built. Live runs show real outputs.",
  "daily-limit": "You've hit today's free live runs, so we graded your prompt's structure. Live runs reset tomorrow.",
  "monthly-cap": "Live runs are paused for this month, so we graded your prompt's structure.",
};

export function ResultPanel({
  challenge,
  result,
  blind,
  isCandidate,
  submission,
}: {
  challenge: Challenge;
  result: SubmitResult;
  blind?: boolean;
  isCandidate?: boolean;
  /** What the learner submitted (used to take a prompt into their own tool). */
  submission?: unknown;
}) {
  const { outcome, ghost, attemptId } = result;
  const passed = outcome.passed;
  const mood = outcome.stars === 3 ? "cheer" : passed ? "happy" : "oops";
  const concepts = (challenge.concepts ?? []).map((id) => CONCEPT_BY_ID[id]).filter(Boolean);
  const prompt = challenge.lab === "prompt" ? String((submission as { prompt?: string } | undefined)?.prompt ?? "") : "";

  useEffect(() => {
    // A small burst only for a perfect run; everything else stays quiet.
    if (outcome.stars !== 3 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    import("canvas-confetti").then(({ default: confetti }) =>
      confetti({ particleCount: 36, spread: 55, startVelocity: 28, scalar: 0.8, origin: { y: 0.7 }, colors: ["#1f6b4f", "#d99a1e", "#4f46e5", "#9aa3b2"] }),
    );
  }, [passed, outcome.stars, attemptId]);

  const visible = outcome.checks.filter((c) => !c.hidden);
  const hidden = outcome.checks.filter((c) => c.hidden);

  return (
    <section aria-live="polite" className="v2-card v2-card-lg v2-pop-in" key={attemptId}>
      <div className="flex flex-wrap items-center gap-5">
        <Buddy mood={mood} size={76} />
        <div className="flex-1">
          <div className="v2-kicker">{passed ? "Passed" : "Not yet"}</div>
          <div className="flex items-baseline gap-3">
            <span className="v2-display text-6xl">{outcome.score}</span>
            <Stars n={outcome.stars} size={22} />
          </div>
        </div>
        {ghost && !isCandidate && ghost.attempts > 1 && (
          <div className="v2-soft flex items-center gap-3 px-4 py-3">
            <div className="text-center">
              <div className="v2-small v2-muted">First try</div>
              <div className="v2-display text-3xl">{ghost.firstScore}</div>
            </div>
            <span aria-hidden className="v2-display text-2xl">→</span>
            <div className="text-center">
              <div className="v2-small v2-muted">Now</div>
              <div className="v2-display text-3xl" style={{ color: outcome.score > ghost.firstScore ? "var(--good)" : undefined }}>
                {outcome.score}
              </div>
            </div>
          </div>
        )}
      </div>

      {outcome.gate && <p className="v2-soft mt-4 px-4 py-3 text-sm">{GATE_NOTE[outcome.gate] ?? ""}</p>}

      {!passed && !blind && (
        <div className="mt-5 grid gap-4">
          {outcome.hint && challenge.lab !== "prompt" && (
            <div className="v2-card v2-card-sm">
              <div className="v2-kicker">Coach</div>
              <p className="mt-1 text-[17px]">{outcome.hint}</p>
            </div>
          )}
          {concepts[0] && <ConceptCard concept={concepts[0]} />}
          <p className="v2-small v2-muted">Change one thing and run it again.</p>
        </div>
      )}

      <details className="mt-5" open={!passed}>
        <summary className="v2-small cursor-pointer">What the checks found</summary>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {visible.map((c, i) => (
            <li key={i} className="v2-check" data-pass={c.pass}>
              <span className="v2-dot" aria-hidden>{c.pass ? "✓" : "✕"}</span>
              <span>
                {c.label}
                {c.caseId && c.caseId !== "prompt" && <span className="v2-muted"> · {c.caseId}</span>}
                {!c.pass && c.detail && <span className="v2-muted block text-sm">{c.detail}</span>}
              </span>
            </li>
          ))}
          {hidden.map((c, i) => (
            <li key={`h${i}`} className="v2-check" data-pass={c.pass}>
              <span className="v2-dot" aria-hidden>{c.pass ? "✓" : "✕"}</span>
              <span>Hidden test</span>
            </li>
          ))}
        </ul>
      </details>

      {passed && !isCandidate && <AfterPass challenge={challenge} attemptId={attemptId} concepts={concepts.map((c) => c.name)} prompt={prompt} />}
      {isCandidate && passed && (
        <p className="v2-soft mt-5 px-4 py-3">Submitted. The person who sent this link can now see your work.</p>
      )}
    </section>
  );
}

function AfterPass({ challenge, attemptId, concepts, prompt }: { challenge: Challenge; attemptId: string; concepts: string[]; prompt: string }) {
  const [title, setTitle] = useState(challenge.title);
  const [published, setPublished] = useState<string | null>(null);
  const [pubError, setPubError] = useState<string | null>(null);

  async function publish() {
    setPubError(null);
    const res = await fetch("/api/v2/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ attemptId, title }),
    });
    if (res.ok) setPublished(((await res.json()) as { slug: string }).slug);
    else setPubError("Couldn't publish that. Try again.");
  }

  return (
    <div className="mt-6 grid gap-5">
      {concepts.length > 0 && (
        <div>
          <div className="v2-small v2-muted">You just used</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {concepts.map((n) => (
              <span key={n} className="v2-tag" style={{ ["--fill" as string]: "var(--good-bg)" }}>✓ {n}</span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/v2/next" className="v2-btn v2-btn-primary">Keep going →</Link>
        <Link href="/v2/skills" className="v2-btn v2-btn-sm">See my progress</Link>
      </div>

      {prompt.trim() && (
        <div className="v2-soft p-4">
          <div className="font-semibold">Now use it for real</div>
          <p className="v2-muted mt-1 text-[15px]">Take your prompt into the tool you use and try it on your own work.</p>
          <div className="mt-3"><OpenInTool prompt={prompt} /></div>
        </div>
      )}

      <details>
        <summary className="v2-small cursor-pointer">Share it so others can copy it</summary>
        {published ? (
          <p className="mt-3">
            Live in the gallery. <Link className="underline" href={`/v2/gallery/${published}`}>See your page →</Link>
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="pubtitle">Title</label>
            <input id="pubtitle" className="v2-input" value={title} maxLength={90} onChange={(e) => setTitle(e.target.value)} />
            <button type="button" className="v2-btn" onClick={publish}>Publish</button>
          </div>
        )}
        {pubError && <p role="alert" className="mt-2 text-sm" style={{ color: "var(--bad)" }}>{pubError}</p>}
      </details>
    </div>
  );
}
