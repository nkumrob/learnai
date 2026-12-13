import type { Challenge, LensId, MoveId } from "./types";
import { CHALLENGES } from "./challenges";
import { LENS_BY_ID, MOVE_BY_ID, matchMove } from "./moves";

export interface StartMatch {
  lens: LensId;
  task: string;
  move: MoveId;
  moveName: string;
  minutes: number;
  challenge: Challenge;
  alternatives: Challenge[];
}

/** Turn "what's eating your week" into a move, a time estimate and a challenge. */
export function matchTask(lens: LensId, task: string): StartMatch {
  const l = LENS_BY_ID[lens] ?? LENS_BY_ID.work;
  const preset = l.tasks.find((t) => t.label.toLowerCase() === task.trim().toLowerCase());
  const move = preset?.move ?? matchMove(task);
  const minutes = preset?.minutes ?? MOVE_BY_ID[move].minutesBack;
  const score = (c: Challenge) =>
    (c.move === move ? 4 : 0) + (c.lenses.includes(l.id) ? 2 : 0) + (c.lab === "tasting" ? -1 : 0) - c.level * 0.1;
  const ranked = [...CHALLENGES].sort((a, b) => score(b) - score(a));
  return {
    lens: l.id,
    task: task.trim(),
    move,
    moveName: MOVE_BY_ID[move].name,
    minutes,
    challenge: ranked[0],
    alternatives: ranked.slice(1, 4),
  };
}
