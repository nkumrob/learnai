import { NextResponse } from "next/server";
import { z } from "zod";
import { addTeamTask, getTeam } from "@/lib/server/v2/db";
import { matchMove } from "@/lib/v2/moves";

const body = z.object({
  member: z.string().trim().min(1).max(60),
  task: z.string().trim().min(3).max(200),
  minutes: z.number().int().min(0).max(600),
});

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const team = await getTeam(token);
  if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Add your name and a task." }, { status: 400 });
  const move = matchMove(parsed.data.task);
  await addTeamTask(token, parsed.data.member, parsed.data.task, move, parsed.data.minutes);
  return NextResponse.json({ move });
}
