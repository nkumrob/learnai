"use client";

import { useRef, useState } from "react";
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
import { AppWindow, Avatar, SimPill } from "@/components/v2/sim/AppWindow";

const OUTCOME: Record<RagQuestionRun["outcome"], { label: string; tone: "good" | "bad" | "neutral" | "busy" }> = {
  grounded: { label: "From the documents", tone: "good" },
  idk: { label: "Not in the documents", tone: "neutral" },
  wrong: { label: "Pieced together, unsupported", tone: "bad" },
  guessed: { label: "Made up, no source", tone: "bad" },
};

const SIZES: { id: ChunkSize; label: string }[] = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Large" },
];

const BANDS = ["--c-blue", "--c-green", "--c-yellow", "--c-purple", "--c-pink", "--c-orange"];
const band = (i: number) => `var(${BANDS[i % BANDS.length]})`;
const bandEdge = (i: number) => `color-mix(in srgb, var(${BANDS[i % BANDS.length]}), var(--ink) 28%)`;

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-medium">
      <span aria-hidden className="relative inline-block h-[20px] w-[34px] rounded-full transition-colors" style={{ background: on ? "var(--accent)" : "var(--line-strong)" }}>
        <span className="absolute top-[3px] h-[14px] w-[14px] rounded-full bg-white shadow transition-all" style={{ left: on ? 17 : 3 }} />
      </span>
      {label}
    </button>
  );
}

