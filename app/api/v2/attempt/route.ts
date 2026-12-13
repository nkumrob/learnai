import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { findChallenge } from "@/lib/v2/challenges";
import { gradeSubmission } from "@/lib/server/v2/grade";
import { listAttempts, saveAttempt, summarise, getLink, addLinkResult } from "@/lib/server/v2/db";

const body = z.object({
  challenge: z.string().min(1).max(80),
  submission: z.unknown(),
  blind: z.boolean().optional(),
  linkToken: z.string().max(40).optional(),
  candidate: z.string().max(80).optional(),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { challenge: slug, submission, blind, linkToken, candidate } = parsed.data;
  const challenge = findChallenge(slug);
  if (!challenge) return NextResponse.json({ error: "Unknown challenge" }, { status: 404 });

  const before = summarise(await listAttempts(session.id)).find((p) => p.challenge === slug);
  const outcome = await gradeSubmission(challenge, submission, { sessionId: session.id });
  const attemptId = await saveAttempt({
    sessionId: session.id,
    challenge: slug,
    lab: challenge.lab,
    score: outcome.score,
    stars: outcome.stars,
    passed: outcome.passed,
    mode: outcome.mode,
    blind,
    payload: { submission, display: outcome.display ?? null },
  });

  if (linkToken) {
    const link = await getLink(linkToken);
    if (link && link.challenge === slug && candidate?.trim()) {
      await addLinkResult(linkToken, candidate.trim(), outcome.score, outcome.stars, { submission, checks: outcome.checks });
    }
  }

  return NextResponse.json({
    attemptId,
    outcome,
    ghost: before ? { firstScore: before.first.score, bestScore: before.best.score, attempts: before.attempts } : null,
  });
}
