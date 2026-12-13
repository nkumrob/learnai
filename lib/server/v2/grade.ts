import "server-only";
import type { Challenge, GradeOutcome, PromptLabConfig, TastingLabConfig } from "@/lib/v2/types";
import { fillPrompt, gradePrompt } from "@/lib/v2/promptGrade";
import { gradeTasting } from "@/lib/v2/content/tasting";
import { gradeWorkflow, type WorkflowLabConfig } from "@/lib/v2/workflow";
import { gradeAgent, type AgentLabConfig } from "@/lib/v2/agent";
import { gradeRag, type RagLabConfig } from "@/lib/v2/rag";
import { complete, gateRun } from "./ai";
import { recordReview } from "./db";

export interface GradeContext {
  sessionId: string;
  /** Skip live model calls (e.g. a candidate link without budget). */
  offlineOnly?: boolean;
}

/** Grade any lab's submission. Never trusts client-side scores. */
export async function gradeSubmission(
  challenge: Challenge,
  submission: unknown,
  ctx: GradeContext,
): Promise<GradeOutcome & { gate?: string }> {
  const cfg = challenge.config;
  switch (cfg.kind) {
    case "prompt": {
      const prompt = String((submission as { prompt?: string })?.prompt ?? "").slice(0, 4000);
      let outputs: Record<string, string> | null = null;
      let gateReason: string | undefined;
      if (!ctx.offlineOnly && prompt.trim().length > 0) {
        const gate = await gateRun(ctx.sessionId);
        if (gate.ok) {
          outputs = await runCases(cfg, prompt);
        } else {
          gateReason = gate.reason;
        }
      }
      return { ...gradePrompt(cfg, prompt, outputs), gate: gateReason };
    }
    case "tasting": {
      const answers = ((submission as { answers?: number[] })?.answers ?? []).map(Number);
      const items = (cfg as TastingLabConfig).items;
      const g = gradeTasting(items, answers);
      await Promise.all(items.map((it, i) => recordReview(ctx.sessionId, it.id, answers[i] === it.answer)));
      return g;
    }
    case "workflow":
      return gradeWorkflow(cfg as WorkflowLabConfig, submission);
    case "agent":
      return gradeAgent(cfg as AgentLabConfig, submission);
    case "rag":
      return gradeRag(cfg as RagLabConfig, submission);
  }
}

async function runCases(cfg: PromptLabConfig, prompt: string): Promise<Record<string, string>> {
  const entries = await Promise.all(
    cfg.cases.map(async (c) => {
      try {
        return [c.id, await complete(fillPrompt(prompt, c.input))] as const;
      } catch {
        return [c.id, ""] as const;
      }
    }),
  );
  return Object.fromEntries(entries);
}
