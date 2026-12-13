import type { CheckResult, GradeOutcome } from "./types";
import { starsFor } from "./types";

// Workflow Lab engine. A learner builds a pipeline: one trigger, then steps
// in order (AI steps, filters, actions). Actions run "always", or only when
// the most recent filter said "yes" / "no". Every input on an action is
// mapped to a field produced by an earlier step, e.g. Sheet.Email <-
// clean.email. The same pure engine powers the instant client "Run" and the
// server's grading, so scores can't be faked.

export type WfApp = "form" | "inbox" | "ai" | "filter" | "sheet" | "slack" | "email" | "crm" | "calendar";
export type WfKind = "trigger" | "ai" | "filter" | "action";
export type AiFn = "clean" | "classify" | "draft" | "invoice" | "onboard";

export interface WfStepDef {
  id: string;
  app: WfApp;
  kind: WfKind;
  label: string;
  /** Short line under the label in the palette. */
  desc: string;
  /** Fields this step produces (trigger + AI steps). */
  outputs?: string[];
  /** Inputs the learner maps (action steps). */
  inputs?: { key: string; label: string; required?: boolean }[];
  /** Deterministic stand-in for the AI call (AI steps). */
  fn?: AiFn;
  /** Which mock app this action writes to, for the live preview. */
  target?: string;
  /** Where it lands inside that app, e.g. "Leads" sheet, "#refunds" channel. */
  place?: string;
}

export type ValueMatch = { equals?: string; contains?: string; nonEmpty?: boolean };

export interface WfEvent {
  id: string;
  title: string;
  hidden?: boolean;
  data: Record<string, string>;
  /** Action step ids that should fire for this event (empty = nothing). */
  expectFire: string[];
  /** Expected values: "stepId.inputKey" -> match. */
  expectValues?: Record<string, ValueMatch>;
}

export interface WorkflowLabConfig {
  kind: "workflow";
  goal: string;
  trigger: WfStepDef;
  palette: WfStepDef[];
  events: WfEvent[];
  hints: string[];
  /** Step budget (not counting the trigger) for the 3-star "tight" award. */
  tightSteps: number;
}

export type FilterOp = "equals" | "not_equals" | "contains" | "is_empty" | "not_empty";

export interface WfStepUse {
  /** Palette step id. */
  id: string;
  /** For actions: run always, or only on the latest filter's yes / no. */
  when?: "always" | "yes" | "no";
  /** For filters. */
  condition?: { field: string; op: FilterOp; value?: string };
}

export interface WorkflowSubmission {
  steps: WfStepUse[];
  /** "stepId.inputKey" -> "sourceStepId.field" */
  mappings: Record<string, string>;
}

export interface WfFire {
  stepId: string;
  label: string;
  target: string;
  values: Record<string, string>;
}

export interface WfEventRun {
  eventId: string;
  title: string;
  hidden: boolean;
  log: { stepId: string; text: string; status: "ok" | "skip" | "error" }[];
  fired: WfFire[];
  error: { stepId: string; text: string } | null;
}

export interface WorkflowDisplay {
  runs: WfEventRun[];
}

// ---------- deterministic "AI" ----------

