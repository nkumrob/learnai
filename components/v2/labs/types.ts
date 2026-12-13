import type { Challenge, GradeOutcome } from "@/lib/v2/types";

export interface SubmitResult {
  attemptId: string;
  outcome: GradeOutcome & { gate?: string };
  ghost: { firstScore: number; bestScore: number; attempts: number } | null;
}

/** Every lab UI gets the same props. The lab owns its work area and any
 *  lab-specific result display (trace, outputs, retrieved chunks); the shared
 *  ResultPanel below it shows score, stars, checks, coach hint and next steps. */
export interface LabProps {
  challenge: Challenge;
  /** A submission to start from (forked from the gallery, or the last attempt). */
  initial?: unknown;
  /** True in ghost-replay mode: no hints, fresh start. */
  blind?: boolean;
  onSubmit: (submission: unknown) => Promise<SubmitResult | null>;
  busy: boolean;
}
