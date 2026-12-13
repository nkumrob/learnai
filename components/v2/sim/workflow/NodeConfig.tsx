"use client";

import { availableFields, runAi, type FilterOp, type WfStepUse, type WorkflowLabConfig } from "@/lib/v2/workflow";
import { AppIcon } from "../AppWindow";
import { OPS, WF_APP, fieldLabel, kindLabel } from "./meta";

/** Settings panel for the selected node: mappings, conditions, branch. */
export function NodeConfig({
  config,
  steps,
  mappings,
  index,
  onPatch,
  onMap,
  onMove,
  onRemove,
  onClose,
}: {
  config: WorkflowLabConfig;
  steps: WfStepUse[];
  mappings: Record<string, string>;
  index: number;
  onPatch: (patch: Partial<WfStepUse>) => void;
  onMap: (key: string, value: string) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const use = steps[index];
  const def = config.palette.find((p) => p.id === use?.id);
  if (!use || !def) return null;
  const fields = availableFields(config, steps, index);
  const label = (t: string) => fieldLabel(t, config.palette, config.trigger);

  // Sample values from the first sample event, so mappings feel concrete.
  const sample = config.events.find((e) => !e.hidden);
  const ctx: Record<string, Record<string, string>> = sample ? { [config.trigger.id]: sample.data } : {};
  if (sample) {
    for (let i = 0; i <= index; i++) {
      const d = config.palette.find((p) => p.id === steps[i]?.id);
      if (d?.kind === "ai" && d.fn) ctx[d.id] = runAi(d.fn, sample.data);
    }
  }
  const valueOf = (token: string) => {
    const [s, f] = token.split(".");
    return ctx[s]?.[f];
  };

  return (
    <div className="flex h-full flex-col" aria-label={`Settings for ${def.label}`}>
      <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: "var(--line)" }}>
        <AppIcon app={WF_APP[def.app]} size={30} />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>{kindLabel(def)} · step {index + 1}</div>
          <div className="truncate font-semibold">{def.label}</div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close settings" className="grid h-9 w-9 place-items-center rounded-full" style={{ background: "var(--surface-2)" }}>
          ×
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-[14px]">
        <p style={{ color: "var(--muted)" }}>{def.desc}</p>

        {def.kind === "ai" && (
          <div className="space-y-2">
            <div className="text-[12px] font-semibold" style={{ color: "var(--muted)" }}>Output on &ldquo;{sample?.title}&rdquo;</div>
            <div className="sim-sheet rounded-lg" style={{ border: "1px solid var(--line)" }}>
              {(def.outputs ?? []).map((o) => (
                <div key={o} className="flex gap-3 px-3 py-1.5" style={{ borderBottom: "1px solid var(--line)" }}>
                  <span className="w-24 shrink-0" style={{ color: "var(--muted)" }}>{o}</span>
                  <span className="min-w-0 truncate">{ctx[def.id]?.[o] || "—"}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {def.kind === "filter" && (
          <div className="space-y-3">
            <Field label="Only continue when">
              <select className="v2-input !py-2 !text-[14px]" value={use.condition?.field ?? ""} onChange={(e) => onPatch({ condition: { op: "equals", ...use.condition, field: e.target.value } })}>
                <option value="">Pick a field</option>
                {fields.map((f) => (
                  <option key={f} value={f}>{label(f)}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Rule">
                <select className="v2-input !py-2 !text-[14px]" value={use.condition?.op ?? "equals"} onChange={(e) => onPatch({ condition: { field: "", ...use.condition, op: e.target.value as FilterOp } })}>
                  {OPS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </Field>
              {use.condition?.op !== "is_empty" && use.condition?.op !== "not_empty" && (
                <Field label="Value">
                  <input className="v2-input !py-2 !text-[14px]" value={use.condition?.value ?? ""} placeholder="e.g. yes" onChange={(e) => onPatch({ condition: { field: "", op: "equals", ...use.condition, value: e.target.value } })} />
                </Field>
              )}
            </div>
            {use.condition?.field && valueOf(use.condition.field) !== undefined && (
              <p className="text-[12.5px]" style={{ color: "var(--muted)" }}>
                On &ldquo;{sample?.title}&rdquo; this field is <b style={{ color: "var(--ink)" }}>&ldquo;{valueOf(use.condition.field)}&rdquo;</b>.
              </p>
            )}
            <p className="text-[12.5px]" style={{ color: "var(--muted)" }}>Then open each action below and choose whether it runs on yes or no.</p>
          </div>
        )}

        {def.kind === "action" && (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-[12px] font-semibold" style={{ color: "var(--muted)" }}>Runs</div>
              <div className="grid grid-cols-3 gap-1 rounded-lg p-1" style={{ background: "var(--surface-2)" }} role="group" aria-label={`When ${def.label} runs`}>
                {(["always", "yes", "no"] as const).map((w) => {
                  const on = (use.when ?? "always") === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onPatch({ when: w })}
                      className="min-h-[38px] rounded-md px-2 text-[13px] font-semibold"
                      style={on ? { background: "var(--surface)", boxShadow: "0 1px 2px rgba(0,0,0,.1)" } : { color: "var(--muted)" }}
                    >
                      {w === "always" ? "Always" : w === "yes" ? "If yes" : "If no"}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[12px] font-semibold" style={{ color: "var(--muted)" }}>Fields{def.place ? ` in ${def.place}` : ""}</div>
              <div className="space-y-2.5">
                {(def.inputs ?? []).map((inp) => {
                  const key = `${def.id}.${inp.key}`;
                  const v = mappings[key] ? valueOf(mappings[key]) : undefined;
                  return (
                    <label key={inp.key} className="block">
                      <span className="mb-1 flex items-center justify-between text-[13px] font-semibold">
                        <span>
                          {inp.label}
                          {!inp.required && <span style={{ color: "var(--muted)", fontWeight: 500 }}> · optional</span>}
                        </span>
                        {inp.required && !mappings[key] && <span className="text-[11.5px]" style={{ color: "var(--bad)" }}>required</span>}
                      </span>
                      <select className="v2-input !py-2 !text-[14px]" value={mappings[key] ?? ""} onChange={(e) => onMap(key, e.target.value)}>
                        <option value="">Not mapped</option>
                        {fields.map((f) => (
                          <option key={f} value={f}>{label(f)}</option>
                        ))}
                      </select>
                      {v !== undefined && (
                        <span className="mt-1 block truncate text-[12px]" style={{ color: "var(--muted)" }}>
                          e.g. <span className="v2-mono" style={{ color: "var(--ink)" }}>{v || "(empty)"}</span>
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 border-t px-4 py-3" style={{ borderColor: "var(--line)" }}>
        <button type="button" className="v2-btn v2-btn-sm" onClick={() => onMove(-1)} disabled={index === 0}>↑ Up</button>
        <button type="button" className="v2-btn v2-btn-sm" onClick={() => onMove(1)} disabled={index === steps.length - 1}>↓ Down</button>
        <button type="button" className="v2-btn v2-btn-sm ml-auto" onClick={onRemove} style={{ color: "var(--bad)" }}>Remove</button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-semibold" style={{ color: "var(--muted)" }}>{label}</span>
      {children}
    </label>
  );
}
