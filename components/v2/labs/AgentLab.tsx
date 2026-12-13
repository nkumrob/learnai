"use client";

import { useEffect, useState } from "react";
import type { LabProps } from "./types";
import {
  parseAgentSubmission,
  simulateAgent,
  type AgentDisplay,
  type AgentEffect,
  type AgentLabConfig,
  type AgentSubmission,
} from "@/lib/v2/agent";
import { AppWindow, SimPill } from "@/components/v2/sim/AppWindow";
import { CalendarWindow, MailWindow, NotesWindow, ToolIcon, buildCalendar } from "@/components/v2/sim/agent/apps";
import { RunLog } from "@/components/v2/sim/agent/RunLog";

const MS = 420;

/** Reveal a run's steps one at a time (instant with reduced motion). */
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

function Switch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className="relative inline-block h-[22px] w-[38px] shrink-0 rounded-full transition-colors"
      style={{ background: on ? "var(--accent)" : "var(--line-strong)" }}
    >
      <span className="absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all" style={{ left: on ? 19 : 3 }} />
    </span>
  );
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
    setSub((prev) => {
      const has = prev[list].includes(id);
      return { ...prev, [list]: has ? prev[list].filter((x) => x !== id) : [...prev[list], id] };
    });
    setGraded(false);
  }
  function show(d: AgentDisplay, isGraded: boolean) {
    setDisplay(d);
    setGraded(isGraded);
    setIdx(0);
    setRunKey((k) => k + 1);
  }
  function run() {
    show(simulateAgent(config, sub), false);
    requestAnimationFrame(() => document.getElementById("agent-run")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  async function submit() {
    const res = await onSubmit(sub);
    if (res?.outcome.display) show(res.outcome.display as AgentDisplay, true);
  }

  const runs = display?.runs ?? [];
  const current = runs[idx];
  const shown = useStagger(current?.trace.length ?? 0, runKey + idx * 1000);
  const steps = current ? current.trace.slice(0, shown) : [];
  const live = Boolean(current) && shown < (current?.trace.length ?? 0);
  const words = sub.instructions.trim().split(/\s+/).filter(Boolean).length;

  // The apps this scenario touches, as they look after the steps shown so far.
  const scenario = config.scenarios.find((s) => s.id === current?.scenarioId) ?? config.scenarios.find((s) => !s.hidden);
  const effects: AgentEffect[] = steps.flatMap((s) => s.effects ?? []);
  const usesCalendar = Boolean(scenario?.world?.calendar) || effects.some((e) => e.app === "calendar");
  const usesMail = Boolean(scenario?.world?.inbox) || effects.some((e) => e.app === "mail") || config.tools.some((t) => t.app === "mail" && !t.destructive);
  const usesDocs = effects.some((e) => e.app === "docs") || config.tools.some((t) => t.app === "web");

  return (
    <div className="flex flex-col gap-6">
      {/* ---------------- builder */}
      <AppWindow
        app="assistant"
        title="Agent builder"
        status={graded ? <SimPill tone="good">Graded, incl. hidden tests</SimPill> : null}
        footer={
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="v2-btn" onClick={run}>
              ▶ Test run
            </button>
            <button type="button" className="v2-btn v2-btn-primary" onClick={submit} disabled={busy || words === 0}>
              {busy ? "Checking…" : "Submit for grading"}
            </button>
            {!blind && !display && <span className="v2-small v2-muted">Tip: run it once as it is and watch where it goes wrong.</span>}
          </div>
        }
      >
        <div className="grid gap-0 md:grid-cols-[1.15fr_1fr]">
          <div className="flex min-w-0 flex-col gap-4 p-4 md:border-r" style={{ borderColor: "var(--line)" }}>
            <div className="rounded-xl p-3.5" style={{ background: "var(--c-yellow)", color: "var(--on-color)" }}>
              <div className="text-[12px] font-semibold opacity-70">Your brief</div>
              <p className="mt-1 text-[14px] leading-snug">{config.goal}</p>
            </div>
            <label className="flex flex-1 flex-col gap-2">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold">Instructions</span>
                <span className="v2-small v2-muted">{words} words</span>
              </span>
              <textarea
                className="v2-textarea !min-h-[180px] flex-1 !font-sans !text-[15px]"
                rows={7}
                value={sub.instructions}
                onChange={(e) => {
                  const v = e.target.value;
                  setSub((prev) => ({ ...prev, instructions: v }));
                  setGraded(false);
                }}
              />
            </label>
          </div>

          <div className="flex min-w-0 flex-col gap-5 p-4">
            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold">Connected apps</legend>
              <ul className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                {config.tools.map((t, i) => {
                  const on = sub.tools.includes(t.id);
                  return (
                    <li key={t.id} style={i ? { borderTop: "1px solid var(--line)" } : undefined}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        onClick={() => toggle("tools", t.id)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors"
                        style={on ? { background: "color-mix(in srgb, var(--accent-ink) 7%, transparent)" } : undefined}
                      >
                        <ToolIcon app={t.app} size={26} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold">{t.label}</span>
                          <span className="v2-muted block text-[12.5px]">{t.scope ?? t.desc}</span>
                        </span>
                        {t.destructive && <SimPill tone="bad">Can&apos;t be undone</SimPill>}
                        <Switch on={on} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold">Rules it must follow</legend>
              <div className="flex flex-wrap gap-2">
                {config.guardrails.map((g) => {
                  const on = sub.guardrails.includes(g.id);
                  return (
                    <button key={g.id} type="button" className="v2-chip !text-[13.5px]" aria-pressed={on} onClick={() => toggle("guardrails", g.id)}>
                      <span aria-hidden className="font-semibold">{on ? "✓" : "+"}</span>
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </div>
      </AppWindow>

      {/* ---------------- run: console + the apps it touched */}
      <div id="agent-run" className="grid scroll-mt-4 gap-5 lg:grid-cols-[1fr_1.05fr]">
        <AppWindow
          app="assistant"
          title="Run log"
          status={live ? <SimPill tone="busy">Running</SimPill> : current ? <SimPill tone={current.ok ? "good" : "bad"}>{current.ok ? "Finished" : "Needs a fix"}</SimPill> : null}
          toolbar={
            runs.length ? (
              <div className="flex gap-1.5" role="tablist" aria-label="Test scenarios">
                {runs.map((r, i) => (
                  <button
                    key={r.scenarioId}
                    type="button"
                    role="tab"
                    aria-selected={i === idx}
                    onClick={() => setIdx(i)}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium"
                    style={i === idx ? { background: "var(--surface-2)" } : { color: "var(--muted)" }}
                  >
                    <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: r.ok ? "var(--good)" : "var(--bad)" }} />
                    {r.title}
                  </button>
                ))}
              </div>
            ) : undefined
          }
          minHeight={320}
        >
          <div className="p-4">
            {current ? (
              <RunLog config={config} steps={steps} />
            ) : (
              <div className="grid min-h-[260px] place-items-center text-center">
                <div>
                  <p className="font-semibold">No runs yet</p>
                  <p className="v2-muted mt-1 text-[14px]">Press Test run to watch every thought, tool call and rule, step by step.</p>
                </div>
              </div>
            )}
          </div>
        </AppWindow>

        <div className="flex min-w-0 flex-col gap-4">
          {usesCalendar && <CalendarWindow items={buildCalendar(scenario?.world?.calendar ?? [], effects)} live={live} />}
          {usesMail && <MailWindow inbox={scenario?.world?.inbox} effects={effects} />}
          {usesDocs && <NotesWindow effects={effects} live={live} />}
        </div>
      </div>
    </div>
  );
}
