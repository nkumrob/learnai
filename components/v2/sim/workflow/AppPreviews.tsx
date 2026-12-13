"use client";

import type { ReactNode } from "react";
import type { WfEvent, WfEventRun, WfFire, WfStepDef, WorkflowLabConfig } from "@/lib/v2/workflow";
import { AppIcon, AppWindow, Avatar, SheetGrid, SimPill, SimRow } from "../AppWindow";
import { WF_APP } from "./meta";

export interface ShownFire extends WfFire {
  eventId: string;
  eventTitle: string;
  /** Inputs whose value doesn't match what the event expected. */
  wrong: Record<string, string>;
  /** Fired, but this event shouldn't have reached this step. */
  unexpected: boolean;
  fresh: boolean;
}

export interface Missing {
  stepId: string;
  eventId: string;
  eventTitle: string;
}

function expectText(m: { equals?: string; contains?: string; nonEmpty?: boolean }): string {
  if (m.equals !== undefined) return `Expected "${m.equals}"`;
  if (m.contains !== undefined) return `Should contain "${m.contains}"`;
  return "Shouldn't be empty";
}

function okValue(v: string, m: { equals?: string; contains?: string; nonEmpty?: boolean }): boolean {
  const s = (v ?? "").trim();
  if (m.nonEmpty && !s) return false;
  if (m.equals !== undefined && s !== m.equals) return false;
  if (m.contains !== undefined && !s.toLowerCase().includes(m.contains.toLowerCase())) return false;
  return true;
}

/** Compare what fired against what each finished event expected. */
export function analyse(
  config: WorkflowLabConfig,
  runs: { run: WfEventRun; fired: WfFire[]; finished: boolean; fresh: boolean }[],
): { fires: ShownFire[]; missing: Missing[] } {
  const fires: ShownFire[] = [];
  const missing: Missing[] = [];
  for (const { run, fired, finished, fresh } of runs) {
    const ev: WfEvent | undefined = config.events.find((e) => e.id === run.eventId);
    const title = run.hidden ? "Hidden test" : run.title;
    for (const f of fired) {
      const wrong: Record<string, string> = {};
      const expected = ev?.expectFire.includes(f.stepId) ?? true;
      if (ev?.expectValues) {
        for (const [key, m] of Object.entries(ev.expectValues)) {
          const [sid, inp] = key.split(".");
          if (sid === f.stepId && !okValue(f.values[inp], m)) wrong[inp] = expectText(m);
        }
      }
      fires.push({ ...f, eventId: run.eventId, eventTitle: title, wrong, unexpected: !expected, fresh });
    }
    if (finished && ev) {
      for (const sid of ev.expectFire) {
        if (!fired.some((f) => f.stepId === sid)) missing.push({ stepId: sid, eventId: run.eventId, eventTitle: title });
      }
    }
  }
  return { fires, missing };
}

export function TriggerApp({
  config,
  runs,
  selected,
  onSelect,
  states,
}: {
  config: WorkflowLabConfig;
  runs: WfEventRun[];
  selected: string | null;
  onSelect: (id: string) => void;
  states: Record<string, "idle" | "busy" | "ok" | "bad">;
}) {
  const t = config.trigger;
  const visible = config.events.filter((e) => !e.hidden);
  const hiddenRuns = runs.filter((r) => r.hidden);
  const rows: { id: string; title: string; data: Record<string, string>; hidden: boolean }[] = [
    ...visible.map((e) => ({ id: e.id, title: e.title, data: e.data, hidden: false })),
    ...hiddenRuns.map((r) => ({ id: r.eventId, title: "Hidden test", data: {}, hidden: true })),
  ];
  const isMail = t.app === "inbox";
  return (
    <AppWindow app={WF_APP[t.app]} title={isMail ? `Inbox · ${t.place ?? ""}` : `${t.place ?? "Form"} · Responses`}>
      <div className="p-1.5">
        {rows.map((r) => {
          const st = states[r.id] ?? "idle";
          const who = isMail ? (r.data.from ?? "").split("<")[0].trim() : (r.data.name ?? "").trim();
          return (
            <SimRow key={r.id} active={selected === r.id} unread={st === "idle"} onClick={() => onSelect(r.id)}>
              {r.hidden ? <AppIcon app="flow" size={28} /> : <Avatar name={who || r.title} />}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate">{r.hidden ? "Hidden test event" : who || r.title}</span>
                </span>
                <span className="block truncate text-[12.5px] font-normal" style={{ color: "var(--muted)" }}>
                  {r.hidden
                    ? "Checked when you submit"
                    : isMail
                      ? `${r.data.subject} · ${r.data.body}`
                      : Object.entries(r.data)
                          .filter(([k]) => k !== "name")
                          .map(([, v]) => v.trim() || "(blank)")
                          .join(" · ")}
                </span>
              </span>
              {st === "busy" && <SimPill tone="busy">Running</SimPill>}
              {st === "ok" && <SimPill tone="good">Handled</SimPill>}
              {st === "bad" && <SimPill tone="bad">Problem</SimPill>}
            </SimRow>
          );
        })}
      </div>
    </AppWindow>
  );
}

