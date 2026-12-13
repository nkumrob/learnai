import type { LensId, MoveId, SkillId } from "./types";

// Jobs are endless; what AI helps with is not. Nine moves cover almost every
// task people bring, at work or in life. Each move maps to one skill on the
// skill map and carries a default "time back" estimate (minutes/week) used
// until the learner adjusts it.

export interface Move {
  id: MoveId;
  name: string;
  verb: string;
  skill: SkillId;
  /** CSS colour token (defined per design in v2.css). */
  color: string;
  minutesBack: number;
  keywords: string[];
}

export const MOVES: Move[] = [
  { id: "write", name: "Write and rewrite", verb: "write", skill: "everyday", color: "var(--c-pink)", minutesBack: 90,
    keywords: ["write", "draft", "cv", "resume", "cover letter", "essay", "post", "blog", "copy", "rewrite", "edit", "proposal", "description", "my bio", "biography", "letter to"] },
  { id: "summarise", name: "Summarise and understand", verb: "summarise", skill: "everyday", color: "var(--c-blue)", minutesBack: 90,
    keywords: ["summar", "notes", "meeting", "transcript", "report", "read", "understand", "letter", "form", "contract", "long", "document", "chapter", "explain", "minutes"] },
  { id: "research", name: "Research and decide", verb: "research", skill: "judgment", color: "var(--c-purple)", minutesBack: 60,
    keywords: ["research", "compare", "decide", "choose", "find", "source", "scam", "check", "fact", "competitor", "review", "best", "which"] },
  { id: "plan", name: "Plan", verb: "plan", skill: "everyday", color: "var(--c-green)", minutesBack: 60,
    keywords: ["plan", "schedule", "organis", "organiz", "calendar", "trip", "meal", "revision", "project", "roadmap", "week", "budget", "lesson plan"] },
  { id: "analyse", name: "Analyse numbers", verb: "analyse", skill: "building", color: "var(--c-yellow)", minutesBack: 60,
    keywords: ["spreadsheet", "excel", "sheet", "data", "numbers", "analys", "analyz", "price", "pricing", "cost", "margin", "finance", "invoice", "sales", "metrics", "csv"] },
  { id: "create", name: "Create slides and images", verb: "create", skill: "everyday", color: "var(--c-orange)", minutesBack: 60,
    keywords: ["slide", "deck", "presentation", "image", "design", "social", "instagram", "video", "thumbnail", "poster", "content", "caption"] },
  { id: "reply", name: "Reply and communicate", verb: "reply", skill: "prompting", color: "var(--c-blue)", minutesBack: 120,
    keywords: ["email", "reply", "inbox", "message", "customer", "support", "parent", "client", "chat", "respond", "dm", "whatsapp", "complaint"] },
  { id: "tutor", name: "Learn with a tutor", verb: "learn", skill: "prompting", color: "var(--c-green)", minutesBack: 60,
    keywords: ["learn", "study", "exam", "revise", "revising", "revision", "quiz", "practice", "practise", "interview", "language", "homework", "course", "understand how"] },
  { id: "automate", name: "Automate a repeated step", verb: "automate", skill: "automation", color: "var(--c-orange)", minutesBack: 180,
    keywords: ["copying", "copy", "paste", "every day", "every week", "repetitive", "same thing", "manual", "data entry", "between tools", "move data", "sync", "automat", "triage", "sort", "booking", "book", "scheduling"] },
];

export const MOVE_BY_ID: Record<MoveId, Move> = Object.fromEntries(
  MOVES.map((m) => [m.id, m]),
) as Record<MoveId, Move>;

export interface Skill {
  id: SkillId;
  name: string;
  color: string;
}

export const SKILLS: Skill[] = [
  { id: "judgment", name: "Judgment", color: "var(--c-purple)" },
  { id: "prompting", name: "Prompting", color: "var(--c-blue)" },
  { id: "everyday", name: "Everyday work", color: "var(--c-green)" },
  { id: "automation", name: "Automation", color: "var(--c-orange)" },
  { id: "agents", name: "Agents", color: "var(--c-pink)" },
  { id: "building", name: "Building", color: "var(--c-yellow)" },
];

export interface Lens {
  id: LensId;
  name: string;
  short: string;
  color: string;
  /** For people without a job, "hours back" is shown as wins. */
  winWord: string;
  tasks: { label: string; move: MoveId; minutes: number }[];
}

export const LENSES: Lens[] = [
  { id: "work", name: "At work", short: "Work", color: "var(--c-blue)", winWord: "hours back",
    tasks: [
      { label: "Answering the same emails", move: "reply", minutes: 120 },
      { label: "Turning meeting notes into actions", move: "summarise", minutes: 90 },
      { label: "Copying data between tools", move: "automate", minutes: 180 },
      { label: "Writing reports from scratch", move: "write", minutes: 60 },
    ] },
  { id: "study", name: "Studying", short: "Study", color: "var(--c-green)", winWord: "study wins",
    tasks: [
      { label: "Understanding a hard chapter", move: "tutor", minutes: 120 },
      { label: "Planning revision for exams", move: "plan", minutes: 60 },
      { label: "Researching an essay with real sources", move: "research", minutes: 120 },
    ] },
  { id: "jobs", name: "Job hunting", short: "Jobs", color: "var(--c-pink)", winWord: "applications",
    tasks: [
      { label: "Tailoring my CV to each job", move: "write", minutes: 120 },
      { label: "Preparing for interviews", move: "tutor", minutes: 90 },
      { label: "Writing cover letters", move: "write", minutes: 90 },
    ] },
  { id: "own", name: "My own thing", short: "Own", color: "var(--c-purple)", winWord: "hours back",
    tasks: [
      { label: "Replying to customer messages", move: "reply", minutes: 180 },
      { label: "Posting on social media", move: "create", minutes: 120 },
      { label: "Checking my prices and costs", move: "analyse", minutes: 60 },
    ] },
  { id: "home", name: "Home, money & family", short: "Home", color: "var(--c-yellow)", winWord: "things sorted",
    tasks: [
      { label: "Making sense of official letters", move: "summarise", minutes: 60 },
      { label: "Checking if a message is a scam", move: "research", minutes: 30 },
      { label: "Planning meals on a budget", move: "plan", minutes: 60 },
    ] },
];

export const LENS_BY_ID: Record<LensId, Lens> = Object.fromEntries(
  LENSES.map((l) => [l.id, l]),
) as Record<LensId, Lens>;

/** Map free text to the most likely move. Deterministic keyword scoring. */
export function matchMove(text: string): MoveId {
  const t = ` ${text.toLowerCase()} `;
  let best: MoveId = "write";
  let bestScore = 0;
  let bestPos = Infinity;
  for (const m of MOVES) {
    let s = 0;
    let pos = Infinity;
    for (const k of m.keywords) {
      const i = t.indexOf(k);
      if (i >= 0) {
        s += k.length > 5 ? 2 : 1;
        pos = Math.min(pos, i);
      }
    }
    // Ties go to the move whose keyword comes first: people lead with the verb.
    if (s > bestScore || (s === bestScore && s > 0 && pos < bestPos)) {
      best = m.id;
      bestScore = s;
      bestPos = pos;
    }
  }
  return best;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${Math.round(min)} min`;
  const h = min / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
}
