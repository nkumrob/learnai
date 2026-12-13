"use client";

import { useMemo, useState } from "react";
import type { PromptLabConfig } from "@/lib/v2/types";
import { fillPrompt, INPUT_TOKEN, rubricChecks, wordCount } from "@/lib/v2/promptGrade";
import type { LabProps, SubmitResult } from "./types";

export function PromptLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const cfg = challenge.config as PromptLabConfig;
  const start = (initial as { prompt?: string } | undefined)?.prompt ?? cfg.starter;
  const [prompt, setPrompt] = useState(start);
  const [tab, setTab] = useState(cfg.cases[0].id);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [fails, setFails] = useState(0);

  const rubric = useMemo(() => rubricChecks(prompt), [prompt]);
  const rubricPct = Math.round((rubric.filter((r) => r.pass).length / rubric.length) * 100);
  const current = cfg.cases.find((c) => c.id === tab)!;
  const outputs = (result?.outcome.display as { outputs?: Record<string, string> } | undefined)?.outputs;
  const words = wordCount(prompt);

  async function run() {
    const r = await onSubmit({ prompt });
    if (r) {
      setResult(r);
      if (!r.outcome.passed) setFails((f) => f + 1);
    }
  }

  function insertToken() {
    if (!prompt.includes(INPUT_TOKEN)) setPrompt(`${prompt.trimEnd()}\n\n${INPUT_TOKEN}`);
  }

  const caseChecks = (id: string) => result?.outcome.checks.filter((c) => c.caseId === id) ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
      {/* Left: write */}
      <section className="v2-card v2-card-lg">
        <div className="v2-kicker">Your mission</div>
        <p className="mt-1 text-[17px] font-semibold">{cfg.goal}</p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <label htmlFor="prompt" className="v2-kicker">Your prompt</label>
          <span className="v2-small v2-muted">
            {words} words{words <= cfg.tightWords ? " · tight" : ""}
          </span>
        </div>
        <textarea
          id="prompt"
          className="v2-textarea mt-2"
          rows={9}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          spellCheck
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="v2-btn v2-btn-sm" onClick={insertToken} disabled={prompt.includes(INPUT_TOKEN)}>
            Insert {INPUT_TOKEN}
          </button>
          <button type="button" className="v2-btn v2-btn-sm" onClick={() => setPrompt(cfg.starter)}>Reset</button>
          <button type="button" className="v2-btn v2-btn-primary ml-auto" onClick={run} disabled={busy || !prompt.trim()}>
            {busy ? "Running on 3 cases…" : "Run and grade"}
          </button>
        </div>

        {/* Live rubric meter: instant feedback while typing */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <span className="v2-kicker">Prompt strength</span>
            <span className="v2-display text-2xl">{rubricPct}%</span>
          </div>
          <div className="v2-bar mt-2" style={{ ["--fill" as string]: rubricPct >= 80 ? "var(--c-green)" : rubricPct >= 60 ? "var(--c-yellow)" : "var(--c-orange)" }}>
            <span style={{ width: `${rubricPct}%` }} />
          </div>
          <ul className="mt-3 grid gap-1.5">
            {rubric.map((r) => (
              <li key={r.label} className="flex items-center gap-2 text-[15px] font-semibold">
                <span className="v2-dot" aria-hidden style={r.pass ? { background: "var(--c-green)", color: "var(--on-color)" } : undefined}>
                  {r.pass ? "✓" : ""}
                </span>
                <span className={r.pass ? "" : "v2-muted"}>{r.label}</span>
              </li>
            ))}
          </ul>
        </div>

        {!blind && fails > 0 && (
          <div className="v2-soft mt-5 px-4 py-3">
            <div className="v2-kicker">Hint {Math.min(fails, cfg.hints.length)} of {cfg.hints.length}</div>
            <p className="mt-1 font-semibold">{cfg.hints[Math.min(fails, cfg.hints.length) - 1]}</p>
          </div>
        )}
      </section>

      {/* Right: cases + outputs */}
      <section className="v2-card v2-card-lg">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Test cases">
          {cfg.cases.map((c) => {
            const cc = caseChecks(c.id);
            const ok = cc.length > 0 && cc.every((x) => x.pass);
            return (
              <button
                key={c.id}
                type="button"
                className="v2-chip"
                aria-pressed={tab === c.id}
                onClick={() => setTab(c.id)}
              >
                {c.hidden ? "Hidden test" : c.title}
                {cc.length > 0 && <span aria-label={ok ? "passed" : "failed"}>{ok ? " ✓" : " ✕"}</span>}
              </button>
            );
          })}
        </div>

        {current.hidden ? (
          <div className="v2-soft mt-5 grid min-h-[200px] place-items-center p-6 text-center">
            <div>
              <div className="v2-display text-3xl">Locked</div>
              <p className="v2-muted mt-2 font-semibold">A case you can&apos;t see. Good prompts work on it too.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="v2-kicker mt-5">Input</div>
            <pre className="v2-soft v2-mono mt-2 max-h-48 overflow-auto whitespace-pre-wrap p-4 text-[14px] leading-relaxed">{current.input}</pre>
            <details className="mt-3">
              <summary className="v2-small cursor-pointer">What the model receives</summary>
              <pre className="v2-soft v2-mono mt-2 max-h-48 overflow-auto whitespace-pre-wrap p-4 text-[13px]">{fillPrompt(prompt, current.input)}</pre>
            </details>
          </>
        )}

        <div className="v2-kicker mt-5">Output</div>
        {outputs && !current.hidden ? (
          <pre className="v2-pop-in v2-mono mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-[var(--r)] p-4 text-[14px] leading-relaxed" style={{ background: "var(--ink)", color: "var(--bg)" }}>
            {outputs[current.id] || "(empty)"}
          </pre>
        ) : (
          <div className="v2-soft v2-muted mt-2 p-4 text-[15px] font-semibold">
            {result?.outcome.mode === "offline"
              ? "Practice mode: no live model connected, so there's no output to show. Your prompt was graded on how it's built."
              : current.hidden
                ? "Hidden outputs stay hidden. You'll see if it passed."
                : "Run your prompt to see what the model writes."}
          </div>
        )}
        {caseChecks(current.id).length > 0 && !current.hidden && (
          <ul className="mt-3 grid gap-2">
            {caseChecks(current.id).map((c, k) => (
              <li key={k} className="v2-check" data-pass={c.pass}>
                <span className="v2-dot" aria-hidden>{c.pass ? "✓" : "✕"}</span>
                <span>{c.label}{!c.pass && c.detail ? <span className="v2-muted block text-sm">{c.detail}</span> : null}</span>
              </li>
            ))}
          </ul>
        )}
        {!blind && <OwnMaterial prompt={prompt} />}
      </section>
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
      else if (data.gate) setNote("Live runs aren't available right now, so this can't run on your text yet. Copy your prompt into ChatGPT or Claude and try it there.");
      else setNote(data.error ?? "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="v2-soft mt-6 p-4">
      <summary className="v2-kicker cursor-pointer">Try it on your own material</summary>
      <p className="v2-muted mt-2 text-sm font-semibold">Paste something from your week. Remove names, emails and account numbers first. It isn&apos;t saved.</p>
      <label htmlFor="own" className="sr-only">Your text</label>
      <textarea id="own" className="v2-textarea mt-3" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className="v2-btn v2-btn-sm mt-3" onClick={go} disabled={busy || !text.trim() || !prompt.trim()}>
        {busy ? "Running…" : "Run on my text"}
      </button>
      {out && (
        <pre className="v2-pop-in v2-mono mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-[var(--r)] p-4 text-[14px]" style={{ background: "var(--ink)", color: "var(--bg)" }}>{out}</pre>
      )}
      {note && <p className="mt-3 text-sm font-semibold">{note}</p>}
    </details>
  );
}
