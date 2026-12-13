import { describe, expect, it } from "vitest";
import { displayOrder, nextItem, scoreScan, type ScanAnswer } from "./scan";
import { SCAN_ITEMS } from "./content/scan";
import { gapState, nextChallenge } from "./gap";
import { CONCEPT_BY_ID } from "./concepts";
import { CHALLENGES, conceptsOf } from "./challenges";

function run(lens: "work" | "study" | "home", pick: (correct: number) => number, confidence: 0 | 1 | 2 = 1) {
  const answers: ScanAnswer[] = [];
  for (let i = 0; i < 40; i++) {
    const item = nextItem(answers, lens);
    if (!item) break;
    answers.push({ id: item.id, choice: pick(item.answer), confidence });
  }
  return answers;
}

describe("gap scan", () => {
  it("ends by itself within 16 items and covers every skill", () => {
    const a = run("work", (c) => c);
    expect(a.length).toBeGreaterThanOrEqual(6);
    expect(a.length).toBeLessThanOrEqual(16);
    const skills = new Set(a.map((x) => SCAN_ITEMS.find((i) => i.id === x.id)!.skill));
    expect(skills.size).toBe(6);
  });

  it("all right scores high; all wrong leaves gaps and a next challenge", () => {
    const good = scoreScan(run("work", (c) => c), "work");
    expect(good.skills.every((s) => s.level >= 3)).toBe(true);
    const bad = scoreScan(run("work", (c) => (c + 1) % 3, 2), "work");
    expect(bad.skills.every((s) => s.level === 0)).toBe(true);
    expect(bad.trust.read).toBe("over");
    const state = gapState({ lens: "work", first: bad, latest: bad, passes: [] });
    expect(state.notYet.length).toBeGreaterThan(0);
    expect(nextChallenge(state, new Set())).not.toBeNull();
  });

  it("passing a challenge turns its concepts into can-dos", () => {
    const bad = scoreScan(run("work", (c) => (c + 1) % 3), "work");
    const c = CHALLENGES.find((x) => x.slug === "policy-reply")!;
    const state = gapState({ lens: "work", first: bad, latest: bad, passes: [{ challenge: c.slug, stars: 1 }] });
    for (const id of conceptsOf(c)) expect(state.can).toContain(id);
  });

  it("shuffles choices so the answer isn't always in one place", () => {
    const positions = SCAN_ITEMS.filter((i) => i.kind === "choose").map((i) => displayOrder(i).indexOf(i.answer));
    expect(new Set(positions).size).toBeGreaterThan(1);
    for (const i of SCAN_ITEMS) expect([...displayOrder(i)].sort()).toEqual(displayOrder(i).map((_, k) => k));
  });

  it("every scan item and challenge points at real concepts", () => {
    for (const i of SCAN_ITEMS) expect(CONCEPT_BY_ID[i.concept]).toBeDefined();
    for (const c of CHALLENGES) for (const id of conceptsOf(c)) expect(CONCEPT_BY_ID[id]).toBeDefined();
  });
});
