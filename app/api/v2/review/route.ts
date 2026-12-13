import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { recordReview } from "@/lib/server/v2/db";
import { TASTING_ITEMS } from "@/lib/v2/content/tasting";

const body = z.object({ itemId: z.string().max(40), answer: z.number().int() });

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const item = TASTING_ITEMS.find((i) => i.id === parsed.data.itemId);
  if (!item) return NextResponse.json({ error: "Unknown item" }, { status: 404 });
  const correct = parsed.data.answer === item.answer;
  await recordReview(session.id, item.id, correct);
  return NextResponse.json({ correct, answer: item.answer, why: item.why });
}
