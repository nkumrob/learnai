import type { Challenge, SkillId } from "./types";
import { CHALLENGES } from "./challenges";
import { MOVE_BY_ID, SKILLS } from "./moves";

export interface BestLite {
  challenge: string;
  stars: number;
  score: number;
  firstScore: number;
  passed: boolean;
}

/** Which skill a challenge builds. The lab type wins over the move. */
export function skillOf(c: Challenge): SkillId {
  if (c.lab === "tasting") return "judgment";
  if (c.lab === "agent") return "agents";
  if (c.lab === "workflow") return "automation";
  if (c.lab === "rag") return "building";
  return MOVE_BY_ID[c.move].skill;
}

export interface SkillLevel {
  id: SkillId;
  name: string;
  color: string;
  level: number; // 0..5, from evidence only
  stars: number;
  maxStars: number;
}

export function skillMap(best: BestLite[]): SkillLevel[] {
  const byChallenge = new Map(best.map((b) => [b.challenge, b]));
  return SKILLS.map((s) => {
    const cs = CHALLENGES.filter((c) => skillOf(c) === s.id);
    const stars = cs.reduce((n, c) => n + (byChallenge.get(c.slug)?.stars ?? 0), 0);
    const maxStars = cs.length * 3;
    return { ...s, stars, maxStars, level: maxStars ? Math.round((stars / maxStars) * 5 * 10) / 10 : 0 };
  });
}

const DAY = 86_400_000;
const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Streak from days with a passed attempt. One freeze is earned per 7
 *  streak days (max 2); a freeze covers a single missed day. */
export function streak(passTimes: number[], now = Date.now()) {
  const days = new Set(passTimes.map(dayKey));
  let count = 0;
  let freezesUsed = 0;
  let freezes = 0;
  let cursor = now;
  if (!days.has(dayKey(cursor))) cursor -= DAY; // today not done yet: count from yesterday
  for (let i = 0; i < 400; i++) {
    const k = dayKey(cursor);
    if (days.has(k)) {
      count++;
      if (count % 7 === 0) freezes = Math.min(2, freezes + 1);
    } else if (count > 0 && freezes - freezesUsed > 0 && days.has(dayKey(cursor - DAY))) {
      freezesUsed++;
    } else break;
    cursor -= DAY;
  }
  const doneToday = days.has(dayKey(now));
  const milestone = [30, 7, 3].find((m) => count >= m) ?? null;
  return { count, doneToday, freezesLeft: Math.max(0, freezes - freezesUsed), milestone };
}
