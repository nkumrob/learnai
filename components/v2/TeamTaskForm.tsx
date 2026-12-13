"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MOVE_BY_ID, formatMinutes } from "@/lib/v2/moves";
import type { MoveId } from "@/lib/v2/types";

interface Suggestion { slug: string; title: string }

export function TeamTaskForm({ token, suggestions }: { token: string; suggestions: Record<string, Suggestion | null> }) {
  const router = useRouter();
  const [member, setMember] = useState("");
  const [task, setTask] = useState("");
  const [minutes, setMinutes] = useState(120);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [added, setAdded] = useState<{ task: string; move: MoveId }[]>([]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <form
        className="v2-card v2-card-lg space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            const res = await fetch(`/api/v2/teams/${token}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ member, task, minutes }),
            });
            const data = (await res.json()) as { move?: MoveId; error?: string };
            if (!res.ok || !data.move) throw new Error(data.error ?? "Couldn't add that.");
            setAdded((a) => [{ task, move: data.move! }, ...a]);
            setTask("");
            router.refresh();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div>
          <label htmlFor="member" className="v2-kicker">Your name</label>
          <input id="member" className="v2-input mt-2" required maxLength={60} autoComplete="given-name" value={member} onChange={(e) => setMember(e.target.value)} />
        </div>
        <div>
          <label htmlFor="task" className="v2-kicker">What&apos;s eating your week?</label>
          <input id="task" className="v2-input mt-2" required minLength={3} maxLength={200} placeholder="e.g. answering the same supplier emails" value={task} onChange={(e) => setTask(e.target.value)} />
        </div>
        <div>
          <label htmlFor="mins" className="v2-kicker flex justify-between">
            <span>Roughly how long a week?</span>
            <span className="v2-display text-xl">{formatMinutes(minutes)}</span>
          </label>
          <input id="mins" type="range" min={15} max={600} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="mt-3 w-full accent-[var(--ink)]" />
        </div>
        <button type="submit" className="v2-btn v2-btn-primary v2-btn-block" disabled={busy || !member.trim() || task.trim().length < 3}>
          {busy ? "Adding…" : "Add this task"}
        </button>
        {err && <p role="alert" className="text-sm font-semibold" style={{ color: "var(--bad)" }}>{err}</p>}
        <p className="v2-small v2-muted">Add as many as you like. Don&apos;t include private or customer details.</p>
      </form>

      <div aria-live="polite" className="space-y-3">
        {added.length === 0 ? (
          <div className="v2-soft p-5">
            <p className="text-lg font-semibold">Each task gets matched to the AI skill that helps most.</p>
          </div>
        ) : (
          added.map((a, i) => {
            const m = MOVE_BY_ID[a.move];
            const s = suggestions[a.move];
            return (
              <div key={i} className="v2-card v2-card-sm v2-fill v2-pop-in" style={{ ["--fill" as string]: m.color }}>
                <div className="v2-small">{a.task}</div>
                <div className="mt-1 text-lg font-semibold">{m.name}</div>
                {s && (
                  <Link href={`/v2/labs/${s.slug}`} className="mt-2 inline-block text-sm font-semibold underline">
                    Practise: {s.title} →
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
