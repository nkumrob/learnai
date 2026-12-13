import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/server/session";
import { complete, gateRun } from "@/lib/server/v2/ai";
import { fillPrompt } from "@/lib/v2/promptGrade";

// Run a learner's prompt on their own material. Not graded, not stored.
const body = z.object({ prompt: z.string().min(1).max(4000), input: z.string().min(1).max(4000) });

export async function POST(req: Request) {
  const session = await requireSession();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Add a prompt and some text." }, { status: 400 });
  const gate = await gateRun(session.id);
  if (!gate.ok) return NextResponse.json({ gate: gate.reason }, { status: 200 });
  try {
    const output = await complete(fillPrompt(parsed.data.prompt, parsed.data.input));
    return NextResponse.json({ output });
  } catch {
    return NextResponse.json({ error: "The model didn't answer. Try again." }, { status: 502 });
  }
}
