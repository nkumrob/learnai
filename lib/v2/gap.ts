import type { Challenge, LensId, SkillId } from "./types";
import { CONCEPTS, type ConceptId } from "./concepts";
import { CHALLENGES, conceptsOf } from "./challenges";
import { skillOf } from "./progress";
import { NEEDS, SKILL_ORDER, type ScanResult } from "./scan";

// The person's gap right now: scan results plus everything they've passed
// since. Drives the gap map, the "I can" list and the one next thing.

export interface PassLite {
  challenge: string;
  stars: number;
}

export interface GapSkill {
  skill: SkillId;
  level: number; // 0-5 now
  first: number | null; // level at first scan
  need: number;
}

export interface GapState {
  lens: LensId;
  skills: GapSkill[];
  concepts: Partial<Record<ConceptId, "can" | "gap">>;
  can: ConceptId[];
  notYet: ConceptId[];
  trust: ScanResult["trust"] | null;
  scanned: boolean;
}

export function gapState(opts: {
  lens: LensId;
  first: ScanResult | null;
  latest: ScanResult | null;
  passes: PassLite[];
}): GapState {
  const { lens, first, latest, passes } = opts;
  const concepts: GapState["concepts"] = { ...(latest?.concepts ?? {}) };
  for (const p of passes) {
    if (p.stars < 1) continue;
    const c = CHALLENGES.find((x) => x.slug === p.challenge);
    if (!c) continue;
    for (const id of conceptsOf(c)) concepts[id] = "can";
  }
  const skills = SKILL_ORDER.map((skill) => {
    const all = CONCEPTS.filter((c) => c.skill === skill);
    const canN = all.filter((c) => concepts[c.id] === "can").length;
    const fromConcepts = Math.round((5 * canN) / all.length);
    const fromScan = latest?.skills.find((s) => s.skill === skill)?.level ?? 0;
    return {
      skill,
      level: Math.max(fromScan, fromConcepts),
      first: first?.skills.find((s) => s.skill === skill)?.level ?? null,
      need: NEEDS[lens][skill],
    };
  });
  const can = CONCEPTS.filter((c) => concepts[c.id] === "can").map((c) => c.id);
  const notYet = CONCEPTS.filter((c) => concepts[c.id] === "gap").map((c) => c.id);
  return { lens, skills, concepts, can, notYet, trust: latest?.trust ?? null, scanned: Boolean(latest) };
}

/** The one next thing: the challenge that closes the biggest gap. */
export function nextChallenge(state: GapState, passed: Set<string>): Challenge | null {
  const open = CHALLENGES.filter((c) => !passed.has(c.slug));
  if (!open.length) return null;
  const bySkill = [...state.skills].sort((a, b) => b.need - b.level - (a.need - a.level) || b.need - a.need);
  const fits = (c: Challenge) => (c.lenses.includes(state.lens) ? 0 : 1);
  for (const sk of bySkill) {
    if (sk.need - sk.level <= 0) break;
    const gapConcepts = new Set(
      CONCEPTS.filter((c) => c.skill === sk.skill && state.concepts[c.id] !== "can").map((c) => c.id),
    );
    const pool = open.filter((c) => skillOf(c) === sk.skill || conceptsOf(c).some((id) => gapConcepts.has(id)));
    const ranked = pool
      .map((c) => ({ c, hits: conceptsOf(c).filter((id) => gapConcepts.has(id)).length }))
      .filter((x) => x.hits > 0 || skillOf(x.c) === sk.skill)
      .sort((a, b) => b.hits - a.hits || fits(a.c) - fits(b.c) || a.c.level - b.c.level);
    if (ranked.length) return ranked[0].c;
  }
  // No gaps left against the need: keep growing, easiest first in their world.
  return [...open].sort((a, b) => fits(a) - fits(b) || a.level - b.level)[0];
}
