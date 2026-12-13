"use client";

import { useState } from "react";
import type { Challenge } from "@/lib/v2/types";
import type { SubmitResult } from "./labs/types";
import { TastingLab } from "./labs/TastingLab";
import { PromptLab } from "./labs/PromptLab";
import { WorkflowLab } from "./labs/WorkflowLab";
import { AgentLab } from "./labs/AgentLab";
import { RagLab } from "./labs/RagLab";
import { ResultPanel } from "./ResultPanel";

export function LabRunner({
  challenge,
  initial,
  blind,
  linkToken,
  candidate,
}: {
  challenge: Challenge;
  initial?: unknown;
  blind?: boolean;
  linkToken?: string;
  candidate?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSubmission, setLastSubmission] = useState<unknown>(null);

  async function onSubmit(submission: unknown): Promise<SubmitResult | null> {
    setBusy(true);
    setError(null);
    setLastSubmission(submission);
    try {
      const res = await fetch("/api/v2/attempt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challenge: challenge.slug, submission, blind, linkToken, candidate }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as SubmitResult;
      setResult(data);
      return data;
    } catch {
      setError("Couldn't grade that just now. Try again in a moment.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  const props = { challenge, initial, blind, onSubmit, busy };
  return (
    <div className="space-y-6">
      {challenge.lab === "tasting" && <TastingLab {...props} />}
      {challenge.lab === "prompt" && <PromptLab {...props} />}
      {challenge.lab === "workflow" && <WorkflowLab {...props} />}
      {challenge.lab === "agent" && <AgentLab {...props} />}
      {challenge.lab === "rag" && <RagLab {...props} />}
      {error && (
        <p role="alert" className="v2-card-sm v2-card" style={{ background: "var(--bad-bg)", color: "var(--ink)", borderColor: "var(--bad)" }}>
          {error}
        </p>
      )}
      {result && <ResultPanel challenge={challenge} result={result} blind={blind} isCandidate={Boolean(linkToken)} submission={lastSubmission} />}
    </div>
  );
}
