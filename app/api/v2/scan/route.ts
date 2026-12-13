import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { saveScan } from "@/lib/server/v2/db";
import { scoreScan } from "@/lib/v2/scan";

const body = z.object({
  lens: z.enum(["work", "study", "jobs", "own", "home"]),
  tools: z.array(z.string().max(30)).max(10),
  answers: z
    .array(z.object({ id: z.string().max(40), choice: z.number().int().min(0).max(9), confidence: z.union([z.literal(0), z.literal(1), z.literal(2)]) }))
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That scan didn't come through. Try again." }, { status: 400 });
  const { lens, tools, answers } = parsed.data;
  // Scored on the server from the raw answers; the client's view is never trusted.
  const result = scoreScan(answers, lens);
  await saveScan(session.id, lens, tools, answers, result);
  return NextResponse.json({ ok: true });
}
