import type { Challenge, LensId, MoveId } from "./types";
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