function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-lg p-0.5" style={{ background: "var(--surface-2)" }}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className="min-w-[34px] rounded-md px-2.5 py-1 text-[13px] font-medium"
          style={value === o.id ? { background: "var(--surface)", boxShadow: "0 1px 2px rgba(0,0,0,.12)" } : { color: "var(--muted)" }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function RagLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const config = challenge.config as RagLabConfig;
  const [sub, setSub] = useState<RagSubmission>(() =>
    initial ? parseRagSubmission(initial) : { chunk: "large", topK: 1, onlyRetrieved: false, sayIDK: false },
  );
  const [display, setDisplay] = useState<RagDisplay | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [graded, setGraded] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [cite, setCite] = useState<string | null>(null);
  const docRef = useRef<HTMLDivElement>(null);

  function set(patch: Partial<RagSubmission>) {
    setSub((prev) => ({ ...prev, ...patch }));
    setGraded(false);
  }
  function show(d: RagDisplay, isGraded: boolean) {
    setDisplay(d);
    setGraded(isGraded);
    setQIdx(0);
    setCite(null);
    setRunKey((k) => k + 1);
  }
  function run() {
    show(simulateRag(config, sub), false);
  }
  async function submit() {
    const res = await onSubmit(sub);
    if (res?.outcome.display) show(res.outcome.display as RagDisplay, true);
  }
  function jumpTo(passageId: string) {
    const box = docRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-pid="${passageId}"]`);
    if (box && el) box.scrollTo({ top: el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 40, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function openCite(chunkId: string, passageIds: string[]) {
    setCite(chunkId);
    if (passageIds[0]) jumpTo(passageIds[0]);
  }

  // Settings changed since the last run? The doc shows the new split; the
  // assistant still shows the last answers until you ask again.
  const chunks = buildChunks(config.passages, sub.chunk);
  const runs = display?.runs ?? [];
  const current = runs[qIdx];
  const question = current ? config.questions.find((q) => q.id === current.questionId) : undefined;
  const sameSplit = display ? buildChunks(config.passages, sub.chunk).length === display.chunks : true;
  const retrievedPids = new Set(sameSplit ? (current?.retrieved.flatMap((r) => r.passageIds) ?? []) : []);
  const citedChunk = current?.retrieved.find((r) => r.chunkId === cite);
  const citedPids = new Set(citedChunk?.passageIds ?? []);
  const needs = new Set(question?.needs ?? []);
  const sources = current?.retrieved.map((r, i) => ({ ...r, n: i + 1, supports: r.passageIds.some((p) => needs.has(p)) })) ?? [];
  const cited = current?.outcome === "grounded" ? sources.filter((s) => s.supports) : current?.outcome === "wrong" ? sources : [];
  const askList = runs.length ? runs.map((r) => ({ id: r.questionId, q: r.q, hidden: r.hidden, ok: r.correct as boolean | undefined })) : config.questions.filter((q) => !q.hidden).map((q) => ({ id: q.id, q: q.q, hidden: false, ok: undefined }));

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      {/* ---------------- the source documents */}
      <AppWindow
        app="docs"
        title={config.docTitle}
        toolbar={
          <>
            <span className="shrink-0 font-semibold">Split into pieces</span>
            <Segmented label="Piece size" value={sub.chunk} options={SIZES} onChange={(v) => set({ chunk: v })} />
            <span className="v2-muted ml-auto shrink-0">{chunks.length} pieces</span>
          </>
        }
        sidebar={
          <nav aria-label="Sections" className="flex flex-col gap-0.5">
            <div className="v2-muted px-2 pb-1 text-[11.5px] font-semibold">Outline</div>
            {chunks.map((c, ci) =>
              c.passageIds.map((pid) => {
                const p = config.passages.find((x) => x.id === pid)!;
                return (
                  <button key={pid} type="button" onClick={() => jumpTo(pid)} className="sim-row !py-1.5">
                    <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: bandEdge(ci) }} />
                    <span className="truncate">{p.section}</span>
                    {retrievedPids.has(pid) && <span aria-label="read by the assistant" className="ml-auto text-[11px]" style={{ color: "var(--accent-ink)" }}>●</span>}
                  </button>
                );
              }),
            )}
          </nav>
        }
      >
        <div ref={docRef} className="relative max-h-[380px] overflow-y-auto px-4 py-5 md:max-h-[560px] md:px-7">
          <h3 className="v2-display text-[22px]">{config.docTitle}</h3>
          <div className="mt-4 flex flex-col gap-2.5">
            {chunks.map((c, ci) => {
              const read = c.passageIds.some((p) => retrievedPids.has(p));
              return (
                <div
                  key={`${sub.chunk}-${c.id}`}
                  className="relative rounded-lg py-2 pl-4 pr-3 transition-shadow"
                  style={{
                    background: `color-mix(in srgb, ${band(ci)} 55%, transparent)`,
                    borderLeft: `4px solid ${bandEdge(ci)}`,
                    boxShadow: read ? "0 0 0 2px var(--accent-ink)" : undefined,
                  }}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold" style={{ color: "var(--muted)" }}>
                    <span>Piece {ci + 1}</span>
                    {read && <span style={{ color: "var(--accent-ink)" }}>Read by the assistant</span>}
                  </div>
                  {c.passageIds.map((pid) => {
                    const p = config.passages.find((x) => x.id === pid)!;
                    const hot = citedPids.has(pid);
                    return (
                      <p key={pid} data-pid={pid} className="py-1 text-[14px] leading-relaxed">
                        <span className="font-semibold">{p.section}. </span>
                        <span
                          className="rounded transition-colors"
                          style={hot ? { background: "color-mix(in srgb, var(--star) 45%, transparent)", boxShadow: "0 0 0 2px color-mix(in srgb, var(--star) 45%, transparent)" } : undefined}
                        >
                          {p.text}
                        </span>
                      </p>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </AppWindow>

      {/* ---------------- the assistant */}
      <AppWindow
        app="assistant"
        title="Help assistant"
        status={graded ? <SimPill tone="good">Graded, incl. hidden tests</SimPill> : null}
        toolbar={
          <>
            <span className="shrink-0 font-semibold">Reads</span>
            <Segmented label="Pieces to read per question" value={sub.topK} options={[1, 2, 3, 4, 5].map((k) => ({ id: k, label: String(k) }))} onChange={(v) => set({ topK: v })} />
            <span className="v2-muted shrink-0">pieces</span>
          </>
        }
        footer={
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              <Switch on={sub.onlyRetrieved} onChange={(v) => set({ onlyRetrieved: v })} label="Answer only from the documents" />
              <Switch on={sub.sayIDK} onChange={(v) => set({ sayIDK: v })} label="Say “I don't know” if they don't cover it" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="v2-btn" onClick={run}>
                Ask the questions
              </button>
              <button type="button" className="v2-btn v2-btn-primary" onClick={submit} disabled={busy}>
                {busy ? "Checking…" : "Submit for grading"}
              </button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1.5" role="tablist" aria-label="Staff questions">
            {askList.map((a, i) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={runs.length > 0 && i === qIdx}
                disabled={!runs.length}
                onClick={() => {
                  setQIdx(i);
                  setCite(null);
                }}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] disabled:cursor-default"
                style={runs.length && i === qIdx ? { background: "var(--surface-2)" } : { border: "1px solid var(--line)" }}
              >
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: a.ok === undefined ? "var(--line-strong)" : a.ok ? "var(--good)" : "var(--bad)" }} />
                <span className="min-w-0 flex-1">{a.q}</span>
                {a.hidden && <SimPill>Hidden test</SimPill>}
              </button>
            ))}
          </div>

          {!current ? (
            <p className="v2-muted text-[14px]">
              {blind ? "Set it up, then ask." : "These are real questions staff ask. Press Ask to send them, then look at where each answer came from."}
            </p>
          ) : (
            <div key={`${runKey}-${qIdx}`} className="flex flex-col gap-3">
              <div className="flex items-start justify-end gap-2">
                <p className="sim-bubble sim-bubble-user max-w-[85%]">{current.q}</p>
                <Avatar name="Staff member" size={26} />
              </div>
              <div className="v2-pop-in rounded-xl p-3.5" style={{ border: "1px solid var(--line)", background: "var(--surface)" }}>
                <SimPill tone={OUTCOME[current.outcome].tone}>{OUTCOME[current.outcome].label}</SimPill>
                <p className="mt-2 text-[15px] leading-relaxed">
                  {current.answer}{" "}
                  {cited.map((s) => (
                    <button
                      key={s.chunkId}
                      type="button"
                      onClick={() => openCite(s.chunkId, s.passageIds)}
                      aria-label={`Show source ${s.n} in the document`}
                      className="mx-0.5 inline-grid h-5 min-w-5 place-items-center rounded px-1 align-[2px] text-[11px] font-semibold"
                      style={{ background: cite === s.chunkId ? "var(--star)" : "var(--surface-2)", color: cite === s.chunkId ? "#1a1a1d" : "var(--ink)" }}
                    >
                      {s.n}
                    </button>
                  ))}
                </p>
                {current.outcome === "guessed" && (
                  <p className="mt-2 text-[13px]" style={{ color: "var(--bad)" }}>This answer isn&apos;t in any document. The assistant filled the gap from general knowledge.</p>
                )}
                {current.outcome === "idk" && (
                  <p className="v2-muted mt-2 text-[13px]">Honest: the pieces it read don&apos;t cover this, so it says so instead of guessing.</p>
                )}
              </div>

              <div>
                <div className="v2-muted mb-1.5 flex items-center justify-between text-[12px] font-semibold">
                  <span>Pieces it read</span>
                  <span>{current.contextWords} words</span>
                </div>
                {sources.length === 0 ? (
                  <p className="v2-muted text-[13px]">Nothing in the documents matched.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {sources.map((s) => {
                      const ci = Number(s.chunkId.slice(1)) - 1;
                      return (
                        <li key={s.chunkId}>
                          <button
                            type="button"
                            onClick={() => openCite(s.chunkId, s.passageIds)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px]"
                            style={{ background: cite === s.chunkId ? "color-mix(in srgb, var(--star) 22%, transparent)" : "var(--surface-2)" }}
                          >
                            <span className="grid h-5 min-w-5 place-items-center rounded text-[11px] font-semibold" style={{ background: "var(--surface)" }}>{s.n}</span>
                            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: bandEdge(ci) }} />
                            <span className="min-w-0 flex-1 truncate">
                              Piece {ci + 1} · {s.passageIds.map((id) => config.passages.find((p) => p.id === id)?.section).join(", ")}
                            </span>
                            {current.outcome === "grounded" && s.supports && <SimPill tone="good">Used</SimPill>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </AppWindow>
    </div>
  );
}
