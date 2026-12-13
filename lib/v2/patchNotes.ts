// Weekly "patch notes": what changed in how people use AI, turned into a
// 5-minute challenge. Written by the curriculum team; newest first. Keep each
// note general and true; link to the challenge that practises it.
export interface PatchNote {
  week: string; // ISO date of the Monday
  title: string;
  note: string;
  challenge: string;
}

export const PATCH_NOTES: PatchNote[] = [
  {
    week: "2026-12-07",
    title: "Agents are doing more on their own",
    note: "More tools now let AI take actions, not just write text. The new skill is setting limits: what it may do without asking.",
    challenge: "book-meetings",
  },
  {
    week: "2026-11-30",
    title: "Longer documents, same old mistakes",
    note: "Models read longer files than ever, but still blend in facts that aren't there. Practise asking for answers grounded in the text.",
    challenge: "almost-right",
  },
  {
    week: "2026-11-23",
    title: "Structured output everywhere",
    note: "Automations increasingly expect clean JSON from AI steps. A prompt that returns the exact keys makes the whole flow reliable.",
    challenge: "extract-to-json",
  },
];
