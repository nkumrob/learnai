"use client";

import { useState } from "react";
import type { TastingLabConfig } from "@/lib/v2/types";
import type { LabProps } from "./types";
import { Buddy } from "../Buddy";

export function TastingLab({ challenge, blind, onSubmit, busy }: LabProps) {
  const items = (challenge.config as TastingLabConfig).items;
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const item = items[i];
  const picked = answers[i];
  const revealed = picked !== undefined;
  const right = answers.filter((a, k) => a === items[k].answer).length;

  function pick(n: number) {
    if (revealed) return;
    const next = [...answers];
    next[i] = n;
    setAnswers(next);
  }

  async function next() {
    if (i < items.length - 1) setI(i + 1);
    else {
      setDone(true);
      await onSubmit({ answers });
    }
  }

  const state = (n: number) => {
    if (!revealed) return undefined;
    if (n === item.answer) return "right";
    if (n === picked) return "wrong";
    return undefined;
  };

  return (
    <section className="v2-card v2-card-lg">
      <div className="flex items-center justify-between gap-3">
        <div className="v2-kicker">Round {Math.min(i + 1, items.length)} of {items.length}</div>
        <div className="flex gap-1.5" aria-hidden>
          {items.map((it, k) => (
            <span
              key={it.id}
              className="h-3 w-7 rounded-full"
              style={{
                border: "2px solid var(--line)",
                background: answers[k] === undefined ? "var(--surface-2)" : answers[k] === it.answer ? "var(--c-green)" : "#ffb3a3",
              }}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-start gap-4">
        <div className="hidden sm:block">
          <Buddy mood={!revealed ? "think" : picked === item.answer ? "happy" : "oops"} size={64} color="var(--c-purple)" />
        </div>
        <div className="flex-1">
          <p className="text-[17px] font-semibold">{item.context}</p>
          <h2 className="v2-h3 mt-2">{item.mode === "pick" ? "Which would you send?" : "Tap the sentence you can't trust."}</h2>
        </div>
      </div>

      <div className={item.mode === "pick" ? "mt-5 grid gap-3 md:grid-cols-2" : "mt-5 grid gap-2.5"}>
        {item.options.map((opt, n) => (
          <button
            key={n}
            type="button"
            className="v2-option"
            data-state={state(n)}
            aria-pressed={picked === n}
            onClick={() => pick(n)}
            disabled={done}
            style={item.mode === "pick" ? { alignItems: "flex-start", minHeight: 110, fontSize: 17, lineHeight: 1.45 } : undefined}
          >
            <span className="v2-key">{"ABCD"[n]}</span>
            <span>{opt}</span>
          </button>
        ))}
      </div>

      {revealed && (
        <div className="v2-pop-in mt-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="text-[17px] font-semibold">
            <span style={{ color: picked === item.answer ? "var(--good)" : "var(--bad)" }}>
              {picked === item.answer ? "Nice eye. " : "Not quite. "}
            </span>
            {!blind && item.why}
          </p>
          <button type="button" className="v2-btn v2-btn-primary shrink-0" onClick={next} disabled={busy || done}>
            {i < items.length - 1 ? "Next round →" : busy ? "Scoring…" : `Finish: ${right}/${items.length}`}
          </button>
        </div>
      )}
    </section>
  );
}
