import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { matchTask } from "@/lib/v2/start";
import { saveCustom } from "@/lib/server/v2/db";

const body = z.object({ lens: z.enum(["work", "study", "jobs", "own", "home"]), task: z.string().min(2).max(200) });

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Tell us a task (2-200 characters)." }, { status: 400 });
  const m = matchTask(parsed.data.lens, parsed.data.task);
  await saveCustom({ sessionId: session.id, lens: m.lens, task: m.task, move: m.move, minutes: m.minutes });
  return NextResponse.json({
    move: m.move,
    moveName: m.moveName,
    minutes: m.minutes,
    challenge: { slug: m.challenge.slug, title: m.challenge.title, brief: m.challenge.brief, lab: m.challenge.lab, minutes: m.challenge.minutes },
    alternatives: m.alternatives.map((c) => ({ slug: c.slug, title: c.title, lab: c.lab })),
  });
}
