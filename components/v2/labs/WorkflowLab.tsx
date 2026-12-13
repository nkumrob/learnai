"use client";

import { useEffect, useMemo, useState } from "react";
import type { LabProps } from "./types";
import {
  parseWorkflowSubmission,
  simulateWorkflow,
  toN8n,
  type WfStepDef,
  type WfStepUse,
  type WorkflowDisplay,
  type WorkflowLabConfig,
  type WorkflowSubmission,
} from "@/lib/v2/workflow";
import { AppWindow, SimPill } from "@/components/v2/sim/AppWindow";
import { FlowCanvas, type NodeStatus } from "@/components/v2/sim/workflow/FlowCanvas";
import { NodeConfig } from "@/components/v2/sim/workflow/NodeConfig";
import { OutputApp, TriggerApp, analyse } from "@/components/v2/sim/workflow/AppPreviews";

const STEP_MS = 420;
const EVENT_GAP_MS = 650;

type Play = { ev: number; n: number; done: boolean };

function prefersReduced() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function WorkflowLab({ challenge, initial, blind, onSubmit, busy }: LabProps) {
  const config = challenge.config as WorkflowLabConfig;
  const [sub, setSub] = useState<WorkflowSubmission>(() => parseWorkflowSubmission(initial ?? { steps: [], mappings: {} }));
  const [display, setDisplay] = useState<WorkflowDisplay | null>(null);
  const [graded, setGraded] = useState(false);
  const [play, setPlay] = useState<Play>({ ev: 0, n: 0, done: true });
  const [viewEvent, setViewEvent] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pickerAt, setPickerAt] = useState<number | null>(sub.steps.length === 0 ? 0 : null);

  const runs = useMemo(() => display?.runs ?? [], [display]);
  const defOf = (id: string) => config.palette.find((p) => p.id === id);

  // ---- editing ----
  function update(next: WorkflowSubmission) {
    setSub(next);
    setGraded(false);
    setDisplay(null);
    setPlay({ ev: 0, n: 0, done: true });
  }
  function insert(def: WfStepDef, at: number) {
    const use: WfStepUse = { id: def.id };
    if (def.kind === "action") use.when = "always";
    if (def.kind === "filter") use.condition = { field: "", op: "equals", value: "" };
    const steps = [...sub.steps];
    steps.splice(at, 0, use);
    update({ ...sub, steps });
    setPickerAt(null);
    setSelected(def.kind === "ai" ? null : at);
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
    setSelected(j);
  }
  function remove(i: number) {
    const id = sub.steps[i].id;
    const mappings = Object.fromEntries(Object.entries(sub.mappings).filter(([k]) => !k.startsWith(`${id}.`)));
    update({ steps: sub.steps.filter((_, j) => j !== i), mappings });
    setSelected(null);
  }
  function setMapping(key: string, value: string) {
    update({ ...sub, mappings: { ...sub.mappings, [key]: value } });
  }

  // ---- running ----
  function start(d: WorkflowDisplay, isGraded: boolean) {
    setDisplay(d);
    setGraded(isGraded);
    setSelected(null);
    setPickerAt(null);
    setViewEvent(null);
    setPlay(prefersReduced() ? { ev: Math.max(0, d.runs.length - 1), n: 999, done: true } : { ev: 0, n: 0, done: false });
  }
  function run() {
    start(simulateWorkflow(config, sub), false);
  }
  async function submit() {
    const res = await onSubmit(sub);
    if (res?.outcome.display) start(res.outcome.display as WorkflowDisplay, true);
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

  // Step the animation: one node at a time, then the next event.
  useEffect(() => {
    if (play.done || !runs.length) return;
    const cur = runs[play.ev];
    if (!cur) return;
    const atEnd = play.n >= cur.log.length;
    const t = setTimeout(
      () => {
        if (!atEnd) setPlay({ ...play, n: play.n + 1 });
        else if (play.ev < runs.length - 1) setPlay({ ev: play.ev + 1, n: 0, done: false });
        else setPlay({ ...play, done: true });
      },
      atEnd ? EVENT_GAP_MS : STEP_MS,
    );
    return () => clearTimeout(t);
  }, [play, runs]);

  // ---- what each event has done so far ----
  const progress = useMemo(
    () =>
      runs.map((r, i) => {
        const finished = play.done || i < play.ev;
        const n = finished ? r.log.length : i === play.ev ? play.n : 0;
        const shownLog = r.log.slice(0, n);
        const okSteps = new Set(shownLog.filter((l) => l.status === "ok").map((l) => l.stepId));
        const fired = r.fired.filter((f) => okSteps.has(f.stepId));
        return { run: r, n, shownLog, fired, finished, fresh: !play.done && i === play.ev };
      }),
    [runs, play],
  );
  const { fires, missing } = useMemo(() => analyse(config, progress), [config, progress]);

  const eventStates = useMemo(() => {
    const out: Record<string, "idle" | "busy" | "ok" | "bad"> = {};
    progress.forEach((p, i) => {
      if (!play.done && i === play.ev) out[p.run.eventId] = "busy";
      else if (p.finished) {
        const bad = Boolean(p.run.error) || fires.some((f) => f.eventId === p.run.eventId && (f.unexpected || Object.keys(f.wrong).length)) || missing.some((m) => m.eventId === p.run.eventId);
        out[p.run.eventId] = bad ? "bad" : "ok";
      }
    });
    return out;
  }, [progress, play, fires, missing]);

  // Node statuses for the event being watched.
  const watchIdx = !play.done ? play.ev : Math.max(0, runs.findIndex((r) => r.eventId === viewEvent));
  const watched = progress[watchIdx];
  const status: Record<string, NodeStatus> = {};
  if (watched) {
    for (const l of watched.shownLog) {
      const def = l.stepId === config.trigger.id ? config.trigger : defOf(l.stepId);
      const label = def?.label ?? "";
      let text = l.text.startsWith(label) ? l.text.slice(label.length).replace(/^[\s:→]+/, "") : l.text;
      if (l.stepId === config.trigger.id) text = watched.run.hidden ? "Hidden test event" : watched.run.title;
      else if (l.status === "ok" && text === "done") text = def?.place ? `Done · ${def.place}` : "Done";
      status[l.stepId] = { status: l.status, text: text.charAt(0).toUpperCase() + text.slice(1) };
    }
    if (!play.done) {
      const next = watched.run.log[watched.n];
      if (next) status[next.stepId] = { status: "on" };
    }
  }

  const actions = config.palette.filter((p) => p.kind === "action" && (sub.steps.some((s) => s.id === p.id) || fires.some((f) => f.stepId === p.id)));
  const running = Boolean(display) && !play.done;
  const statusPill = running ? (
    <SimPill tone="busy">Running</SimPill>
  ) : graded ? (
    <SimPill tone="good">Checked, incl. hidden tests</SimPill>
  ) : display ? (
    <SimPill>Test run</SimPill>
  ) : (
    <SimPill>Draft</SimPill>
  );

  return (
    <div className="space-y-4">
      <div className="v2-soft flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:gap-4">
        <div className="v2-kicker shrink-0 sm:pt-0.5">The job</div>
        <p className="text-[15px] leading-snug">{config.goal}</p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <AppWindow
          app="flow"
          title={challenge.title}
          status={statusPill}
          toolbar={
            <>
              <button type="button" className="v2-btn v2-btn-sm v2-btn-ink" onClick={run} disabled={sub.steps.length === 0 || running}>
                ▶ Test run
              </button>
              <button type="button" className="v2-btn v2-btn-sm v2-btn-primary" onClick={submit} disabled={busy || sub.steps.length === 0 || running}>
                {busy ? "Checking…" : "Submit"}
              </button>
              <button type="button" className="v2-btn v2-btn-sm ml-auto" onClick={exportN8n} disabled={sub.steps.length === 0}>
                Export (n8n JSON)
              </button>
            </>
          }
        >
          <div className="flex flex-col md:flex-row">
            <div className="min-w-0 flex-1">
              <FlowCanvas
                config={config}
                steps={sub.steps}
                mappings={sub.mappings}
                selected={selected}
                onSelect={(i) => {
                  setSelected(i);
                  setPickerAt(null);
                }}
                pickerAt={pickerAt}
                onOpenPicker={(i) => {
                  setPickerAt(i);
                  setSelected(null);
                }}
                onPick={insert}
                status={status}
              />
              {!blind && sub.steps.length === 0 && (
                <p className="px-5 pb-4 text-[13px]" style={{ color: "var(--muted)" }}>Tip: {config.hints[0]}</p>
              )}
            </div>
            {selected !== null && sub.steps[selected] && (
              <div className="border-t md:w-[300px] md:shrink-0 md:border-l md:border-t-0" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
                <NodeConfig
                  config={config}
                  steps={sub.steps}
                  mappings={sub.mappings}
                  index={selected}
                  onPatch={(p) => patchStep(selected, p)}
                  onMap={setMapping}
                  onMove={(d) => move(selected, d)}
                  onRemove={() => remove(selected)}
                  onClose={() => setSelected(null)}
                />
              </div>
            )}
          </div>
        </AppWindow>

        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-1" aria-live="polite">
          <TriggerApp
            config={config}
            runs={runs}
            selected={!play.done ? (runs[play.ev]?.eventId ?? null) : (viewEvent ?? runs[0]?.eventId ?? null)}
            onSelect={(id) => {
              if (!play.done) return;
              if (runs.some((r) => r.eventId === id)) setViewEvent(id);
            }}
            states={eventStates}
          />
          {actions.length === 0 ? (
            <div className="sim-window grid place-items-center p-6 text-center text-[13.5px]" style={{ color: "var(--muted)" }}>
              Add an action to your flow and the app it writes to shows up here.
            </div>
          ) : (
            actions.map((def) => <OutputApp key={def.id} def={def} fires={fires} missing={missing} ran={Boolean(display) && play.done} />)
          )}
        </div>
      </div>
    </div>
  );
}