function titleCase(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|[\s-'])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function firstName(from: string): string {
  const name = from.split("<")[0].trim() || from.split("@")[0];
  return titleCase(name.split(/[\s.]/)[0] ?? "there");
}

const REVIEW_LIMIT = 2000;
const BANK_CHANGE = ["new bank", "bank details have changed", "changed our bank", "updated account", "new account number", "different account"];

function parseAmount(text: string): number | null {
  const m = text.match(/(?:\$|usd\s?)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function runAi(fn: AiFn, trigger: Record<string, string>): Record<string, string> {
  if (fn === "invoice") {
    const text = `${trigger.subject ?? ""} ${trigger.body ?? ""}`;
    const lower = text.toLowerCase();
    const amount = parseAmount(text);
    const due = text.match(/due (?:by |on )?([A-Z][a-z]+ \d{1,2})/)?.[1] ?? "";
    const invoice = text.match(/\b(INV-?\d+)\b/i)?.[1]?.toUpperCase() ?? "";
    const from = trigger.from ?? "";
    const vendor = titleCase(from.split("<")[0].trim() || from.split("@")[1]?.split(".")[0] || "");
    const bankChange = BANK_CHANGE.some((k) => lower.includes(k));
    const reason = bankChange
      ? "bank details changed"
      : amount === null
        ? "no amount found"
        : amount > REVIEW_LIMIT
          ? `over $${REVIEW_LIMIT}`
          : "";
    return { vendor, amount: amount === null ? "" : amount.toFixed(2), due, invoice, needsReview: reason ? "yes" : "no", reason };
  }
  if (fn === "onboard") {
    const email = (trigger.email ?? "").trim().toLowerCase();
    return {
      name: titleCase(trigger.name ?? ""),
      email,
      company: titleCase(trigger.company ?? ""),
      plan: titleCase(trigger.plan ?? ""),
      kickoff: (trigger.start ?? "").trim(),
      emailValid: EMAIL_RE.test(email) ? "yes" : "no",
    };
  }
  if (fn === "clean") {
    const email = (trigger.email ?? "").trim().toLowerCase();
    return {
      name: titleCase(trigger.name ?? ""),
      email,
      company: titleCase(trigger.company ?? ""),
      emailValid: EMAIL_RE.test(email) ? "yes" : "no",
    };
  }
  const text = `${trigger.subject ?? ""} ${trigger.body ?? ""}`.toLowerCase();
  if (fn === "classify") {
    const spam = ["winner", "crypto", "click here", "prize", "act now", "gift card"].some((k) => text.includes(k));
    const refund = ["refund", "money back", "charged twice", "return my"].some((k) => text.includes(k));
    const category = spam ? "spam" : refund ? "refund" : "question";
    return { category, summary: `${titleCase(category)}: ${trigger.subject ?? ""}`.trim() };
  }
  // draft
  return {
    reply: `Hi ${firstName(trigger.from ?? "")}, thanks for your message about "${trigger.subject ?? "your order"}". We're on it and will get back to you within one working day.`,
  };
}

// ---------- validation ----------

export function parseWorkflowSubmission(raw: unknown): WorkflowSubmission {
  const r = (raw ?? {}) as Partial<WorkflowSubmission>;
  const steps = Array.isArray(r.steps)
    ? r.steps.slice(0, 12).map((s) => {
        const u = (s ?? {}) as WfStepUse;
        const when = u.when === "yes" || u.when === "no" ? u.when : "always";
        const condition =
          u.condition && typeof u.condition === "object"
            ? {
                field: String(u.condition.field ?? ""),
                op: (["equals", "not_equals", "contains", "is_empty", "not_empty"] as FilterOp[]).includes(u.condition.op)
                  ? u.condition.op
                  : "equals",
                value: String(u.condition.value ?? "").slice(0, 80),
              }
            : undefined;
        return { id: String(u.id ?? ""), when, condition } as WfStepUse;
      })
    : [];
  const mappings: Record<string, string> = {};
  if (r.mappings && typeof r.mappings === "object") {
    for (const [k, v] of Object.entries(r.mappings).slice(0, 40)) mappings[String(k)] = String(v ?? "");
  }
  return { steps, mappings };
}

/** Fields available to map into a step at position `index` (0 = first step after trigger). */
export function availableFields(config: WorkflowLabConfig, steps: WfStepUse[], index: number): string[] {
  const out = (config.trigger.outputs ?? []).map((f) => `${config.trigger.id}.${f}`);
  for (let i = 0; i < index; i++) {
    const def = config.palette.find((p) => p.id === steps[i]?.id);
    if (def?.kind === "ai") for (const f of def.outputs ?? []) out.push(`${def.id}.${f}`);
  }
  return out;
}

// ---------- simulation ----------

function testCondition(value: string, op: FilterOp, target = ""): boolean {
  const v = value.trim().toLowerCase();
  const t = target.trim().toLowerCase();
  switch (op) {
    case "equals":
      return v === t;
    case "not_equals":
      return v !== t;
    case "contains":
      return t.length > 0 && v.includes(t);
    case "is_empty":
      return v.length === 0;
    case "not_empty":
      return v.length > 0;
  }
}

export function simulateWorkflow(config: WorkflowLabConfig, rawSubmission: unknown, includeHidden = false): WorkflowDisplay {
  const sub = parseWorkflowSubmission(rawSubmission);
  const events = config.events.filter((e) => includeHidden || !e.hidden);
  const runs = events.map((ev): WfEventRun => {
    const ctx: Record<string, Record<string, string>> = { [config.trigger.id]: ev.data };
    const log: WfEventRun["log"] = [{ stepId: config.trigger.id, text: `${config.trigger.label}: "${ev.title}"`, status: "ok" }];
    const fired: WfFire[] = [];
    let lastFilter: boolean | null = null;
    let error: WfEventRun["error"] = null;

    for (const use of sub.steps) {
      const def = config.palette.find((p) => p.id === use.id);
      if (!def) continue;
      if (def.kind === "ai" && def.fn) {
        ctx[def.id] = runAi(def.fn, ev.data);
        const shown = Object.entries(ctx[def.id])
          .map(([k, v]) => `${k}: ${v.length > 40 ? v.slice(0, 40) + "…" : v || "(empty)"}`)
          .join(" · ");
        log.push({ stepId: def.id, text: `${def.label} → ${shown}`, status: "ok" });
      } else if (def.kind === "filter") {
        const c = use.condition;
        if (!c || !c.field) {
          error = { stepId: def.id, text: `${def.label} has no condition set.` };
          log.push({ stepId: def.id, text: error.text, status: "error" });
          break;
        }
        const [src, field] = c.field.split(".");
        const value = ctx[src]?.[field];
        if (value === undefined) {
          error = { stepId: def.id, text: `${def.label} checks ${c.field}, which no earlier step produces.` };
          log.push({ stepId: def.id, text: error.text, status: "error" });
          break;
        }
        lastFilter = testCondition(value, c.op, c.value);
        log.push({
          stepId: def.id,
          text: `${def.label}: ${c.field} ${c.op.replace("_", " ")} ${c.value ?? ""} → ${lastFilter ? "yes" : "no"}`.replace(/\s+/g, " "),
          status: "ok",
        });
      } else if (def.kind === "action") {
        const when = use.when ?? "always";
        if (when !== "always" && lastFilter === null) {
          error = { stepId: def.id, text: `${def.label} runs on "${when}", but there's no filter before it.` };
          log.push({ stepId: def.id, text: error.text, status: "error" });
          break;
        }
        if ((when === "yes" && !lastFilter) || (when === "no" && lastFilter)) {
          log.push({ stepId: def.id, text: `${def.label}: skipped (filter said ${lastFilter ? "yes" : "no"})`, status: "skip" });
          continue;
        }
        const values: Record<string, string> = {};
        let broke = false;
        for (const inp of def.inputs ?? []) {
          const token = sub.mappings[`${def.id}.${inp.key}`] ?? "";
          const [src, field] = token.split(".");
          const v = token ? ctx[src]?.[field] : undefined;
          if (inp.required && (v === undefined || v.trim() === "")) {
            error = {
              stepId: def.id,
              text: token
                ? `${def.label}: "${inp.label}" ← ${token} is empty for this event.`
                : `${def.label}: "${inp.label}" isn't mapped to anything.`,
            };
            log.push({ stepId: def.id, text: error.text, status: "error" });
            broke = true;
            break;
          }
          values[inp.key] = v ?? "";
        }
        if (broke) break;
        fired.push({ stepId: def.id, label: def.label, target: def.target ?? def.app, values });
        log.push({ stepId: def.id, text: `${def.label}: done`, status: "ok" });
      }
    }
    return { eventId: ev.id, title: ev.title, hidden: Boolean(ev.hidden), log, fired, error };
  });
  return { runs };
}

function matches(v: string | undefined, m: ValueMatch): boolean {
  const s = (v ?? "").trim();
  if (m.nonEmpty && !s) return false;
  // equals is exact (after trimming): casing is part of clean data.
  if (m.equals !== undefined && s !== m.equals) return false;
  if (m.contains !== undefined && !s.toLowerCase().includes(m.contains.toLowerCase())) return false;
  return true;
}

export function gradeWorkflow(config: WorkflowLabConfig, submission: unknown): GradeOutcome {
  const sub = parseWorkflowSubmission(submission);
  const display = simulateWorkflow(config, sub, true);
  const checks: CheckResult[] = [];

  const usesAi = sub.steps.some((s) => config.palette.find((p) => p.id === s.id)?.kind === "ai");
  checks.push({ label: "Uses an AI step", pass: usesAi });

  for (const ev of config.events) {
    const run = display.runs.find((r) => r.eventId === ev.id)!;
    const firedIds = run.fired.map((f) => f.stepId).sort();
    const want = [...ev.expectFire].sort();
    const routeOk = !run.error && firedIds.length === want.length && firedIds.every((id, i) => id === want[i]);
    const name = ev.hidden ? "Hidden event" : ev.title;
    checks.push({
      label: `${name}: the right thing happens`,
      pass: routeOk,
      caseId: ev.id,
      hidden: ev.hidden,
      detail: run.error
        ? run.error.text
        : routeOk
          ? undefined
          : want.length === 0
            ? "Something fired that shouldn't have."
            : `Expected: ${want.map((id) => config.palette.find((p) => p.id === id)?.label ?? id).join(", ")}.`,
    });
    if (ev.expectValues && Object.keys(ev.expectValues).length) {
      const valuesOk = Object.entries(ev.expectValues).every(([key, m]) => {
        const [stepId, inputKey] = key.split(".");
        const fire = run.fired.find((f) => f.stepId === stepId);
        return fire ? matches(fire.values[inputKey], m) : false;
      });
      checks.push({ label: `${name}: the data lands cleanly`, pass: valuesOk, caseId: ev.id, hidden: ev.hidden });
    }
  }

  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);
  const hiddenAllPass = checks.filter((c) => c.hidden).every((c) => c.pass);
  const tight = sub.steps.length <= config.tightSteps;
  const stars = starsFor(score, hiddenAllPass, tight);

  const firstError = display.runs.find((r) => r.error && !r.hidden)?.error;
  const visibleFail = checks.find((c) => !c.pass && !c.hidden);
  let hint: string | undefined;
  if (!usesAi) hint = config.hints[0];
  else if (firstError) hint = `Look at the red step: ${firstError.text}`;
  else if (visibleFail) hint = config.hints[1] ?? visibleFail.detail;
  else if (!hiddenAllPass) hint = config.hints[2] ?? "Your sample events pass, but a hidden one didn't. Think about messy or unexpected input.";

  return { score, stars, passed: stars >= 1, checks, hint, mode: "sim", display };
}

// ---------- export ----------

const N8N_TYPE: Record<WfApp, string> = {
  form: "n8n-nodes-base.formTrigger",
  inbox: "n8n-nodes-base.gmailTrigger",
  ai: "@n8n/n8n-nodes-langchain.openAi",
  filter: "n8n-nodes-base.if",
  sheet: "n8n-nodes-base.googleSheets",
  slack: "n8n-nodes-base.slack",
  email: "n8n-nodes-base.gmail",
  crm: "n8n-nodes-base.httpRequest",
  calendar: "n8n-nodes-base.googleCalendar",
};

/** Best-effort n8n workflow JSON, for importing as a starting point. */
export function toN8n(config: WorkflowLabConfig, rawSubmission: unknown, name = "LearnAI workflow") {
  const sub = parseWorkflowSubmission(rawSubmission);
  const defs = [config.trigger, ...sub.steps.map((s) => config.palette.find((p) => p.id === s.id)).filter(Boolean)] as WfStepDef[];
  const expr = (token: string) => `={{ $json.${token.split(".")[1] ?? token} }}`;
  const nodes = defs.map((d, i) => {
    const use = i === 0 ? undefined : sub.steps[i - 1];
    const parameters: Record<string, unknown> = {};
    if (d.kind === "action") {
      for (const inp of d.inputs ?? []) {
        const t = sub.mappings[`${d.id}.${inp.key}`];
        if (t) parameters[inp.key] = expr(t);
      }
    }
    if (d.kind === "filter" && use?.condition) {
      parameters.conditions = { string: [{ value1: expr(use.condition.field), operation: use.condition.op, value2: use.condition.value ?? "" }] };
    }
    if (d.kind === "ai") parameters.prompt = d.desc;
    return { id: `${i + 1}`, name: d.label, type: N8N_TYPE[d.app], typeVersion: 1, position: [240 + i * 220, 300], parameters };
  });
  const connections: Record<string, { main: { node: string; type: string; index: number }[][] }> = {};
  for (let i = 0; i < nodes.length - 1; i++) {
    connections[nodes[i].name] = { main: [[{ node: nodes[i + 1].name, type: "main", index: 0 }]] };
  }
  return { name, nodes, connections, active: false, settings: {} };
}
