import { describe, expect, it } from "vitest";
import { matchMove } from "./moves";
import { matchTask } from "./start";
import { gradePrompt, rubricChecks } from "./promptGrade";
import { streak, skillMap } from "./progress";
import { gradeTasting, TASTING_CHALLENGES } from "./content/tasting";
import { CHALLENGES, findChallenge } from "./challenges";
import type { PromptLabConfig } from "./types";

describe("moves", () => {
  it("maps everyday tasks to the right move", () => {
    expect(matchMove("answering the same customer emails")).toBe("reply");
    expect(matchMove("copying tickets into a spreadsheet")).toBe("automate");
    expect(matchMove("revising for my biology exam")).toBe("tutor");
    expect(matchMove("checking if a text message is a scam")).toBe("research");
  });
  it("always finds a challenge, even for odd tasks", () => {
    const m = matchTask("home", "something nobody has typed before");
    expect(findChallenge(m.challenge.slug)).toBeTruthy();
  });
});

describe("prompt grading", () => {
  const cfg = findChallenge("meeting-to-actions")!.config as PromptLabConfig;
  it("rewards a well-built prompt offline", () => {
    const g = gradePrompt(cfg, "You are a PM. From the transcript below, list each action as a bullet: owner - action - date. Only use what was said. {{input}}", null);
    expect(g.mode).toBe("offline");
    expect(g.passed).toBe(true);
  });
  it("fails a lazy prompt and gives a hint", () => {
    const g = gradePrompt(cfg, "summarise", null);
    expect(g.passed).toBe(false);
    expect(g.hint).toBeTruthy();
  });
  it("runs output checks in live mode, including hidden cases", () => {
    const outputs = {
      "case-1": "- Tom - landing page copy - Thursday\n- Ana - ask legal - no date\n- Lee - book photographer - next week",
      "case-2": "- Sam - send numbers - Friday 14\n- Priyanka - freeze bookings - today\n- Jordan - email leads - tomorrow",
      "case-hidden": "- Mo - pros and cons - no date\n- Kim - two quotes - no date",
    };
    const g = gradePrompt(cfg, "You are a PM. List each action from the transcript below as a bullet: owner - action - date. Only use what was said. {{input}}", outputs);
    expect(g.mode).toBe("live");
    expect(g.checks.some((c) => c.hidden)).toBe(true);
    expect(g.score).toBeGreaterThanOrEqual(80);
  });
  it("rubric has five checks", () => {
    expect(rubricChecks("x")).toHaveLength(5);
  });
});

describe("tasting", () => {
  it("scores answers against the key", () => {
    const items = TASTING_CHALLENGES[0].config.kind === "tasting" ? TASTING_CHALLENGES[0].config.items : [];
    expect(gradeTasting(items, items.map((i) => i.answer)).stars).toBe(3);
    expect(gradeTasting(items, items.map(() => 9)).passed).toBe(false);
  });
});

describe("progress", () => {
  const DAY = 86_400_000;
  const now = Date.UTC(2026, 11, 13, 12);
  it("counts a streak and uses a freeze for one missed day", () => {
    const days = [0, 1, 2, 3, 4, 5, 6, 8, 9].map((d) => now - d * DAY); // day 7 missed
    const s = streak(days, now);
    expect(s.count).toBe(9);
    expect(s.doneToday).toBe(true);
  });
  it("skill map only grows from evidence", () => {
    expect(skillMap([]).every((s) => s.level === 0)).toBe(true);
    const all = skillMap(CHALLENGES.map((c) => ({ challenge: c.slug, stars: 3, score: 100, firstScore: 50, passed: true })));
    expect(all.every((s) => s.level === 5 || s.maxStars === 0)).toBe(true);
  });
});
