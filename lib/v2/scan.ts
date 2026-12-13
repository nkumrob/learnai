import type { LensId, SkillId } from "./types";
import type { ConceptId } from "./concepts";
import { CONCEPTS } from "./concepts";
import { SCAN_ITEMS, SCAN_BY_ID, type ScanItem } from "./content/scan";

// Adaptive gap scan. Pure: runs on the client to pick the next item and on
// the server to score (the server re-checks every answer).

export const SKILL_ORDER: SkillId[] = ["judgment", "prompting", "everyday", "automation", "agents", "building"];

/** What each life situation needs, per skill (0-5). The gap is need - shown. */
export const NEEDS: Record<LensId, Record<SkillId, number>> = {
  work: { judgment: 4, prompting: 4, everyday: 4, automation: 3, agents: 2, building: 2 },
  study: { judgment: 4, prompting: 4, everyday: 4, automation: 1, agents: 1, building: 1 },
  jobs: { judgment: 4, prompting: 4, everyday: 4, automation: 2, agents: 1, building: 1 },
  own: { judgment: 4, prompting: 4, everyday: 4, automation: 4, agents: 3, building: 2 },
  home: { judgment: 4, prompting: 3, everyday: 3, automation: 1, agents: 1, building: 1 },
};

export type Confidence = 0 | 1 | 2; // guessing, fairly sure, certain

export interface ScanAnswer {
  id: string;
  /** Index into the item's original options/sentences. */
  choice: number;
  confidence: Confidence;
}

export interface ScoredAnswer extends ScanAnswer {
  correct: boolean;
  skill: SkillId;
  concept: ConceptId;
  level: number;
}

export function grade(answers: ScanAnswer[]): ScoredAnswer[] {
  const seen = new Set<string>();
  const out: ScoredAnswer[] = [];
  for (const a of answers) {
    const item = SCAN_BY_ID[a.id];
    if (!item || seen.has(a.id)) continue;
    seen.add(a.id);
    out.push({ ...a, correct: a.choice === item.answer, skill: item.skill, concept: item.concept, level: item.level });
  }
  return out;
}

function targetCount(skill: SkillId, lens: LensId, scored: ScoredAnswer[]): number {
  const need = NEEDS[lens][skill];
  const mine = scored.filter((s) => s.skill === skill);
  if (need <= 1) return 1;
  if (mine.length >= 2 && mine[0].correct !== mine[1].correct) return 3;
  return 2;
}

const MAX_ITEMS = 16;

/** The next item to show, or null when the scan knows enough. */
export function nextItem(answers: ScanAnswer[], lens: LensId): ScanItem | null {
  const scored = grade(answers);
  if (scored.length >= MAX_ITEMS) return null;
  const used = new Set(scored.map((s) => s.id));
  // Skills still needing answers, most important first.
  const open = SKILL_ORDER.filter((sk) => scored.filter((s) => s.skill === sk).length < targetCount(sk, lens, scored)).sort(
    (a, b) => scored.filter((s) => s.skill === a).length - scored.filter((s) => s.skill === b).length || NEEDS[lens][b] - NEEDS[lens][a],
  );
  for (const skill of open) {
    const mine = scored.filter((s) => s.skill === skill);
    const last = mine[mine.length - 1];
    const want = !last ? (NEEDS[lens][skill] <= 1 ? 1 : 2) : Math.max(1, Math.min(3, last.level + (last.correct ? 1 : -1)));
    const pool = SCAN_ITEMS.filter((i) => i.skill === skill && !used.has(i.id));
    if (!pool.length) continue;
    pool.sort((a, b) => Math.abs(a.level - want) - Math.abs(b.level - want));
    return pool[0];
  }
  return null;
}

export interface SkillGap {
  skill: SkillId;
  level: number; // 0-5 shown
  need: number; // 0-5 for this lens
}

export interface ScanResult {
  lens: LensId;
  skills: SkillGap[];
  concepts: Partial<Record<ConceptId, "can" | "gap">>;
  trust: { over: number; under: number; read: "over" | "under" | "good" };
}

export function scoreScan(answers: ScanAnswer[], lens: LensId): ScanResult {
  const scored = grade(answers);
  const skills = SKILL_ORDER.map((skill) => {
    const mine = scored.filter((s) => s.skill === skill);
    const points = mine.reduce((n, s) => n + (s.correct ? s.level : 0), 0);
    const level = mine.length ? Math.round((5 * points) / (3 * mine.length)) : 0;
    return { skill, level, need: NEEDS[lens][skill] };
  });
  const concepts: ScanResult["concepts"] = {};
  for (const s of scored) concepts[s.concept] = s.correct ? "can" : "gap";
  // Concepts not asked: inferred from the skill. Strong skills count as can,
  // weak ones as gaps where the lens needs that skill.
  for (const c of CONCEPTS) {
    if (concepts[c.id]) continue;
    const sk = skills.find((x) => x.skill === c.skill)!;
    if (sk.level >= 4) concepts[c.id] = "can";
    else if (sk.need >= 2 && sk.level < sk.need) concepts[c.id] = "gap";
  }
  const over = scored.filter((s) => !s.correct && s.confidence === 2).length;
  const under = scored.filter((s) => s.correct && s.confidence === 0).length;
  const read = over >= 2 && over >= under ? "over" : under >= 3 ? "under" : "good";
  return { lens, skills, concepts, trust: { over, under, read } };
}

/** Stable shuffled display order for an item's options (so the right answer
 *  isn't always in the same place). Returns original indexes in display order. */
export function displayOrder(item: ScanItem): number[] {
  const n = item.kind === "choose" ? item.options.length : item.sentences.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  if (item.kind === "flaw") return idx; // sentences keep their order
  let h = 0;
  for (const ch of item.id) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  for (let i = n - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}
