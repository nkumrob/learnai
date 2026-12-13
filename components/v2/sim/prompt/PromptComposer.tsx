"use client";

import { useMemo, useRef } from "react";
import { INPUT_TOKEN, rubricChecks, wordCount } from "@/lib/v2/promptGrade";

// The Assistant's composer, used to write the prompt under test. The
// {{input}} token shows as a chip (a highlight layer under the textarea), and
// a small strength meter scores the prompt live as you type.

export function PromptComposer({
  value,
  onChange,
  onRun,
  onReset,
  busy,
  tightWords,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  onReset: () => void;
  busy: boolean;
  tightWords: number;
}) {
  const backdrop = useRef<HTMLDivElement>(null);
  const rubric = useMemo(() => rubricChecks(value), [value]);
  const pct = Math.round((rubric.filter((r) => r.pass).length / rubric.length) * 100);
  const words = wordCount(value);
  const hasToken = value.includes(INPUT_TOKEN);
  const tone = pct >= 80 ? "var(--good)" : pct >= 60 ? "var(--star)" : "var(--bad)";

  const parts = value.split(INPUT_TOKEN);
  const metrics = "px-3.5 py-3 font-[family-name:var(--font-geist-mono)] text-[14px] leading-[1.65] whitespace-pre-wrap break-words";

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium"
          style={{ borderColor: "var(--line)" }}
          title="Practice runs use one fast model"
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--good)" }} aria-hidden />
          Fast model
        </span>
        <details className="relative">
          <summary
            className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border px-2.5 py-1 font-medium [&::-webkit-details-marker]:hidden"
            style={{ borderColor: "var(--line)" }}
            aria-label={`Prompt strength ${pct}%. Show what makes it strong.`}
          >
            Strength
            <span className="relative h-1.5 w-12 overflow-hidden rounded-full" style={{ background: "var(--surface-2)" }} aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: tone }} />
            </span>
            <span className="tabular-nums">{pct}%</span>
          </summary>
          <ul
            className="absolute bottom-full left-0 z-20 mb-2 grid w-[280px] gap-1.5 rounded-xl border p-3 shadow-lg"
            style={{ background: "var(--surface)", borderColor: "var(--line-strong)" }}
          >
            {rubric.map((r) => (
              <li key={r.label} className="flex items-start gap-2 text-[13px]">
                <span
                  className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold"
                  style={r.pass ? { background: "var(--good)", color: "var(--surface)" } : { border: "1px solid var(--line-strong)" }}
                  aria-hidden
                >
                  {r.pass ? "✓" : ""}
                </span>
                <span>
                  <span className={r.pass ? "" : "v2-muted"}>{r.label}</span>
                  {!r.pass && r.detail && <span className="v2-muted block text-[12px]">{r.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </details>
        <span className="v2-muted ml-auto tabular-nums">
          {words} words{words > 0 && words <= tightWords ? " · tight" : ""}
        </span>
      </div>

      <div className="sim-composer flex-col items-stretch gap-0 p-0">
        <div className="relative">
          <div ref={backdrop} aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${metrics}`} style={{ color: "transparent" }}>
            {parts.map((p, i) => (
              <span key={i}>
                {p}
                {i < parts.length - 1 && (
                  <mark className="rounded-md" style={{ background: "color-mix(in srgb, var(--accent-ink) 18%, transparent)", color: "transparent", boxShadow: "0 0 0 2px color-mix(in srgb, var(--accent-ink) 18%, transparent)" }}>
                    {INPUT_TOKEN}
                  </mark>
                )}
              </span>
            ))}
            {"\n "}
          </div>
          <label htmlFor="prompt" className="sr-only">Your prompt</label>
          <textarea
            id="prompt"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={(e) => {
              if (backdrop.current) backdrop.current.scrollTop = e.currentTarget.scrollTop;
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !busy && value.trim()) onRun();
            }}
            rows={6}
            spellCheck
            placeholder="Write your prompt. Put {{input}} where the material goes."
            className={`relative block max-h-[340px] min-h-[150px] w-full resize-y bg-transparent outline-none ${metrics}`}
            style={{ color: "var(--ink)", caretColor: "var(--ink)" }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t px-2.5 py-2" style={{ borderColor: "var(--line)" }}>
          <button
            type="button"
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium disabled:opacity-50"
            style={{ borderColor: "var(--line)" }}
            onClick={() => onChange(`${value.trimEnd()}\n\n${INPUT_TOKEN}`)}
            disabled={hasToken}
            title="Marks where each case's material goes"
          >
            <span className="v2-mono" aria-hidden>{"{ }"}</span>
            {hasToken ? "Material inserted" : "Insert material"}
          </button>
          <button type="button" className="inline-flex min-h-[34px] items-center rounded-full px-3 text-[12.5px] font-medium" style={{ color: "var(--muted)" }} onClick={onReset}>
            Reset
          </button>
          <button
            type="button"
            className="v2-btn v2-btn-primary v2-btn-sm ml-auto"
            onClick={onRun}
            disabled={busy || !value.trim()}
            aria-keyshortcuts="Meta+Enter Control+Enter"
          >
            {busy ? "Running…" : "Run on every case"}
            {!busy && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
