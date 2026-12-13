import { NextResponse } from "next/server";
import { z } from "zod";
import { bumpFork, getPublished } from "@/lib/server/v2/db";

const body = z.object({ slug: z.string().min(1).max(120) });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const item = await getPublished(parsed.data.slug);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await bumpFork(item.slug);
  return NextResponse.json({ href: `/v2/labs/${item.challenge}?fork=${encodeURIComponent(item.slug)}` });
}
