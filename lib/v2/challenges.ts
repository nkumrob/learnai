import type { Challenge, LensId, MoveId } from "./types";
import type { ConceptId } from "./concepts";
import { PROMPT_CHALLENGES } from "./content/prompt";
import { TASTING_CHALLENGES } from "./content/tasting";
import { WORKFLOW_CHALLENGES } from "./content/workflow";
import { AGENT_CHALLENGES } from "./content/agent";
import { RAG_CHALLENGES } from "./content/rag";

export const CHALLENGES: Challenge[] = [
  ...TASTING_CHALLENGES,
  ...PROMPT_CHALLENGES,
  ...WORKFLOW_CHALLENGES,
  ...AGENT_CHALLENGES,
  ...RAG_CHALLENGES,
].sort((a, b) => a.level - b.level);

export const CHALLENGE_SLUGS = CHALLENGES.map((c) => c.slug);

export function findChallenge(slug: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.slug === slug);
}

export function challengesForLens(lens: LensId): Challenge[] {
  return CHALLENGES.filter((c) => c.lenses.includes(lens));
}

export function challengesForMove(move: MoveId): Challenge[] {
  return CHALLENGES.filter((c) => c.move === move);
}

/** Same challenge for everyone on a given UTC day. */
export function dailyChallenge(date = new Date()): Challenge {
  const day = Math.floor(date.getTime() / 86_400_000);
  return CHALLENGES[day % CHALLENGES.length];
}

export const LAB_INFO: Record<Challenge["lab"], { name: string; blurb: string; color: string }> = {
  tasting: { name: "AI tasting", blurb: "Grade AI answers. Train your eye.", color: "var(--c-purple)" },
  prompt: { name: "Prompt Lab", blurb: "Run prompts on real cases and hidden tests.", color: "var(--c-blue)" },
  workflow: { name: "Workflow Lab", blurb: "Wire trigger → AI → actions and watch it run.", color: "var(--c-orange)" },
  agent: { name: "Agent Lab", blurb: "Give an agent tools and guardrails. Watch it think.", color: "var(--c-pink)" },
  rag: { name: "RAG Lab", blurb: "Make answers come from your documents.", color: "var(--c-green)" },
};

// Concepts for challenges that don't list their own (content files may set
// `concepts` directly; that wins).
const DEFAULT_CONCEPTS: Record<string, ConceptId[]> = {
  "spot-the-fake": ["spot-made-up", "check-sources"],
  "safe-and-fair": ["privacy", "bias-fairness", "scam-spotting", "when-not-ai"],
  "almost-right": ["spot-made-up", "check-sources", "when-not-ai"],
  "meeting-to-actions": ["summarise-actions", "output-format", "constraints"],
  "policy-reply": ["context", "role-audience", "constraints"],
  "cv-tailor": ["context", "rewrite-tone", "constraints"],
  "letter-next-steps": ["role-audience", "summarise-actions", "output-format"],
  "tutor-not-answers": ["tutor-mode", "constraints"],
  "extract-to-json": ["extract-structure", "output-format", "examples"],
  "form-to-sheet": ["trigger", "data-mapping", "ai-step", "conditions"],
  "inbox-triage": ["ai-step", "conditions", "human-check", "error-handling"],
  "book-meetings": ["tools-permissions", "guardrails", "ask-before-acting", "agent-loop"],
  "research-with-sources": ["tools-permissions", "check-sources", "agent-loop"],
  "handbook-answers": ["grounding", "chunking", "retrieval", "say-idk"],
  "policy-faq": ["grounding", "retrieval", "say-idk", "test-cases"],
};

export function conceptsOf(c: Challenge): ConceptId[] {
  return c.concepts?.length ? c.concepts : (DEFAULT_CONCEPTS[c.slug] ?? []);
}
