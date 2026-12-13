"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { LENSES, formatMinutes } from "@/lib/v2/moves";
import { LAB_INFO } from "@/lib/v2/challenges";
import type { LensId } from "@/lib/v2/types";
import { Buddy } from "./Buddy";

interface Match {
  moveName: string;
  minutes: number;
  challenge: { slug: string; title: string; brief: string; lab: keyof typeof LAB_INFO; minutes: number };
  alternatives: { slug: string; title: string; lab: keyof typeof LAB_INFO }[];
}

export function StartBox() {
  const [lens, setLens] = useState<LensId>("work");
  const [task, setTask] = useState("");
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<Match | null>(null);
  const [error, setError] = useState<string | null>(null);
  const L = LENSES.find((l) => l.id === lens)!;
  const cardRef = useRef<HTMLDivElement>(null);

  async function go(t: string) {
    if (t.trim().length < 2) return;
    setTask(t);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lens, task: t }),
      });
      if (!res.ok) throw new Error();
      setMatch((await res.json()) as Match);
      if (window.innerWidth < 1024) {
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        requestAnimationFrame(() => cardRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" }));
      }
    } catch {
      setError("Couldn't match that. Try a few more words.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <div role="group" aria-label="Where do you want time back?" className="flex flex-wrap gap-2">
          {LENSES.map((l) => (
            <button
              key={l.id}
              type="button"
              className="v2-chip"
              aria-pressed={lens === l.id}
              style={{ ["--fill" as string]: l.color }}
              onClick={() => { setLens(l.id); setMatch(null); }}
            >
              {l.name}
            </button>
          ))}
        </div>
        <form
          className="mt-5 flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => { e.preventDefault(); go(task); }}
        >
          <label htmlFor="task" className="sr-only">What&apos;s eating your week?</label>
          <input
            id="task"
            className="v2-input"
            placeholder="Type it: e.g. answering the same emails"
            value={task}
            maxLength={200}
            onChange={(e) => setTask(e.target.value)}
          />
          <button type="submit" className="v2-btn v2-btn-primary" disabled={busy || task.trim().length < 2}>
            {busy ? "Matching…" : "Show me"}
          </button>
        </form>
        <div className="mt-4 grid gap-2.5">
          {L.tasks.map((t) => (
            <button key={t.label} type="button" className="v2-option justify-between" onClick={() => go(t.label)} aria-pressed={task === t.label}>
              <span>{t.label}</span>
              <span aria-hidden>→</span>
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 font-semibold" style={{ color: "var(--bad)" }}>{error}</p>}
      </div>

      <div
        ref={cardRef}
        className="v2-card v2-card-lg v2-fill relative mt-8 flex min-h-[360px] flex-col lg:mt-0"
        style={match ? { ["--fill" as string]: L.color } : { background: "var(--surface-2)", color: "var(--ink)" }}
        aria-live="polite"
      >
        <div className="absolute -top-10 right-6">
          <Buddy mood={busy ? "think" : match ? "happy" : "idle"} color={match ? "var(--surface)" : "var(--c-yellow)"} size={80} />
        </div>
        {!match ? (
          <div className="my-auto">
            <p className="v2-h3">Pick a task or type your own. We&apos;ll turn it into a 5-minute challenge and show what you could get back.</p>
          </div>
        ) : (
          <div className="v2-pop-in flex flex-1 flex-col" key={match.challenge.slug + task}>
            <div className="v2-kicker">You could get back about</div>
            <div className="v2-display mt-1 text-7xl md:text-8xl">
              {formatMinutes(match.minutes)}
              <span className="text-3xl"> /week</span>
            </div>
            <div className="v2-small mt-1 opacity-75">A starting estimate. You&apos;ll set your own once it works.</div>
            <div className="v2-card v2-card-sm mt-5" style={{ color: "var(--ink)" }}>
              <div className="v2-kicker v2-muted">
                {LAB_INFO[match.challenge.lab].name} · {match.moveName} · {match.challenge.minutes} min
              </div>
              <div className="v2-h3 mt-1">{match.challenge.title}</div>
              <p className="v2-muted mt-1 text-[15px] font-semibold">{match.challenge.brief}</p>
            </div>
            <Link href={`/v2/labs/${match.challenge.slug}`} className="v2-btn v2-btn-ink v2-btn-block mt-5">
              Start the challenge →
            </Link>
            {match.alternatives.length > 0 && (
              <p className="v2-small mt-3">
                Or try:{" "}
                {match.alternatives.map((a, i) => (
                  <span key={a.slug}>
                    {i > 0 && " · "}
                    <Link href={`/v2/labs/${a.slug}`} className="underline">{a.title}</Link>
                  </span>
                ))}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
