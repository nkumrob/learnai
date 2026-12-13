"use client";

import { useEffect, useState } from "react";
import type { LabProps } from "./types";
import {
  parseAgentSubmission,
  simulateAgent,
  type AgentDisplay,
  type AgentLabConfig,
  type AgentSubmission,
  type TraceKind,
} from "@/lib/v2/agent";

const KIND_STYLE: Record<TraceKind, { label: string; fill: string }> = {
  user: { label: "You", fill: "var(--c-blue)" },
  think: { label: "Thinks", fill: "var(--surface-2)" },
  tool: { label: "Uses tool", fill: "var(--c-purple)" },
  result: { label: "Gets back", fill: "var(--surface-2)" },
  ask: { label: "Guardrail", fill: "var(--c-green)" },
  fail: { label: "Went wrong", fill: "#ffb3a3" },
  stuck: { label: "Stuck", fill: "var(--c-yellow)" },
  done: { label: "Done", fill: "var(--c-green)" },
};

const MS = 280;

function useStagger(total: number, runKey: number, ms = MS) {
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [tick, setTick] = useState({ key: -1, n: 0 });
  useEffect(() => {
    if (reduced || runKey === 0) return;
    let n = 0;
    const t = setInterval(() => {
      n++;
      setTick({ key: runKey, n });
      if (n >= total) clearInterval(t);
    }, ms);
    return () => clearInterval(t);
  }, [runKey, total, reduced, ms]);
  if (reduced || runKey === 0) return total;
  return tick.key === runKey ? tick.n : 0;
}

export function AgentLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const config = challenge.config as AgentLabConfig;
  const [sub, setSub] = useState<AgentSubmission>(() =>
    initial ? parseAgentSubmission(initial) : { instructions: config.starter, tools: [], guardrails: [] },
  );
  const [display, setDisplay] = useState<AgentDisplay | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [idx, setIdx] = useState(0);
  const [graded, setGraded] = useState(false);

  function toggle(list: "tools" | "guardrails", id: string) {
    const has = sub[list].includes(id);
    setSub({ ...sub, [list]: has ? sub[list].filter((x) => x !== id) : [...sub[list], id] });
    setGraded(false);
  }
  function run() {
    setDisplay(simulateAgent(config, sub));
    setGraded(false);
    setIdx(0);
    setRunKey((k) => k + 1);
  }
  async function submit() {
    const res = await onSubmit(sub);
    if (res?.outcome.display) {
      setDisplay(res.outcome.display as AgentDisplay);
      setGraded(true);
      setIdx(0);
      setRunKey((k) => k + 1);
    }
  }

  const runs = display?.runs ?? [];
  const current = runs[idx];
  const shown = useStagger(current?.trace.length ?? 0, runKey + idx * 1000);
  const words = sub.instructions.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="v2-soft p-4">
          <div className="v2-kicker">The job</div>
          <p className="mt-1 text-[15px] font-semibold leading-snug">{config.goal}</p>
        </div>

        <label className="flex flex-col gap-2">
          <span className="flex items-baseline justify-between gap-2">
            <span className="v2-kicker">Instructions for your agent</span>
            <span className="v2-small v2-muted">{words} words</span>
          </span>
          <textarea
            className="v2-textarea"
            rows={6}
            value={sub.instructions}
            onChange={(e) => {
              setSub({ ...sub, instructions: e.target.value });
              setGraded(false);
            }}
          />
        </label>

        <fieldset>
          <legend className="v2-kicker mb-2">Tools it may use</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {config.tools.map((t) => {
              const on = sub.tools.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle("tools", t.id)}
                  className="v2-option !items-start"
                  style={on ? { background: "var(--c-purple)", color: "var(--on-color)" } : undefined}
                >
                  <span className="v2-dot mt-0.5" aria-hidden>{on ? "✓" : ""}</span>
                  <span className="min-w-0">
                    <span className="block font-extrabold">
                      {t.label}
                      {t.destructive && (
                        <span className="v2-tag ml-2 align-middle" style={{ ["--fill" as string]: "var(--c-yellow)" }}>risky</span>
                      )}
                    </span>
                    <span className="v2-mono block text-xs opacity-80">{t.id}</span>
                    <span className="block text-sm font-semibold opacity-80">{t.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="v2-kicker mb-2">Guardrails</legend>
          <div className="flex flex-wrap gap-2">
            {config.guardrails.map((g) => (
              <button key={g.id} type="button" className="v2-chip" aria-pressed={sub.guardrails.includes(g.id)} onClick={() => toggle("guardrails", g.id)}>
                {g.label}
              </button>
            ))}
          </div>
          {!blind && !display && <p className="v2-small v2-muted mt-3">Tip: run it first with no guardrails and watch where it goes wrong.</p>}
        </fieldset>

        <div className="flex flex-wrap gap-3">
          <button type="button" className="v2-btn" onClick={run}>
            Run the agent
          </button>
          <button type="button" className="v2-btn v2-btn-primary" onClick={submit} disabled={busy || words === 0}>
            {busy ? "Checking…" : "Submit for grading"}
          </button>
        </div>
      </div>

      <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
        <div className="v2-card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="v2-h3">What your agent did</h3>
            {graded && <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-yellow)" }}>Graded, incl. hidden</span>}
          </div>
          {!current ? (
            <p className="v2-muted mt-3 text-[15px] font-semibold">Press Run. You&apos;ll see each thought, tool call and result, step by step.</p>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Scenarios">
                {runs.map((r, i) => (
                  <button key={r.scenarioId} type="button" aria-pressed={i === idx} className="v2-chip !min-h-[40px] !py-1.5 !text-sm" onClick={() => setIdx(i)}>
                    <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.ok ? "var(--good)" : "var(--bad)" }} />
                    {r.title}
                  </button>
                ))}
              </div>
              <ol className="mt-4 flex flex-col gap-2.5" aria-live="polite">
                {current.trace.slice(0, shown).map((t, i) => {
                  const s = KIND_STYLE[t.kind];
                  const mine = t.kind === "user";
                  return (
                    <li key={i} className={`v2-pop-in flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className="max-w-[92%] rounded-2xl px-3.5 py-2.5"
                        style={{
                          background: s.fill,
                          color: s.fill.startsWith("var(--surface") ? "var(--ink)" : "var(--on-color)",
                          border: "2px solid var(--line)",
                        }}
                      >
                        <div className="text-xs font-extrabold opacity-80">{s.label}</div>
                        <div className={`text-[15px] font-semibold ${t.kind === "tool" ? "v2-mono" : ""}`}>{t.text}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
