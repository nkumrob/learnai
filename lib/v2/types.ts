// LearnAI V2 shared types. Pure: safe on client and server.
import type { ConceptId } from "./concepts";

export type MoveId =
  | "write"
  | "summarise"
  | "research"
  | "plan"
  | "analyse"
  | "create"
  | "reply"
  | "tutor"
  | "automate";

export type SkillId =
  | "judgment"
  | "prompting"
  | "everyday"
  | "automation"
  | "agents"
  | "building";

export type LensId = "work" | "study" | "jobs" | "own" | "home";

export type LabKind = "tasting" | "prompt" | "workflow" | "agent" | "rag";

/** A deterministic check run against one model output (live mode). */
export type OutputCheck =
  | { kind: "includesAny"; label: string; terms: string[] }
  | { kind: "includesAll"; label: string; terms: string[] }
  | { kind: "excludes"; label: string; terms: string[] }
  | { kind: "maxWords"; label: string; max: number }
  | { kind: "minWords"; label: string; min: number }
  | { kind: "bullets"; label: string; min: number }
  | { kind: "jsonKeys"; label: string; keys: string[] }
  | { kind: "questions"; label: string; min: number }
  | { kind: "regex"; label: string; pattern: string; flags?: string };

export interface PromptCase {
  id: string;
  title: string;
  input: string;
  hidden?: boolean;
  /** Extra checks for this case only (e.g. the owner names in this transcript). */
  checks?: OutputCheck[];
}

export interface PromptLabConfig {
  kind: "prompt";
  /** What the learner's prompt must make the model do. */
  goal: string;
  starter: string;
  cases: PromptCase[];
  checks: OutputCheck[];
  /** Coach hints, revealed one at a time after a failed run. */
  hints: string[];
  /** Word budget for the 3-star "tight" award. */
  tightWords: number;
}

export interface TastingItem {
  id: string;
  /** "pick" = choose the better answer; "flaw" = tap the faulty sentence. */
  mode: "pick" | "flaw";
  context: string;
  options: string[];
  answer: number;
  why: string;
  tag: "invented" | "leak" | "bias" | "tone" | "scam" | "unsafe" | "grounded";
}

export interface TastingLabConfig {
  kind: "tasting";
  items: TastingItem[];
}

// Workflow, agent and RAG configs are owned by their engines.
export type { WorkflowLabConfig } from "./workflow";
export type { AgentLabConfig } from "./agent";
export type { RagLabConfig } from "./rag";
import type { WorkflowLabConfig } from "./workflow";
import type { AgentLabConfig } from "./agent";
import type { RagLabConfig } from "./rag";

export type LabConfig =
  | PromptLabConfig
  | TastingLabConfig
  | WorkflowLabConfig
  | AgentLabConfig
  | RagLabConfig;

export interface Challenge {
  slug: string;
  title: string;
  /** One-line brief shown on cards. */
  brief: string;
  lab: LabKind;
  move: MoveId;
  level: 1 | 2 | 3 | 4 | 5;
  lenses: LensId[];
  minutes: number;
  /** Rough weekly minutes this saves if the learner keeps using it. */
  minutesBack: number;
  config: LabConfig;
  /** The V1 lesson this challenge practises, if any: track/module slug. */
  lesson?: { track: string; module: string };
  /** Concepts this challenge practises (first = main one). Drives the gap map
   *  and the concept card shown when someone gets stuck. */
  concepts?: ConceptId[];
}

/** Result of grading one attempt. Same shape for every lab. */
export interface CheckResult {
  label: string;
  pass: boolean;
  caseId?: string;
  hidden?: boolean;
  detail?: string;
}

export interface GradeOutcome {
  score: number; // 0..100
  stars: 0 | 1 | 2 | 3;
  passed: boolean; // stars >= 1
  checks: CheckResult[];
  hint?: string;
  /** Lab-specific display data (outputs, trace, retrieved chunks...). */
  display?: unknown;
  mode: "live" | "offline" | "sim";
}

export const PASS_SCORE = 60;

export function starsFor(score: number, hiddenAllPass: boolean, tight: boolean): 0 | 1 | 2 | 3 {
  if (score < PASS_SCORE) return 0;
  if (score >= 95 && hiddenAllPass && tight) return 3;
  if (score >= 80 && hiddenAllPass) return 2;
  return 1;
}
