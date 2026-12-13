"use client";

import type { WfStepDef, WfStepUse, WorkflowLabConfig } from "@/lib/v2/workflow";
import { AppIcon, SimPill } from "../AppWindow";
import { OPS, PICKER_GROUPS, WF_APP, kindLabel } from "./meta";

export type NodeStatus = { status: "on" | "ok" | "skip" | "error"; text?: string };

/** The node canvas: trigger, then steps top to bottom, "+" between them. */
export function FlowCanvas({
  config,
  steps,
  mappings,
  selected,
  onSelect,
  pickerAt,
  onOpenPicker,
  onPick,
  status,
}: {
  config: WorkflowLabConfig;
  steps: WfStepUse[];
  mappings: Record<string, string>;
  selected: number | null;
  onSelect: (i: number | null) => void;
  pickerAt: number | null;
  onOpenPicker: (i: number | null) => void;
  onPick: (def: WfStepDef, at: number) => void;
  status: Record<string, NodeStatus>;
}) {
  const used = new Set(steps.map((s) => s.id));
  const defOf = (id: string) => config.palette.find((p) => p.id === id);
  const trig = status[config.trigger.id];

  return (
    <div className="sim-canvas flex flex-col items-center px-3 py-6 sm:px-6">
      <Node
        def={config.trigger}
        subtitle={`Gives: ${(config.trigger.outputs ?? []).join(", ")}`}
        selected={false}
        st={trig}
      />
      {steps.map((use, i) => {
        const def = defOf(use.id);
        if (!def) return null;
        return (
          <div key={use.id} className="flex w-full flex-col items-center">
            <Connector index={i} open={pickerAt === i} onOpen={onOpenPicker} branch={def.kind === "action" ? use.when : undefined} />
            {pickerAt === i && <Picker config={config} used={used} onPick={(d) => onPick(d, i)} onClose={() => onOpenPicker(null)} />}
            <Node
              def={def}
              subtitle={summary(def, use, mappings)}
              warn={needsSetup(def, use, mappings)}
              selected={selected === i}
              onClick={() => onSelect(selected === i ? null : i)}
              st={status[def.id]}
            />
          </div>
        );
      })}
      <Connector index={steps.length} open={pickerAt === steps.length} onOpen={onOpenPicker} last />
      {pickerAt === steps.length && (
        <Picker config={config} used={used} onPick={(d) => onPick(d, steps.length)} onClose={() => onOpenPicker(null)} />
      )}
    </div>
  );
}

function summary(def: WfStepDef, use: WfStepUse, mappings: Record<string, string>): string {
  if (def.kind === "ai") return `Adds: ${(def.outputs ?? []).join(", ")}`;
  if (def.kind === "filter") {
    const c = use.condition;
    if (!c?.field) return "Set a condition";
    const op = OPS.find((o) => o.id === c.op)?.label ?? c.op;
    return `${c.field.split(".")[1]} ${op}${c.op === "is_empty" || c.op === "not_empty" ? "" : ` "${c.value ?? ""}"`}`;
  }
  const first = (def.inputs ?? []).find((inp) => mappings[`${def.id}.${inp.key}`]);
  const where = def.place ? `${def.place} · ` : "";
  return first ? `${where}${first.label} ← ${mappings[`${def.id}.${first.key}`].split(".")[1]}${(def.inputs ?? []).length > 1 ? " …" : ""}` : `${where}Map the fields`;
}

function needsSetup(def: WfStepDef, use: WfStepUse, mappings: Record<string, string>): boolean {
  if (def.kind === "filter") return !use.condition?.field;
  if (def.kind === "action") return (def.inputs ?? []).some((inp) => inp.required && !mappings[`${def.id}.${inp.key}`]);
  return false;
}

