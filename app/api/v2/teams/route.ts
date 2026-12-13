import { NextResponse } from "next/server";
import { z } from "zod";
import { createTeam } from "@/lib/server/v2/db";

const body = z.object({ name: z.string().trim().min(2).max(80) });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Give your team a name." }, { status: 400 });
  const { token, adminKey } = await createTeam(parsed.data.name);
  return NextResponse.json({ token, adminKey });
}
