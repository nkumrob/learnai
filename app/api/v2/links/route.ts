import { NextResponse } from "next/server";
import { z } from "zod";
import { createLink } from "@/lib/server/v2/db";
import { findChallenge } from "@/lib/v2/challenges";

const body = z.object({ challenge: z.string().min(1).max(80), label: z.string().trim().min(2).max(80) });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pick a challenge and name the role." }, { status: 400 });
  if (!findChallenge(parsed.data.challenge)) return NextResponse.json({ error: "Unknown challenge" }, { status: 404 });
  const { token, adminKey } = await createLink(parsed.data.challenge, parsed.data.label);
  return NextResponse.json({ token, adminKey });
}
