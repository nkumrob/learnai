"use client";

import { useState } from "react";
import type { LabProps } from "./types";
import {
  buildChunks,
  parseRagSubmission,
  simulateRag,
  type ChunkSize,
  type RagDisplay,
  type RagLabConfig,
  type RagQuestionRun,
  type RagSubmission,
} from "@/lib/v2/rag";

const OUTCOME: Record<RagQuestionRun["outcome"], { label: string; fill: string }> = {
  grounded: { label: "From the document", fill: "var(--c-green)" },
  idk: { label: "I don't know", fill: "var(--c-blue)" },
  wrong: { label: "Pieced together", fill: "var(--c-yellow)" },
  guessed: { label: "Made up", fill: "#ffb3a3" },
};

const SIZES: { id: ChunkSize; label: string; note: string }[] = [
  { id: "small", label: "Small", note: "1 passage" },
  { id: "medium", label: "Medium", note: "2 passages" },
  { id: "large", label: "Large", note: "4 passages" },
];

export function RagLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const config = challenge.config as RagLabConfig;
  const [sub, setSub] = useState<RagSubmission>(() =>
    initial ? parseRagSubmission(initial) : { chunk: "large", topK: 1, onlyRetrieved: false, sayIDK: false },
  );
  const [display, setDisplay] = useState<RagDisplay | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [graded, setGraded] = useState(false);
  const [runKey, setRunKey] = useState(0);

  function set(patch: Partial<RagSubmission>) {
    setSub({ ...sub, ...patch });
    setGraded(false);
  }
  function run() {
    setDisplay(simulateRag(config, sub));
    setGraded(false);
    setQIdx(0);
    setRunKey((k) => k + 1);
  }
  async function submit() {
    const res = await onSubmit(sub);
    if (res?.outcome.display) {
      setDisplay(res.outcome.display as RagDisplay);
      setGraded(true);
      setQIdx(0);
      setRunKey((k) => k + 1);
    }
  }

  const chunks = buildChunks(config.passages, sub.chunk);
  const runs = display?.runs ?? [];
  const current = runs[qIdx];
  const hitPassages = new Set(current?.retrieved.flatMap((r) => r.passageIds) ?? []);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="v2-soft p-4">
          <div className="v2-kicker">The job</div>
          <p className="mt-1 text-[15px] font-semibold leading-snug">{config.goal}</p>
        </div>

        <fieldset>
          <legend className="v2-kicker mb-2">Chunk size</legend>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button key={s.id} type="button" className="v2-chip" aria-pressed={sub.chunk === s.id} onClick={() => set({ chunk: s.id })}>
                {s.label} <span className="text-sm opacity-70">· {s.note}</span>
              </button>
            ))}
          </div>
          <p className="v2-small v2-muted mt-2">The document becomes {chunks.length} chunks.</p>
        </fieldset>

        <fieldset>
          <legend className="v2-kicker mb-2">Chunks to retrieve per question (top-k)</legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((k) => (
              <button key={k} type="button" className="v2-chip !min-w-[48px] justify-center" aria-pressed={sub.topK === k} onClick={() => set({ topK: k })}>
                {k}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="v2-kicker mb-2">Answer rules</legend>
          <Toggle on={sub.onlyRetrieved} onChange={(v) => set({ onlyRetrieved: v })} label="Answer only from the retrieved text" />
          <Toggle on={sub.sayIDK} onChange={(v) => set({ sayIDK: v })} label="Say “I don't know” if the text doesn't cover it" />
        </fieldset>

        {!blind && !display && <p className="v2-small v2-muted">Tip: start with these settings and press Run to see what goes wrong.</p>}

        <div className="flex flex-wrap gap-3">
          <button type="button" className="v2-btn" onClick={run}>
            Ask the questions
          </button>
          <button type="button" className="v2-btn v2-btn-primary" onClick={submit} disabled={busy}>
            {busy ? "Checking…" : "Submit for grading"}
          </button>
        </div>

        <details className="v2-card v2-card-sm">
          <summary className="cursor-pointer font-extrabold">
            {config.docTitle} <span className="v2-muted text-sm">· {config.passages.length} passages</span>
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            {chunks.map((c) => (
              <div key={c.id} className="rounded-2xl p-2" style={{ border: "2px dashed var(--muted)" }}>
                <div className="v2-small v2-muted mb-1.5">Chunk {c.id.slice(1)}</div>
                <div className="flex flex-col gap-1.5">
                  {c.passageIds.map((pid) => {
                    const p = config.passages.find((x) => x.id === pid)!;
                    const hit = hitPassages.has(pid);
                    return (
                      <p
                        key={`${runKey}-${pid}`}
                        className={`rounded-xl px-2.5 py-2 text-sm font-medium ${hit ? "v2-pop-in" : ""}`}
                        style={{ background: hit ? "var(--c-green)" : "var(--surface-2)", color: hit ? "var(--on-color)" : "var(--ink)" }}
                      >
                        <span className="font-extrabold">{p.section}. </span>
                        {p.text}
                      </p>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </details>
      </div>

      <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
        <div className="v2-card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="v2-h3">Questions and answers</h3>
            {graded && <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-yellow)" }}>Graded, incl. hidden</span>}
          </div>
          {!current ? (
            <p className="v2-muted mt-3 text-[15px] font-semibold">Press “Ask the questions”. You&apos;ll see which chunks came back and where each answer came from.</p>
          ) : (
            <>
              <div className="mt-3 flex flex-col gap-2" role="group" aria-label="Questions">
                {runs.map((r, i) => (
                  <button
                    key={r.questionId}
                    type="button"
                    aria-pressed={i === qIdx}
                    onClick={() => setQIdx(i)}
                    className="v2-option !min-h-[48px] !py-2 text-left"
                    style={i === qIdx ? { background: "var(--surface-2)" } : undefined}
                  >
                    <span aria-hidden className="inline-block h-3 w-3 shrink-0 rounded-full" style={{ background: r.correct ? "var(--good)" : "var(--bad)" }} />
                    <span className="min-w-0 text-[15px]">{r.hidden ? `Hidden: ${r.q}` : r.q}</span>
                  </button>
                ))}
              </div>

              <div key={`${runKey}-${qIdx}`} className="mt-5 flex flex-col gap-3">
                <div className="v2-kicker">Retrieved ({current.contextWords} words)</div>
                {current.retrieved.length === 0 ? (
                  <p className="v2-muted text-sm font-semibold">Nothing matched.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {current.retrieved.map((r) => (
                      <span key={r.chunkId} className="v2-tag v2-pop-in" style={{ ["--fill" as string]: "var(--c-green)" }}>
                        Chunk {r.chunkId.slice(1)} ·{" "}
                        {r.passageIds.map((id) => config.passages.find((p) => p.id === id)?.section).join(", ")} · {r.score}
                      </span>
                    ))}
                  </div>
                )}
                <div className="v2-pop-in rounded-2xl px-4 py-3" style={{ background: OUTCOME[current.outcome].fill, color: "var(--on-color)", border: "2px solid var(--line)" }}>
                  <div className="text-xs font-extrabold opacity-80">{OUTCOME[current.outcome].label}</div>
                  <div className="text-[16px] font-semibold">{current.answer}</div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="v2-option !min-h-[52px]">
      <span
        aria-hidden
        className="relative inline-block h-7 w-12 shrink-0 rounded-full transition-colors"
        style={{ background: on ? "var(--c-green)" : "var(--surface-2)", border: "2px solid var(--line)" }}
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full transition-all"
          style={{ left: on ? 22 : 2, background: "var(--ink)" }}
        />
      </span>
      <span className="text-[15px]">{label}</span>
    </button>
  );
}
