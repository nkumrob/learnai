import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { upsertProfile } from "@/lib/server/v2/db";

const body = z.object({
  displayName: z.string().trim().min(2).max(40),
  isPublic: z.boolean(),
  lens: z.enum(["work", "study", "jobs", "own", "home"]).nullable().optional(),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Use 2-40 characters for your name." }, { status: 400 });
  const p = await upsertProfile(session.id, parsed.data.displayName, parsed.data.isPublic, parsed.data.lens ?? null);
  return NextResponse.json({ handle: p.handle });
}
