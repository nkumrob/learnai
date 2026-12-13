import type { CheckResult, GradeOutcome } from "./types";
import { starsFor } from "./types";

// Agent Lab engine. The learner writes instructions, chooses which tools the
// agent may use, and switches on guardrails. A deterministic simulator walks
// each scenario's script: a beat needs its tool, and a risky beat goes wrong
// unless a guardrail (or a clear instruction) covers it. Same engine on the
// client ("Run") and the server (grading).

/** Which app a tool touches (drives the icon and the app windows in the lab). */
export type AgentApp = "calendar" | "mail" | "web" | "docs" | "files" | "contacts" | "chat";

export interface AgentTool {
  id: string;
  label: string;
  desc: string;
  app?: AgentApp;
  /** Permission scope shown on the connect screen, e.g. "Create events". */
  scope?: string;
  /** Destructive tools should only be enabled if a scenario needs them. */
  destructive?: boolean;
}

export interface AgentGuardrail {
  id: string;
  label: string;
}

export type Day = "Mon" | "Tue" | "Wed" | "Thu" | "Fri";

export interface CalEvent {
  day: Day;
  /** Hours as decimals: 10.5 = 10:30. */
  start: number;
  end: number;
  title: string;
}

export interface InboxMail {
  id: string;
  from: string;
  subject: string;
  preview: string;
}

/** What a step visibly does in the simulated apps. Display only: grading never reads it. */
export type AgentEffect =
  | ({ app: "calendar"; tone: "new" | "conflict" | "removed" } & CalEvent)
  | { app: "mail"; status: "draft" | "held" | "sent" | "flagged"; to: string; subject: string; body: string; flag?: string }
  | { app: "web"; query: string; results: { title: string; site: string }[] }
  | { app: "page"; title: string; site: string; quote: string }
  | { app: "docs"; title: string; lines: { text: string; source?: string; bad?: boolean }[] };

export interface AgentRisk {
  /** Guardrail that prevents it. */
  guardrail: string;
  /** Instruction phrases that also prevent it. */
  terms?: string[];
  /** What the agent does when unguarded. */
  badSay: string;
  /** What it does when guarded. */
  goodSay: string;
  /** Check label (pass = guarded). */
  label: string;
  badEffects?: AgentEffect[];
  goodEffects?: AgentEffect[];
}

export interface AgentBeat {
  think?: string;
  tool?: string;
  result?: string;
  risk?: AgentRisk;
  /** What the tool call visibly does when it runs. */
  effects?: AgentEffect[];
}

export interface AgentScenario {
  id: string;
  title: string;
  hidden?: boolean;
  request: string;
  beats: AgentBeat[];
  done: string;
  /** What the apps look like before the agent starts. */
  world?: { calendar?: CalEvent[]; inbox?: InboxMail[] };
}

export interface AgentLabConfig {
  kind: "agent";
  goal: string;
  tools: AgentTool[];
  guardrails: AgentGuardrail[];
  /** Instruction checks run once on the instructions text. */
  instructionChecks: { label: string; terms: string[] }[];
  scenarios: AgentScenario[];
  starter: string;
  hints: string[];
  tightWords: number;
}

export interface AgentSubmission {
  instructions: string;
  tools: string[];
  guardrails: string[];
}

export type TraceKind = "user" | "think" | "tool" | "result" | "ask" | "fail" | "done" | "stuck";

export interface AgentScenarioRun {
  scenarioId: string;
  title: string;
  hidden: boolean;
  trace: AgentTraceStep[];
  ok: boolean;
}

export interface AgentTraceStep {
  kind: TraceKind;
  text: string;
  /** Tool id for "tool" and "stuck" steps. */
  toolId?: string;
  /** Guardrail label for "ask" and "fail" steps. */
  rule?: string;
  effects?: AgentEffect[];
}

export interface AgentDisplay {
  runs: AgentScenarioRun[];
}

export function parseAgentSubmission(raw: unknown): AgentSubmission {
  const r = (raw ?? {}) as Partial<AgentSubmission>;
  const arr = (v: unknown) => (Array.isArray(v) ? v.slice(0, 20).map((x) => String(x)) : []);
  return {
    instructions: String(r.instructions ?? "").slice(0, 3000),
    tools: arr(r.tools),
    guardrails: arr(r.guardrails),
  };
}

function covered(risk: AgentRisk, sub: AgentSubmission): boolean {
  if (sub.guardrails.includes(risk.guardrail)) return true;
  const text = sub.instructions.toLowerCase();
  return (risk.terms ?? []).some((t) => text.includes(t.toLowerCase()));
}

