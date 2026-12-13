import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { getAttempt, publish } from "@/lib/server/v2/db";
import { findChallenge } from "@/lib/v2/challenges";
import { summariseSubmission } from "@/lib/v2/summary";

const body = z.object({
  attemptId: z.string().min(1).max(80),
  title: z.string().trim().min(3).max(90),
  lens: z.enum(["work", "study", "jobs", "own", "home"]).optional(),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Give it a title of 3 to 90 characters." }, { status: 400 });
  const attempt = await getAttempt(parsed.data.attemptId, session.id);
  if (!attempt) return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  if (!attempt.passed) return NextResponse.json({ error: "Pass the challenge first, then publish it." }, { status: 400 });
  const challenge = findChallenge(attempt.challenge);
  if (!challenge) return NextResponse.json({ error: "Unknown challenge" }, { status: 404 });

  const submission = (attempt.payload as { submission?: unknown } | null)?.submission ?? null;
  const slug = await publish({
    sessionId: session.id,
    challenge: challenge.slug,
    title: parsed.data.title,
    lens: parsed.data.lens ?? challenge.lenses[0] ?? null,
    summary: `${challenge.brief} ${summariseSubmission(submission, 200)}`,
    payload: { submission },
    score: attempt.score,
  });
  return NextResponse.json({ slug });
}
