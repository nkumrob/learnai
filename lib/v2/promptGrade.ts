import type {
  CheckResult,
  GradeOutcome,
  OutputCheck,
  PromptLabConfig,
} from "./types";
import { starsFor } from "./types";

// Prompt Lab grading. Two modes:
//  - live: the learner's prompt ran on a real model for every case; we run the
//    challenge's deterministic checks on each output (70%) plus the prompt
//    rubric (30%).
//  - offline: no model is connected; we grade the prompt itself against the
//    rubric so practice still works, and say so plainly in the UI.

export const INPUT_TOKEN = "{{input}}";

export function fillPrompt(prompt: string, input: string): string {
  if (prompt.includes(INPUT_TOKEN)) return prompt.split(INPUT_TOKEN).join(input);
  return `${prompt.trim()}\n\n---\n${input}`;
}

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function norm(s: string) {
  return s.toLowerCase();
}

export function runCheck(check: OutputCheck, output: string): { pass: boolean; detail?: string } {
  const o = norm(output);
  switch (check.kind) {
    case "includesAny":
      return { pass: check.terms.some((t) => o.includes(norm(t))) };
    case "includesAll": {
      const missing = check.terms.filter((t) => !o.includes(norm(t)));
      return { pass: missing.length === 0, detail: missing.length ? `Missing: ${missing.join(", ")}` : undefined };
    }
    case "excludes": {
      const found = check.terms.filter((t) => o.includes(norm(t)));
      return { pass: found.length === 0, detail: found.length ? `Found: ${found.join(", ")}` : undefined };
    }
    case "maxWords": {
      const n = wordCount(output);
      return { pass: n <= check.max, detail: `${n} words` };
    }
    case "minWords": {
      const n = wordCount(output);
      return { pass: n >= check.min, detail: `${n} words` };
    }
    case "bullets": {
      const n = output.split("\n").filter((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l)).length;
      return { pass: n >= check.min, detail: `${n} bullet lines` };
    }
    case "questions": {
      const n = (output.match(/\?/g) ?? []).length;
      return { pass: n >= check.min, detail: `${n} questions` };
    }
    case "jsonKeys": {
      const m = output.match(/\{[\s\S]*\}/);
      if (!m) return { pass: false, detail: "No JSON object found" };
      try {
        const obj = JSON.parse(m[0]) as Record<string, unknown>;
        const missing = check.keys.filter((k) => !(k in obj));
        return { pass: missing.length === 0, detail: missing.length ? `Missing keys: ${missing.join(", ")}` : undefined };
      } catch {
        return { pass: false, detail: "JSON did not parse" };
      }
    }
    case "regex":
      return { pass: new RegExp(check.pattern, check.flags ?? "i").test(output) };
  }
}

interface RubricItem {
  label: string;
  test: (p: string) => boolean;
  tip: string;
}

/** What separates a prompt that works from one that's lucky. */
export const PROMPT_RUBRIC: RubricItem[] = [
  {
    label: "Says who it's for or what role to take",
    test: (p) => /\b(you are|act as|as a|for (a|an|my|the)|audience|reader|customer|parent|student|manager|recruiter)\b/i.test(p),
    tip: "Tell the model who it's writing as, or who will read it.",
  },
  {
    label: "Gives a clear task",
    test: (p) => /\b(write|summari[sz]e|list|extract|turn|rewrite|draft|reply|explain|classify|quiz|plan|create|give|find)\b/i.test(p),
    tip: "Start with a clear verb: summarise, extract, draft…",
  },
  {
    label: "Says what format to return",
    test: (p) => /\b(bullet|list|json|table|format|sections?|headings?|one line|sentences?|paragraphs?|words|steps?)\b/i.test(p),
    tip: "Say the shape you want back: bullets, JSON, 3 sentences…",
  },
  {
    label: "Adds a constraint or rule",
    test: (p) => /\b(only|never|don't|do not|must|no more than|under|max(imum)?|at most|without|avoid|if .* (not|isn't|unknown))\b/i.test(p),
    tip: "Add a rule: 'only use facts from the text', 'under 100 words'.",
  },
  {
    label: "Uses the input",
    test: (p) => p.includes(INPUT_TOKEN) || /\b(below|following|this (text|email|transcript|letter|cv|document)|above)\b/i.test(p),
    tip: `Point at the material: put ${INPUT_TOKEN} where it goes, or say 'the text below'.`,
  },
];

export function rubricChecks(prompt: string): CheckResult[] {
  return PROMPT_RUBRIC.map((r) => ({ label: r.label, pass: r.test(prompt), detail: r.test(prompt) ? undefined : r.tip }));
}

/** Grade a prompt attempt. `outputs` maps case id -> model output (live mode). */
export function gradePrompt(
  config: PromptLabConfig,
  prompt: string,
  outputs: Record<string, string> | null,
): GradeOutcome {
  const rubric = rubricChecks(prompt);
  const rubricScore = (rubric.filter((c) => c.pass).length / rubric.length) * 100;
  const tight = wordCount(prompt) <= config.tightWords;

  if (!outputs) {
    // Offline: rubric only. Hidden cases can't be judged, so 2 stars max via
    // a full rubric; 3 stars need a live run.
    const score = Math.round(rubricScore);
    const stars = score < 60 ? 0 : score === 100 ? 2 : 1;
    const firstFail = rubric.find((c) => !c.pass);
    return {
      score,
      stars: stars as 0 | 1 | 2,
      passed: stars >= 1,
      checks: rubric,
      hint: firstFail?.detail,
      mode: "offline",
    };
  }

  const checks: CheckResult[] = [];
  for (const c of config.cases) {
    const out = outputs[c.id] ?? "";
    for (const chk of [...config.checks, ...(c.checks ?? [])]) {
      const r = runCheck(chk, out);
      checks.push({ label: chk.label, pass: r.pass, caseId: c.id, hidden: c.hidden, detail: r.detail });
    }
  }
  const outScore = checks.length ? (checks.filter((c) => c.pass).length / checks.length) * 100 : 0;
  const score = Math.round(outScore * 0.7 + rubricScore * 0.3);
  const hiddenAllPass = checks.filter((c) => c.hidden).every((c) => c.pass);
  const stars = starsFor(score, hiddenAllPass, tight);
  const failedVisible = checks.find((c) => !c.pass && !c.hidden);
  const failedRubric = rubric.find((c) => !c.pass);
  return {
    score,
    stars,
    passed: stars >= 1,
    checks: [...rubric.map((r) => ({ ...r, caseId: "prompt" })), ...checks],
    hint: failedVisible
      ? `"${failedVisible.label}" failed on ${failedVisible.caseId}. ${failedRubric?.detail ?? "Look at that output and tighten your instructions."}`
      : checks.some((c) => !c.pass && c.hidden)
        ? "Your visible cases pass, but a hidden case failed. Make your rules general, not tuned to the examples."
        : failedRubric?.detail,
    mode: "live",
    display: { outputs },
  };
}
