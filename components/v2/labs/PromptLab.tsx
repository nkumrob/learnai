"use client";

import { useState } from "react";
import type { CheckResult, PromptCase, PromptLabConfig } from "@/lib/v2/types";
import { fillPrompt } from "@/lib/v2/promptGrade";
import { PROMPT_DESTINATIONS } from "@/lib/v2/content/prompt";
import type { LabProps, SubmitResult } from "./types";
import { AppIcon, AppWindow, SimPill, SimRow } from "../sim/AppWindow";
import { PromptComposer } from "../sim/prompt/PromptComposer";
import { Destination } from "../sim/prompt/Destination";
import { useTyped } from "../sim/prompt/useTyped";

// Prompt Lab as an AI assistant app: each test case is a conversation, the
// prompt is written in the composer, Run sends it to every case, and the
// answer lands where it would in real life (a Mail draft, a Team Chat post…).

const OWN = "__own__";

const ICONS = {
  lock: "M7 11V8a5 5 0 0110 0v3 M5 11h14v10H5z",
  chat: "M4 5h16v11H9l-5 4z",
  clip: "M8 12.5l6.4-6.4a3 3 0 114.2 4.2l-8.1 8.1a5 5 0 01-7.1-7.1L11 3.7",
};
function Icon({ name, size = 14 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

export function PromptLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const cfg = challenge.config as PromptLabConfig;
  const start = (initial as { prompt?: string } | undefined)?.prompt ?? cfg.starter;
  const [prompt, setPrompt] = useState(start);
  const [tab, setTab] = useState(cfg.cases[0].id);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [fails, setFails] = useState(0);

  const outputs = (result?.outcome.display as { outputs?: Record<string, string> } | undefined)?.outputs;
  const mode = result?.outcome.mode;
  const caseChecks = (id: string) => result?.outcome.checks.filter((c) => c.caseId === id) ?? [];
  const status = (id: string): "pass" | "fail" | null => {
    const cc = caseChecks(id);
    if (!cc.length) return null;
    return cc.every((c) => c.pass) ? "pass" : "fail";
  };
  const current = cfg.cases.find((c) => c.id === tab);
  const dest = PROMPT_DESTINATIONS[challenge.slug];
  const hint = !blind && fails > 0 ? cfg.hints[Math.min(fails, cfg.hints.length) - 1] : null;

  async function run() {
    const r = await onSubmit({ prompt });
    if (r) {
      setResult(r);
      if (!r.outcome.passed) setFails((f) => f + 1);
    }
  }

  const caseRow = (c: PromptCase) => {
    const s = status(c.id);
    return (
      <SimRow key={c.id} active={tab === c.id} onClick={() => setTab(c.id)}>
        <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[12px]" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          <Icon name={c.hidden ? "lock" : "chat"} size={13} />
        </span>
        <span className="min-w-0 flex-1 truncate">{c.hidden ? "Hidden test" : c.title}</span>
        {s && <span aria-label={s === "pass" ? "passed" : "failed"} className="text-[12px] font-bold" style={{ color: s === "pass" ? "var(--good)" : "var(--bad)" }}>{s === "pass" ? "✓" : "✕"}</span>}
      </SimRow>
    );
  };

  const sidebar = (
    <nav aria-label="Test cases" className="grid gap-0.5">
      <div className="v2-small v2-muted px-2.5 pb-1 pt-1">Test cases</div>
      {cfg.cases.map(caseRow)}
      {!blind && (
        <>
          <div className="v2-small v2-muted px-2.5 pb-1 pt-4">Yours</div>
          <SimRow active={tab === OWN} onClick={() => setTab(OWN)}>
            <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[12px]" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}><Icon name="clip" size={13} /></span>
            <span className="flex-1">Your own material</span>
          </SimRow>
        </>
      )}
    </nav>
  );

  return (
    <div className="grid gap-4">
      <div className="rounded-[var(--r)] border p-4 sm:p-5" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
        <div className="v2-kicker">Your mission</div>
        <p className="mt-1 text-[16px] font-medium leading-relaxed">{cfg.goal}</p>
      </div>

      <AppWindow
        app="assistant"
        title={tab === OWN ? "Your own material" : current?.hidden ? "Hidden test" : current?.title}
        sidebar={sidebar}
        minHeight={460}
        status={
          mode === "live" ? <SimPill tone="good">Live model</SimPill> : mode === "offline" ? <SimPill>Practice mode</SimPill> : busy ? <SimPill tone="busy">Running</SimPill> : null
        }
        bodyClassName="flex flex-col"
        footer={<PromptComposer value={prompt} onChange={setPrompt} onRun={run} onReset={() => setPrompt(cfg.starter)} busy={busy} tightWords={cfg.tightWords} />}
      >
        {/* Case switcher for phones (sidebar is hidden there) */}
        <div className="flex gap-2 overflow-x-auto border-b px-3 py-2 md:hidden" style={{ borderColor: "var(--line)" }} role="group" aria-label="Test cases">
          {cfg.cases.map((c) => {
            const s = status(c.id);
            return (
              <button key={c.id} type="button" className="v2-chip shrink-0" aria-pressed={tab === c.id} onClick={() => setTab(c.id)}>
                {c.hidden ? "Hidden test" : c.title}
                {s && <span aria-label={s === "pass" ? "passed" : "failed"}>{s === "pass" ? " ✓" : " ✕"}</span>}
              </button>
            );
          })}
          {!blind && (
            <button type="button" className="v2-chip shrink-0" aria-pressed={tab === OWN} onClick={() => setTab(OWN)}>Your own</button>
          )}
        </div>

        <div className="grid flex-1 content-start gap-5 p-4 sm:p-6">
          {tab === OWN ? (
            <OwnMaterial prompt={prompt} />
          ) : current ? (
            <CaseConversation
              key={`${current.id}-${result?.attemptId ?? "none"}`}
              c={current}
              prompt={prompt}
              output={outputs?.[current.id]}
              checks={caseChecks(current.id)}
              mode={mode}
              busy={busy}
              dest={dest}
            />
          ) : null}

          {hint && tab !== OWN && (
            <div className="v2-pop-in flex gap-3 rounded-xl border p-3.5" style={{ borderColor: "var(--line)", background: "var(--surface-2)" }} role="status">
              <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold" style={{ background: "var(--accent-ink)", color: "var(--surface)" }}>?</span>
              <div>
                <div className="v2-kicker">Coach</div>
                <p className="mt-0.5 text-[14.5px]">{hint}</p>
              </div>
            </div>
          )}
        </div>
      </AppWindow>
    </div>
  );
}

function CaseConversation({
  c,
  prompt,
  output,
  checks,
  mode,
  busy,
  dest,
}: {
  c: PromptCase;
  prompt: string;
  output: string | undefined;
  checks: CheckResult[];
  mode: "live" | "offline" | "sim" | undefined;
  busy: boolean;
  dest?: { app: "mail" | "chat" | "docs" | "sheets"; title: string };
}) {
  return (
    <>
      {/* The material, as the user's message */}
      <div className="flex justify-end">
        <div className="w-full max-w-[92%] sm:max-w-[80%]">
          {c.hidden ? (
            <div className="sim-bubble sim-bubble-user">
              <div className="v2-small font-semibold">Hidden test</div>
              <p className="v2-muted mt-1 text-[14px]">Material you can&apos;t see. A good prompt works on it too.</p>
            </div>
          ) : (
            <div className="sim-bubble sim-bubble-user">
              <div className="v2-small v2-muted mb-1.5 flex items-center gap-1.5">
                <Icon name="clip" size={12} /> Material · {c.title}
              </div>
              <pre className="v2-mono max-h-52 overflow-auto whitespace-pre-wrap text-[13px] leading-relaxed">{c.input}</pre>
              <details className="mt-2">
                <summary className="v2-small v2-muted cursor-pointer">What the model receives</summary>
                <pre className="v2-mono mt-2 max-h-52 overflow-auto whitespace-pre-wrap rounded-lg p-3 text-[12.5px]" style={{ background: "var(--surface)" }}>{fillPrompt(prompt, c.input)}</pre>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* The assistant's turn */}
      <div className="flex gap-3">
        <AppIcon app="assistant" size={26} />
        <div className="min-w-0 flex-1">
          {busy ? (
            <p className="v2-muted flex items-center gap-2 text-[14.5px]">
              <SimPill tone="busy">Thinking</SimPill>
            </p>
          ) : mode === "offline" ? (
            <p className="text-[14.5px] leading-relaxed">
              <span className="font-semibold">Practice mode.</span>{" "}
              <span className="v2-muted">No live model is connected, so nothing ran on this case. Your prompt was checked on how it&apos;s written: open Strength below the chat to see what counts.</span>
            </p>
          ) : output !== undefined && !c.hidden ? (
            <Typed text={output || "(The model returned nothing.)"} />
          ) : output !== undefined && c.hidden ? (
            <p className="v2-muted text-[14.5px]">The answer to a hidden test stays hidden. Here&apos;s how it did:</p>
          ) : (
            <p className="v2-muted text-[14.5px]">Write your prompt below and press Run. I&apos;ll answer every case, including the hidden one.</p>
          )}

          {checks.length > 0 && !busy && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Checks">
              {checks.map((k, i) => (
                <li key={i} className={`sim-pill ${k.pass ? "sim-pill-good" : "sim-pill-bad"}`} title={k.detail}>
                  <span aria-hidden>{k.pass ? "✓" : "✕"}</span>
                  <span className="sr-only">{k.pass ? "Passed:" : "Failed:"}</span> {k.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {dest && output && !c.hidden && !busy && (
        <div className="v2-pop-in">
          <div className="v2-small v2-muted mb-2">Where it lands</div>
          <Destination app={dest.app} title={dest.title} output={output} />
        </div>
      )}
    </>
  );
}

function Typed({ text }: { text: string }) {
  const { shown, done } = useTyped(text);
  return (
    <div className="whitespace-pre-wrap text-[14.5px] leading-relaxed" aria-live="polite" aria-busy={!done}>
      {shown}
      {!done && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 rounded-sm" style={{ background: "var(--ink)" }} aria-hidden />}
    </div>
  );
}

/** Bring your own task: run the prompt on your real text. Ungraded, never stored. */
function OwnMaterial({ prompt }: { prompt: string }) {
  const [text, setText] = useState("");
  const [out, setOut] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    setNote(null);
    setOut(null);
    try {
      const res = await fetch("/api/v2/try", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt, input: text }),
      });
      const data = (await res.json()) as { output?: string; gate?: string; error?: string };
      if (data.output) setOut(data.output);
      else if (data.gate) setNote("Live runs aren't available right now, so this can't run on your text yet. Copy your prompt into the AI tool you use and try it there.");
      else setNote(data.error ?? "Something went wrong.");
    } catch {
      setNote("Couldn't reach the assistant. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex justify-end">
        <div className="sim-bubble sim-bubble-user w-full max-w-[92%] sm:max-w-[80%]">
          <label htmlFor="own" className="v2-small v2-muted mb-1.5 flex items-center gap-1.5">
            <Icon name="clip" size={12} /> Paste something from your week
          </label>
          <textarea
            id="own"
            className="v2-mono block min-h-[120px] w-full resize-y rounded-lg border p-3 text-[13px] leading-relaxed outline-none focus-visible:border-[var(--accent-ink)]"
            style={{ background: "var(--surface)", borderColor: "var(--line)", color: "var(--ink)" }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="An email, notes, a letter…"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="v2-small v2-muted">Remove names, emails and account numbers first. It isn&apos;t saved.</span>
            <button type="button" className="v2-btn v2-btn-sm" onClick={go} disabled={busy || !text.trim() || !prompt.trim()}>
              {busy ? "Running…" : "Run my prompt on this"}
            </button>
          </div>
        </div>
      </div>
      {(out || note || busy) && (
        <div className="flex gap-3">
          <AppIcon app="assistant" size={26} />
          <div className="min-w-0 flex-1">
            {busy ? <SimPill tone="busy">Thinking</SimPill> : out ? <Typed key={out} text={out} /> : <p className="text-[14.5px]">{note}</p>}
          </div>
        </div>
      )}
    </>
  );
}
