"use client";

import { useEffect, useMemo, useState } from "react";
import type { LabProps } from "./types";
import {
  availableFields,
  parseWorkflowSubmission,
  simulateWorkflow,
  toN8n,
  type FilterOp,
  type WfEventRun,
  type WfStepDef,
  type WfStepUse,
  type WorkflowDisplay,
  type WorkflowLabConfig,
  type WorkflowSubmission,
} from "@/lib/v2/workflow";

const OPS: { id: FilterOp; label: string }[] = [
  { id: "equals", label: "equals" },
  { id: "not_equals", label: "does not equal" },
  { id: "contains", label: "contains" },
  { id: "is_empty", label: "is empty" },
  { id: "not_empty", label: "is not empty" },
];

const APP_COLOR: Record<string, string> = {
  form: "var(--c-blue)",
  inbox: "var(--c-blue)",
  ai: "var(--c-purple)",
  filter: "var(--c-yellow)",
  sheet: "var(--c-green)",
  slack: "var(--c-pink)",
  email: "var(--c-orange)",
};

const MS = 160;

/** Reveal `total` items one by one after `runKey` changes. */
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

export function WorkflowLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const config = challenge.config as WorkflowLabConfig;
  const [sub, setSub] = useState<WorkflowSubmission>(() => parseWorkflowSubmission(initial ?? { steps: [], mappings: {} }));
  const [display, setDisplay] = useState<WorkflowDisplay | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [eventIdx, setEventIdx] = useState(0);
  const [graded, setGraded] = useState(false);

  const used = new Set(sub.steps.map((s) => s.id));
  const defOf = (id: string) => config.palette.find((p) => p.id === id);

  function update(next: WorkflowSubmission) {
    setSub(next);
    setGraded(false);
  }
  function addStep(def: WfStepDef) {
    const use: WfStepUse = { id: def.id };
    if (def.kind === "action") use.when = "always";
    if (def.kind === "filter") use.condition = { field: "", op: "equals", value: "" };
    update({ ...sub, steps: [...sub.steps, use] });
  }
  function patchStep(i: number, patch: Partial<WfStepUse>) {
    update({ ...sub, steps: sub.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= sub.steps.length) return;
    const steps = [...sub.steps];
    [steps[i], steps[j]] = [steps[j], steps[i]];
    update({ ...sub, steps });
  }
  function remove(i: number) {
    const id = sub.steps[i].id;
    const mappings = Object.fromEntries(Object.entries(sub.mappings).filter(([k]) => !k.startsWith(`${id}.`)));
    update({ steps: sub.steps.filter((_, j) => j !== i), mappings });
  }
  function setMapping(key: string, value: string) {
    update({ ...sub, mappings: { ...sub.mappings, [key]: value } });
  }

  function run() {
    setDisplay(simulateWorkflow(config, sub));
    setGraded(false);
    setEventIdx(0);
    setRunKey((k) => k + 1);
  }
  async function submit() {
    const res = await onSubmit(sub);
    if (res?.outcome.display) {
      setDisplay(res.outcome.display as WorkflowDisplay);
      setGraded(true);
      setEventIdx(0);
      setRunKey((k) => k + 1);
    }
  }
  function exportN8n() {
    const json = JSON.stringify(toN8n(config, sub, challenge.title), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${challenge.slug}-n8n.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const runs = useMemo(() => display?.runs ?? [], [display]);
  const current: WfEventRun | undefined = runs[eventIdx];
  const shown = useStagger(current?.log.length ?? 0, runKey + eventIdx * 1000);
  const errorStep = current?.error?.stepId;

  // Mock apps fill up from every event that ran.
  const fired = useMemo(() => runs.flatMap((r) => r.fired.map((f) => ({ ...f, event: r.hidden ? "Hidden event" : r.title }))), [runs]);
  const sheetRows = fired.filter((f) => f.target === "sheet");
  const slackMsgs = fired.filter((f) => f.target === "slack");
  const emails = fired.filter((f) => f.target === "email");

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      {/* ---------- builder ---------- */}
      <div className="flex min-w-0 flex-col gap-4">
        <div className="v2-soft p-4">
          <div className="v2-kicker">The job</div>
          <p className="mt-1 text-[15px] font-semibold leading-snug">{config.goal}</p>
        </div>

        <ol className="flex flex-col gap-3" aria-label="Your workflow">
          <li className="v2-card v2-card-sm v2-fill flex items-center gap-3" style={{ ["--fill" as string]: APP_COLOR[config.trigger.app] }}>
            <span className="v2-tag v2-tag-plain">Trigger</span>
            <div className="min-w-0">
              <div className="font-extrabold">{config.trigger.label}</div>
              <div className="v2-muted text-sm font-semibold">Gives you: {(config.trigger.outputs ?? []).join(", ")}</div>
            </div>
          </li>

          {sub.steps.map((use, i) => {
            const def = defOf(use.id);
            if (!def) return null;
            const fields = availableFields(config, sub.steps, i);
            const broken = errorStep === def.id;
            return (
              <li
                key={use.id}
                className={`v2-card v2-card-sm ${broken ? "v2-shake" : ""}`}
                style={broken ? { outline: "3px solid var(--bad)", outlineOffset: 2 } : undefined}
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black" style={{ background: APP_COLOR[def.app], color: "var(--on-color)", border: "2px solid var(--line)" }}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold">{def.label}</div>
                    <div className="v2-muted text-sm font-semibold">{def.desc}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <IconBtn label={`Move ${def.label} up`} onClick={() => move(i, -1)} d="M12 19V5M5 12l7-7 7 7" />
                    <IconBtn label={`Move ${def.label} down`} onClick={() => move(i, 1)} d="M12 5v14M5 12l7 7 7-7" />
                    <IconBtn label={`Remove ${def.label}`} onClick={() => remove(i)} d="M6 6l12 12M18 6L6 18" />
                  </div>
                </div>

                {def.kind === "ai" && (
                  <p className="v2-small v2-muted mt-2">Adds: {(def.outputs ?? []).map((o) => `${def.id}.${o}`).join(", ")}</p>
                )}

                {def.kind === "filter" && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-[1.3fr_1fr_1fr]">
                    <label className="v2-small flex flex-col gap-1">
                      Check
                      <select className="v2-input !py-2.5 !text-[15px]" value={use.condition?.field ?? ""} onChange={(e) => patchStep(i, { condition: { op: "equals", ...use.condition, field: e.target.value } })}>
                        <option value="">Pick a field</option>
                        {fields.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                    <label className="v2-small flex flex-col gap-1">
                      Rule
                      <select className="v2-input !py-2.5 !text-[15px]" value={use.condition?.op ?? "equals"} onChange={(e) => patchStep(i, { condition: { field: "", ...use.condition, op: e.target.value as FilterOp } })}>
                        {OPS.map((o) => (
                          <option key={o.id} value={o.id}>{o.label}</option>
                        ))}
                      </select>
                    </label>
                    {use.condition?.op !== "is_empty" && use.condition?.op !== "not_empty" && (
                      <label className="v2-small flex flex-col gap-1">
                        Value
                        <input className="v2-input !py-2.5 !text-[15px]" value={use.condition?.value ?? ""} placeholder="e.g. yes" onChange={(e) => patchStep(i, { condition: { field: "", op: "equals", ...use.condition, value: e.target.value } })} />
                      </label>
                    )}
                  </div>
                )}

                {def.kind === "action" && (
                  <div className="mt-3 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`When does ${def.label} run`}>
                      <span className="v2-small">Runs</span>
                      {(["always", "yes", "no"] as const).map((w) => (
                        <button key={w} type="button" className="v2-chip !min-h-[40px] !py-1.5 !text-sm" aria-pressed={(use.when ?? "always") === w} onClick={() => patchStep(i, { when: w })}>
                          {w === "always" ? "Always" : w === "yes" ? "If filter says yes" : "If filter says no"}
                        </button>
                      ))}
                    </div>
                    {(def.inputs ?? []).map((inp) => (
                      <label key={inp.key} className="v2-small grid items-center gap-1 sm:grid-cols-[110px_1fr]">
                        <span>
                          {inp.label}
                          {inp.required ? "" : " (optional)"}
                        </span>
                        <select className="v2-input !py-2.5 !text-[15px]" value={sub.mappings[`${def.id}.${inp.key}`] ?? ""} onChange={(e) => setMapping(`${def.id}.${inp.key}`, e.target.value)}>
                          <option value="">Not mapped</option>
                          {fields.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <div>
          <div className="v2-kicker mb-2">Add a step</div>
          <div className="flex flex-wrap gap-2">
            {config.palette.map((p) => (
              <button key={p.id} type="button" className="v2-chip" disabled={used.has(p.id)} style={used.has(p.id) ? { opacity: 0.45 } : undefined} onClick={() => addStep(p)}>
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: APP_COLOR[p.app], border: "1.5px solid var(--line)" }} aria-hidden />
                {p.label}
              </button>
            ))}
          </div>
          {!blind && sub.steps.length === 0 && <p className="v2-small v2-muted mt-3">Tip: {config.hints[0]}</p>}
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" className="v2-btn" onClick={run} disabled={sub.steps.length === 0}>
            Run on sample events
          </button>
          <button type="button" className="v2-btn v2-btn-primary" onClick={submit} disabled={busy || sub.steps.length === 0}>
            {busy ? "Checking…" : "Submit for grading"}
          </button>
          <button type="button" className="v2-btn v2-btn-sm self-center" onClick={exportN8n} disabled={sub.steps.length === 0}>
            Export to n8n
          </button>
        </div>
      </div>

      {/* ---------- live preview ---------- */}
      <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <div className="v2-card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="v2-h3">Run log</h3>
            {graded && <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-yellow)" }}>Graded, incl. hidden</span>}
          </div>
          {!current ? (
            <p className="v2-muted mt-3 text-[15px] font-semibold">Build your steps, then press Run. Each sample event goes through your workflow here.</p>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Events">
                {runs.map((r, i) => (
                  <button key={r.eventId} type="button" className="v2-chip !min-h-[40px] !py-1.5 !text-sm" aria-pressed={i === eventIdx} onClick={() => setEventIdx(i)}>
                    <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.error ? "var(--bad)" : "var(--good)" }} />
                    {r.hidden ? "Hidden event" : r.title}
                  </button>
                ))}
              </div>
              <ol className="mt-4 flex flex-col gap-2" aria-live="polite">
                {current.log.slice(0, shown).map((l, i) => (
                  <li key={i} className="v2-check v2-pop-in" data-pass={l.status === "error" ? "false" : l.status === "ok" ? "true" : undefined}>
                    <span className="v2-dot" aria-hidden>{l.status === "error" ? "!" : l.status === "skip" ? "–" : "✓"}</span>
                    <span className="min-w-0 break-words">{l.text}</span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          <MockApp title="Sheet" color="var(--c-green)" empty="No rows yet">
            {sheetRows.map((f, i) => (
              <div key={i} className="v2-pop-in rounded-xl px-2.5 py-2 text-sm font-semibold" style={{ background: "var(--surface-2)" }}>
                {Object.values(f.values).filter(Boolean).join(" · ") || "(empty row)"}
              </div>
            ))}
          </MockApp>
          <MockApp title="Slack" color="var(--c-pink)" empty="No messages yet">
            {slackMsgs.map((f, i) => (
              <div key={i} className="v2-pop-in rounded-xl px-2.5 py-2 text-sm font-semibold" style={{ background: "var(--surface-2)" }}>
                <span className="v2-muted">{f.label.replace("Post to ", "")}</span>
                <br />
                {f.values.message}
              </div>
            ))}
          </MockApp>
          <MockApp title="Email" color="var(--c-orange)" empty="Nothing sent">
            {emails.map((f, i) => (
              <div key={i} className="v2-pop-in rounded-xl px-2.5 py-2 text-sm font-semibold" style={{ background: "var(--surface-2)" }}>
                <span className="v2-muted">To {f.values.to}</span>
                {f.values.body && (
                  <>
                    <br />
                    {f.values.body}
                  </>
                )}
              </div>
            ))}
          </MockApp>
        </div>
      </div>
    </div>
  );
}

function MockApp({ title, color, empty, children }: { title: string; color: string; empty: string; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children : [children];
  const has = items.flat().filter(Boolean).length > 0;
  return (
    <section className="v2-card v2-card-sm min-w-0" aria-label={`Mock ${title}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-block h-3 w-3 rounded-full" style={{ background: color, border: "1.5px solid var(--line)" }} aria-hidden />
        <span className="font-extrabold">{title}</span>
      </div>
      <div className="flex flex-col gap-2 break-words">{has ? children : <span className="v2-muted text-sm font-semibold">{empty}</span>}</div>
    </section>
  );
}

function IconBtn({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-full" style={{ background: "var(--surface-2)" }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
}
