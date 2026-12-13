"use client";

import { useState } from "react";
import type { TastingLabConfig } from "@/lib/v2/types";
import type { LabProps } from "./types";
import { TastingScene } from "../sim/tasting/TastingScene";
import { surfaceFor } from "../sim/tasting/surfaces";

// AI tasting: each answer appears in the app where you'd meet it (an email
// draft, an assistant reply, an inbox, a doc). You decide what to send, use,
// report or flag. Calm feedback, then the next one.
export function TastingLab({ challenge, blind, onSubmit, busy }: LabProps) {
  const items = (challenge.config as TastingLabConfig).items;
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const item = items[i];
  const picked = answers[i];
  const revealed = picked !== undefined;
  const surface = surfaceFor(item.id, item.mode);
  const last = i === items.length - 1;

  function pick(n: number) {
    if (revealed || done) return;
    const next = [...answers];
    next[i] = n;
    setAnswers(next);
  }

  async function next() {
    if (!last) setI(i + 1);
    else {
      setDone(true);
      await onSubmit({ answers });
    }
  }

  const right = picked === item.answer;

  return (
    <section aria-label="AI tasting">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[16px] font-medium">{item.context}</p>
        <div className="flex gap-1.5" aria-hidden>
          {items.map((it, k) => (
            <span
              key={it.id}
              className="h-1.5 w-6 rounded-full transition-colors"
              style={{
                background:
                  answers[k] === undefined
                    ? k === i
                      ? "var(--ink)"
                      : "var(--line-strong)"
                    : answers[k] === it.answer
                      ? "var(--good)"
                      : "var(--bad)",
              }}
            />
          ))}
        </div>
      </div>

      <div key={item.id} className="v2-pop-in">
        <TastingScene item={item} surface={surface} picked={picked} onPick={pick} disabled={done} />
      </div>

      <div aria-live="polite">
        {revealed && (
          <div className="v2-pop-in mt-4 flex flex-col gap-4 rounded-[var(--r)] border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
            <p className="text-[15.5px] leading-relaxed">
              <span className="font-semibold" style={{ color: right ? "var(--good)" : "var(--bad)" }}>
                {right ? "Good eye. " : "Not this one. "}
              </span>
              {!blind && item.why}
            </p>
            <button type="button" className="v2-btn v2-btn-primary shrink-0" onClick={next} disabled={busy || done}>
              {!last ? "Next →" : busy || done ? "Scoring…" : "See my result →"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