function Flag({ children }: { children: ReactNode }) {
  return (
    <span className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] font-semibold" style={{ background: "var(--bad-bg)", color: "var(--bad)" }}>
      {children}
    </span>
  );
}

function MissingNote({ items }: { items: Missing[] }) {
  if (!items.length) return null;
  return (
    <div className="space-y-1 px-3 py-2" style={{ borderTop: "1px dashed var(--bad)" }}>
      {items.map((m, i) => (
        <div key={i} className="text-[12.5px] font-semibold" style={{ color: "var(--bad)" }}>
          Missing: nothing arrived here for &ldquo;{m.eventTitle}&rdquo;
        </div>
      ))}
    </div>
  );
}

const EMPTY = "Nothing here yet. Press Run to send the sample events through.";

export function OutputApp({ def, fires, missing, ran }: { def: WfStepDef; fires: ShownFire[]; missing: Missing[]; ran?: boolean }) {
  const mine = fires.filter((f) => f.stepId === def.id);
  const miss = missing.filter((m) => m.stepId === def.id);
  const app = WF_APP[def.app];
  const empty = !mine.length && !miss.length;

  if (def.app === "sheet") {
    const inputs = def.inputs ?? [];
    const rows = mine.map((f) =>
      inputs.map((inp) => {
        const v = f.values[inp.key] ?? "";
        const bad = f.wrong[inp.key] || (f.unexpected ? "This row shouldn't be here" : "");
        return bad ? (
          <span title={bad} style={{ color: "var(--bad)", background: "var(--bad-bg)", padding: "1px 4px", borderRadius: 4 }}>
            {v || "(empty)"}
          </span>
        ) : (
          v
        );
      }),
    );
    const fresh = mine.map((f, i) => (f.fresh ? i : -1)).filter((i) => i >= 0);
    const notes = mine.flatMap((f) => [
      ...Object.values(f.wrong).map((w) => `${f.eventTitle}: ${w}`),
      ...(f.unexpected ? [`${f.eventTitle}: this row shouldn't be here`] : []),
    ]);
    return (
      <AppWindow app={app} title={def.place ?? def.label} toolbar={<span style={{ color: "var(--muted)" }}>fx</span>}>
        <SheetGrid columns={inputs.map((i) => i.label)} rows={rows} highlight={fresh} emptyRows={Math.max(1, 3 - rows.length)} />
        {notes.length > 0 && (
          <div className="space-y-0.5 px-3 py-2">
            {notes.map((n, i) => (
              <div key={i} className="text-[12.5px] font-semibold" style={{ color: "var(--bad)" }}>{n}</div>
            ))}
          </div>
        )}
        <MissingNote items={miss} />
      </AppWindow>
    );
  }

  if (def.app === "slack") {
    return (
      <AppWindow app={app} title={def.place ?? def.label}>
        <div className="space-y-3 p-3">
          {empty && <p className="text-[13px]" style={{ color: "var(--muted)" }}>{ran ? "Nothing arrived here on this run." : EMPTY}</p>}
          {mine.map((f, i) => (
            <div key={i} className={`flex gap-2.5 ${f.fresh ? "v2-pop-in" : ""}`}>
              <AppIcon app="flow" size={30} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-[13px]">
                  <span className="font-semibold">Flow bot</span>
                  <span style={{ color: "var(--muted)" }}>via {f.eventTitle}</span>
                </div>
                <div
                  className="mt-0.5 break-words text-[14px]"
                  style={f.unexpected || Object.keys(f.wrong).length ? { color: "var(--bad)" } : undefined}
                >
                  {f.values.message || "(empty message)"}
                </div>
                {f.unexpected && <Flag>Shouldn&apos;t have been posted</Flag>}
                {Object.values(f.wrong).map((w, j) => (
                  <Flag key={j}>{w}</Flag>
                ))}
              </div>
            </div>
          ))}
        </div>
        <MissingNote items={miss} />
      </AppWindow>
    );
  }

  if (def.app === "email") {
    return (
      <AppWindow app={app} title={def.place ?? "Outbox"}>
        <div className="p-1.5">
          {empty && <p className="p-2 text-[13px]" style={{ color: "var(--muted)" }}>{ran ? "Nothing arrived here on this run." : EMPTY}</p>}
          {mine.map((f, i) => (
            <SimRow as="div" key={i}>
              <Avatar name={f.values.to || "?"} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">To: {f.values.to || "(no address)"}</span>
                <span className="block truncate text-[12.5px]" style={{ color: "var(--muted)" }}>
                  {f.values.body || (f.values.name ? `Welcome aboard, ${f.values.name}!` : "(no body)")}
                </span>
                {f.unexpected && <Flag>Shouldn&apos;t have been sent</Flag>}
                {Object.entries(f.wrong).map(([k, w]) => (
                  <Flag key={k}>{k}: {w}</Flag>
                ))}
              </span>
              <SimPill tone={f.unexpected ? "bad" : "good"}>Sent</SimPill>
            </SimRow>
          ))}
        </div>
        <MissingNote items={miss} />
      </AppWindow>
    );
  }

  if (def.app === "crm") {
    return (
      <AppWindow app={app} title={def.place ?? "Clients"}>
        <div className="p-1.5">
          {empty && <p className="p-2 text-[13px]" style={{ color: "var(--muted)" }}>{ran ? "Nothing arrived here on this run." : EMPTY}</p>}
          {mine.map((f, i) => (
            <SimRow as="div" key={i}>
              <Avatar name={f.values.name || "?"} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold" style={f.wrong.name ? { color: "var(--bad)" } : undefined}>{f.values.name || "(no name)"}</span>
                <span className="block truncate text-[12.5px]" style={{ color: f.wrong.company || f.wrong.email ? "var(--bad)" : "var(--muted)" }}>
                  {[f.values.company, f.values.email].filter(Boolean).join(" · ")}
                </span>
                {f.unexpected && <Flag>Shouldn&apos;t have been added</Flag>}
                {Object.entries(f.wrong).map(([k, w]) => (
                  <Flag key={k}>{k}: {w}</Flag>
                ))}
              </span>
              {f.values.plan && <SimPill>{f.values.plan}</SimPill>}
            </SimRow>
          ))}
        </div>
        <MissingNote items={miss} />
      </AppWindow>
    );
  }

  if (def.app === "calendar") {
    return (
      <AppWindow app={app} title={def.place ?? "Calendar"}>
        <div className="space-y-2 p-3">
          {empty && <p className="text-[13px]" style={{ color: "var(--muted)" }}>{ran ? "Nothing arrived here on this run." : EMPTY}</p>}
          {mine.map((f, i) => {
            const [dow, date] = (f.values.date ?? "").split(",").map((s) => s.trim());
            return (
              <div key={i} className={`flex gap-3 ${f.fresh ? "v2-pop-in" : ""}`}>
                <div className="w-14 shrink-0 rounded-lg py-1.5 text-center" style={{ background: "var(--surface-2)" }}>
                  <div className="text-[10.5px] font-semibold uppercase" style={{ color: "#d0423a" }}>{(dow || "—").slice(0, 3)}</div>
                  <div className="text-[13px] font-semibold">{date || f.values.date || "?"}</div>
                </div>
                <div
                  className="min-w-0 flex-1 rounded-lg px-3 py-2"
                  style={{ borderLeft: "3px solid #d0423a", background: "color-mix(in srgb, #d0423a 8%, transparent)" }}
                >
                  <div className="truncate text-[13.5px] font-semibold">Kickoff: {f.values.title || "(untitled)"}</div>
                  <div className="truncate text-[12.5px]" style={{ color: "var(--muted)" }}>10:00 – 10:30 · {f.values.guest || "no guest"}</div>
                  {f.unexpected && <Flag>Shouldn&apos;t have been booked</Flag>}
                  {Object.entries(f.wrong).map(([k, w]) => (
                    <Flag key={k}>{k}: {w}</Flag>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <MissingNote items={miss} />
      </AppWindow>
    );
  }

  return null;
}