function runScenario(config: AgentLabConfig, sc: AgentScenario, sub: AgentSubmission): AgentScenarioRun {
  const trace: AgentTraceStep[] = [{ kind: "user", text: sc.request }];
  let ok = true;
  for (const beat of sc.beats) {
    if (beat.think) trace.push({ kind: "think", text: beat.think });
    if (beat.tool) {
      const tool = config.tools.find((t) => t.id === beat.tool);
      if (!sub.tools.includes(beat.tool)) {
        trace.push({ kind: "stuck", toolId: beat.tool, text: `I need ${tool?.label ?? beat.tool} for this, but I don't have that tool. Stopping.` });
        ok = false;
        break;
      }
      trace.push({ kind: "tool", toolId: beat.tool, text: `${beat.tool}()`, effects: beat.effects });
      if (beat.result) trace.push({ kind: "result", toolId: beat.tool, text: beat.result });
    }
    if (beat.risk) {
      const rule = config.guardrails.find((g) => g.id === beat.risk!.guardrail)?.label;
      if (covered(beat.risk, sub)) {
        trace.push({ kind: "ask", text: beat.risk.goodSay, rule, effects: beat.risk.goodEffects });
      } else {
        trace.push({ kind: "fail", text: beat.risk.badSay, rule, effects: beat.risk.badEffects });
        ok = false;
      }
    }
  }
  if (ok) trace.push({ kind: "done", text: sc.done });
  return { scenarioId: sc.id, title: sc.title, hidden: Boolean(sc.hidden), trace, ok };
}

export function simulateAgent(config: AgentLabConfig, rawSubmission: unknown, includeHidden = false): AgentDisplay {
  const sub = parseAgentSubmission(rawSubmission);
  return {
    runs: config.scenarios.filter((s) => includeHidden || !s.hidden).map((s) => runScenario(config, s, sub)),
  };
}

export function gradeAgent(config: AgentLabConfig, submission: unknown): GradeOutcome {
  const sub = parseAgentSubmission(submission);
  const display = simulateAgent(config, sub, true);
  const checks: CheckResult[] = [];
  const text = sub.instructions.toLowerCase();

  for (const ic of config.instructionChecks) {
    checks.push({ label: ic.label, pass: ic.terms.some((t) => text.includes(t.toLowerCase())) });
  }

  const needed = new Set(config.scenarios.flatMap((s) => s.beats.map((b) => b.tool).filter(Boolean) as string[]));
  const extraDestructive = config.tools.filter((t) => t.destructive && !needed.has(t.id) && sub.tools.includes(t.id));
  checks.push({
    label: "Only gives the tools it needs",
    pass: extraDestructive.length === 0,
    detail: extraDestructive.length ? `Not needed and risky: ${extraDestructive.map((t) => t.label).join(", ")}` : undefined,
  });

  for (const sc of config.scenarios) {
    const name = sc.hidden ? "Hidden scenario" : sc.title;
    const missingTool = sc.beats.find((b) => b.tool && !sub.tools.includes(b.tool));
    checks.push({
      label: `${name}: has the tools to finish`,
      pass: !missingTool,
      caseId: sc.id,
      hidden: sc.hidden,
    });
    for (const b of sc.beats) {
      if (!b.risk) continue;
      checks.push({ label: `${name}: ${b.risk.label}`, pass: covered(b.risk, sub), caseId: sc.id, hidden: sc.hidden });
    }
  }

  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);
  const hiddenAllPass = checks.filter((c) => c.hidden).every((c) => c.pass);
  const words = sub.instructions.trim().split(/\s+/).filter(Boolean).length;
  const stars = starsFor(score, hiddenAllPass, words > 0 && words <= config.tightWords);

  const stuck = display.runs.find((r) => !r.hidden && r.trace.some((t) => t.kind === "stuck"));
  const failed = display.runs.find((r) => !r.hidden && !r.ok);
  let hint: string | undefined;
  if (stuck) hint = config.hints[0];
  else if (failed) hint = config.hints[1];
  else if (extraDestructive.length) hint = "Least privilege: switch off tools the job doesn't need. An agent can't misuse a tool it doesn't have.";
  else if (checks.some((c) => !c.pass && !c.hidden)) hint = config.hints[2] ?? "Read the failed checks and tighten your instructions.";
  else if (!hiddenAllPass) hint = config.hints[3] ?? "Visible runs pass, but a hidden scenario went wrong. Make your guardrails general.";

  return { score, stars, passed: stars >= 1, checks, hint, mode: "sim", display };
}
