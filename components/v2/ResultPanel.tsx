"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Challenge } from "@/lib/v2/types";
import { formatMinutes } from "@/lib/v2/moves";
import type { SubmitResult } from "./labs/types";
import { Buddy, Stars } from "./Buddy";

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
}: {
  challenge: Challenge;
  result: SubmitResult;
  blind?: boolean;
  isCandidate?: boolean;
}) {
  const { outcome, ghost, attemptId } = result;
  const passed = outcome.passed;
  const mood = outcome.stars === 3 ? "cheer" : passed ? "happy" : "oops";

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
        <Buddy mood={mood} color={passed ? "var(--c-green)" : "var(--c-orange)"} size={76} />
        <div className="flex-1">
          <div className="v2-kicker v2-muted">{passed ? "Passed" : "Not yet"}</div>
          <div className="flex items-baseline gap-3">
            <span className="v2-display text-6xl">{outcome.score}</span>
            <span className="v2-small v2-muted">/ 100</span>
            <Stars n={outcome.stars} size={26} />
          </div>
        </div>
        {ghost && !isCandidate && (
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

      {outcome.gate && <p className="v2-soft mt-4 px-4 py-3 text-sm font-medium">{GATE_NOTE[outcome.gate] ?? ""}</p>}

      {!blind && outcome.hint && !passed && (
        <div className="v2-card v2-card-sm v2-fill mt-5" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
          <div className="v2-kicker">Coach</div>
          <p className="mt-1 text-[17px] font-medium">{outcome.hint}</p>
        </div>
      )}

      <details className="mt-5" open={!passed}>
        <summary className="v2-small cursor-pointer">
          {visible.filter((c) => c.pass).length} of {visible.length} checks passed
          {hidden.length > 0 && ` · hidden tests ${hidden.filter((c) => c.pass).length}/${hidden.length}`}
        </summary>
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
              <span>Hidden test {i + 1}</span>
            </li>
          ))}
        </ul>
      </details>

      {passed && !isCandidate && <AfterPass challenge={challenge} attemptId={attemptId} />}
      {isCandidate && passed && (
        <p className="v2-soft mt-5 px-4 py-3 font-medium">Submitted. The person who sent this link can now see your work.</p>
      )}
    </section>
  );
}

function AfterPass({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  const [minutes, setMinutes] = useState(challenge.minutesBack);
  const [saved, setSaved] = useState(false);
  const [title, setTitle] = useState(challenge.title);
  const [published, setPublished] = useState<string | null>(null);
  const [pubError, setPubError] = useState<string | null>(null);

  async function saveHours() {
    await fetch("/api/v2/hours", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ challenge: challenge.slug, minutes, label: challenge.title }),
    });
    setSaved(true);
  }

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
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <div className="v2-card v2-card-sm v2-fill" style={{ ["--fill" as string]: "var(--c-green)" }}>
        <div className="v2-kicker">Will you use this every week?</div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="v2-display whitespace-nowrap text-4xl">{formatMinutes(minutes)}</span>
          <span className="v2-small">back per week (your estimate)</span>
        </div>
        <label className="sr-only" htmlFor="mins">Minutes saved per week</label>
        <input
          id="mins"
          type="range"
          min={0}
          max={300}
          step={15}
          value={minutes}
          onChange={(e) => { setMinutes(Number(e.target.value)); setSaved(false); }}
          className="mt-3 w-full accent-[var(--ink)]"
        />
        <button type="button" className="v2-btn v2-btn-ink v2-btn-sm mt-3" onClick={saveHours} disabled={saved}>
          {saved ? "Added to your hours" : "Add to my hours"}
        </button>
      </div>
      <div className="v2-card v2-card-sm">
        <div className="v2-kicker">Share it so others can copy it</div>
        {published ? (
          <p className="mt-2 font-medium">
            Live in the gallery. <Link className="underline" href={`/v2/gallery/${published}`}>See your page →</Link>
          </p>
        ) : (
          <>
            <label className="sr-only" htmlFor="pubtitle">Title</label>
            <input id="pubtitle" className="v2-input mt-2" value={title} maxLength={90} onChange={(e) => setTitle(e.target.value)} />
            <button type="button" className="v2-btn v2-btn-primary v2-btn-sm mt-3" onClick={publish}>Publish to gallery</button>
            {pubError && <p role="alert" className="mt-2 text-sm font-medium" style={{ color: "var(--bad)" }}>{pubError}</p>}
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-3 md:col-span-2">
        <Link href="/v2/labs" className="v2-btn v2-btn-sm">Next challenge →</Link>
        <Link href="/v2/skills" className="v2-btn v2-btn-sm">See my progress</Link>
      </div>
    </div>
  );
}
