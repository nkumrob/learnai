import "server-only";
import OpenAI from "openai";
import { bumpRuns, runsThisMonth } from "./db";

// Live model runs for the labs. Uses the same OpenAI setup as V1 content
// generation. With no key, labs fall back to offline practice mode.
// Costs are capped two ways: per learner per day, and per month overall.

const MODEL = process.env.V2_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";
const DAILY_PER_LEARNER = Number(process.env.V2_DAILY_RUNS ?? 40);
const MONTHLY_CAP = Number(process.env.V2_MONTHLY_RUN_CAP ?? 20000);

export function liveAvailable(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export type RunGate = { ok: true } | { ok: false; reason: "no-key" | "daily-limit" | "monthly-cap" };

export async function gateRun(sessionId: string): Promise<RunGate> {
  if (!liveAvailable()) return { ok: false, reason: "no-key" };
  if ((await runsThisMonth()) >= MONTHLY_CAP) return { ok: false, reason: "monthly-cap" };
  const n = await bumpRuns(sessionId);
  if (n > DAILY_PER_LEARNER) return { ok: false, reason: "daily-limit" };
  return { ok: true };
}

/** Run one filled prompt. Short outputs keep labs fast and cheap. */
export async function complete(prompt: string, system?: string): Promise<string> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const res = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.3,
    max_tokens: 350,
    messages: [
      ...(system ? [{ role: "system" as const, content: system }] : []),
      { role: "user" as const, content: prompt.slice(0, 6000) },
    ],
  });
  return res.choices[0]?.message?.content?.trim() ?? "";
}
