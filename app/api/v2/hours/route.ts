import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { setHours } from "@/lib/server/v2/db";
import { findChallenge } from "@/lib/v2/challenges";

const body = z.object({ challenge: z.string().max(80), minutes: z.number().min(0).max(600), label: z.string().max(120).optional() });

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const ch = findChallenge(parsed.data.challenge);
  if (!ch) return NextResponse.json({ error: "Unknown challenge" }, { status: 404 });
  await setHours(session.id, ch.slug, parsed.data.label || ch.title, parsed.data.minutes);
  return NextResponse.json({ ok: true });
}
