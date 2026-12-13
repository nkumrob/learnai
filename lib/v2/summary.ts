// Pure helpers to describe a lab submission in words. Safe on client and server.

export type Obj = Record<string, unknown>;

export function submissionText(submission: unknown): string | null {
  if (submission && typeof submission === "object" && typeof (submission as Obj).prompt === "string") {
    return String((submission as Obj).prompt);
  }
  return null;
}

/** One-line human summary of a submission, for cards and the gallery. */
export function summariseSubmission(submission: unknown, max = 200): string {
  const prompt = submissionText(submission);
  if (prompt) return clip(prompt.replace(/\s+/g, " "), max);
  if (submission && typeof submission === "object") {
    const o = submission as Obj;
    const steps = Array.isArray(o.steps) ? o.steps : Array.isArray(o.nodes) ? o.nodes : null;
    if (steps) {
      const names = steps.map((s) => (s && typeof s === "object" ? String((s as Obj).label ?? (s as Obj).app ?? (s as Obj).id ?? (s as Obj).kind ?? "step") : String(s)));
      return clip(names.join(" → "), max);
    }
    if (typeof o.instructions === "string") return clip(o.instructions.replace(/\s+/g, " "), max);
    const parts = Object.entries(o)
      .filter(([, v]) => ["string", "number", "boolean"].includes(typeof v))
      .map(([k, v]) => `${k}: ${v}`);
    if (parts.length) return clip(parts.join(" · "), max);
  }
  return "A finished, graded lab attempt.";
}

function clip(s: string, max: number) {
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