function Node({
  def,
  subtitle,
  selected,
  onClick,
  st,
  badge,
  warn,
}: {
  def: WfStepDef;
  subtitle: string;
  selected: boolean;
  onClick?: () => void;
  st?: NodeStatus;
  badge?: React.ReactNode;
  warn?: boolean;
}) {
  const state = st?.status === "on" ? " is-on" : st?.status === "ok" ? " is-ok" : st?.status === "error" ? " is-fail" : selected ? " is-on" : "";
  const inner = (
    <>
      <AppIcon app={WF_APP[def.app]} size={34} />
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>{kindLabel(def)}</span>
          {warn && !st && <SimPill tone="bad">Needs setup</SimPill>}
          {badge}
        </span>
        <span className="block truncate font-semibold">{def.label}</span>
        <span className="block truncate text-[12.5px]" style={{ color: "var(--muted)" }}>{subtitle}</span>
        {st?.text && (
          <span
            className="mt-1.5 block rounded-md px-2 py-1 text-[12.5px] leading-snug"
            style={{
              background: st.status === "error" ? "var(--bad-bg)" : st.status === "skip" ? "var(--surface-2)" : "var(--good-bg)",
              color: st.status === "error" ? "var(--bad)" : st.status === "skip" ? "var(--muted)" : "var(--good)",
            }}
          >
            {st.text}
          </span>
        )}
      </span>
      {st && (
        <span
          className="grid h-6 w-6 shrink-0 place-items-center self-start rounded-full text-[12px] font-bold"
          aria-hidden
          style={{
            background: st.status === "error" ? "var(--bad)" : st.status === "skip" ? "var(--surface-2)" : st.status === "on" ? "var(--accent-ink)" : "var(--good)",
            color: st.status === "skip" ? "var(--muted)" : "var(--surface)",
          }}
        >
          {st.status === "error" ? "!" : st.status === "skip" ? "–" : st.status === "on" ? "•" : "✓"}
        </span>
      )}
    </>
  );
  const cls = `sim-node w-full max-w-[420px]${state}`;
  if (!onClick) return <div className={cls} style={{ transition: "border-color .2s, box-shadow .2s" }}>{inner}</div>;
  return (
    <button type="button" className={cls} onClick={onClick} aria-pressed={selected} style={{ transition: "border-color .2s, box-shadow .2s", cursor: "pointer" }}>
      {inner}
    </button>
  );
}

function Connector({
  index,
  open,
  onOpen,
  branch,
  last,
}: {
  index: number;
  open: boolean;
  onOpen: (i: number | null) => void;
  branch?: "always" | "yes" | "no";
  last?: boolean;
}) {
  return (
    <div className="flex flex-col items-center" style={{ height: last ? 56 : 52 }}>
      <span className="w-px flex-1" style={{ background: "var(--line-strong)" }} />
      <button
        type="button"
        onClick={() => onOpen(open ? null : index)}
        aria-label={last ? "Add a step at the end" : `Add a step here (before step ${index + 1})`}
        aria-expanded={open}
        className="grid h-7 w-7 place-items-center rounded-full text-[16px] leading-none"
        style={{
          background: open ? "var(--ink)" : "var(--surface)",
          color: open ? "var(--bg)" : "var(--ink)",
          border: "1px solid var(--line-strong)",
          boxShadow: "0 1px 2px rgba(0,0,0,.08)",
        }}
      >
        {open ? "×" : "+"}
      </button>
      {!last && (
        <span className="relative w-px flex-1" style={{ background: "var(--line-strong)" }}>
          {branch && branch !== "always" && (
            <span
              className="absolute left-2 top-1/2 -translate-y-1/2 whitespace-nowrap rounded px-1.5 text-[10.5px] font-semibold uppercase"
              style={{ background: branch === "yes" ? "var(--good-bg)" : "var(--bad-bg)", color: branch === "yes" ? "var(--good)" : "var(--bad)" }}
            >
              if {branch}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function Picker({
  config,
  used,
  onPick,
  onClose,
}: {
  config: WorkflowLabConfig;
  used: Set<string>;
  onPick: (d: WfStepDef) => void;
  onClose: () => void;
}) {
  const groups = PICKER_GROUPS.map((g) => ({ ...g, items: config.palette.filter((p) => g.apps.includes(p.app)) })).filter((g) => g.items.length);
  return (
    <div
      className="v2-pop-in my-2 w-full max-w-[420px] rounded-xl p-2"
      style={{ background: "var(--surface)", border: "1px solid var(--line-strong)", boxShadow: "0 18px 40px -20px rgba(0,0,0,.35)" }}
      role="dialog"
      aria-label="Add a step"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="px-2 pb-1 pt-1 text-[12px] font-semibold" style={{ color: "var(--muted)" }}>Add a step</div>
      {groups.map((g) => (
        <div key={g.name} className="mt-1">
          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>{g.name}</div>
          {g.items.map((p) => (
            <button
              key={p.id}
              type="button"
              className="sim-row"
              disabled={used.has(p.id)}
              onClick={() => onPick(p)}
              style={used.has(p.id) ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
            >
              <AppIcon app={WF_APP[p.app]} size={26} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{p.label}</span>
                <span className="block truncate text-[12.5px]" style={{ color: "var(--muted)" }}>{used.has(p.id) ? "Already in your flow" : p.desc}</span>
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
