"use client";

import { useState } from "react";
import Link from "next/link";
import type { TastingItem } from "@/lib/v2/types";

// Spaced review: items you missed come back. Right answers return in a week.
export function ReviewDeck({ items }: { items: TastingItem[] }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  if (!items.length || i >= items.length) {
    return (
      <div className="v2-card v2-card-lg text-center">
        <div className="v2-h3">{items.length ? `Review done: ${score}/${items.length}` : "Nothing to review right now"}</div>
        <p className="v2-muted mt-2 font-semibold">Missed items come back in 2 days, right ones in a week.</p>
        <Link href="/v2/skills" className="v2-btn mt-5">Back to my progress</Link>
      </div>
    );
  }
  const it = items[i];
  async function pick(n: number) {
    if (picked !== null) return;
    setPicked(n);
    if (n === it.answer) setScore((s) => s + 1);
    await fetch("/api/v2/review", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemId: it.id, answer: n }) });
  }
  return (
    <div className="v2-card v2-card-lg">
      <div className="v2-kicker v2-muted">Review {i + 1} of {items.length}</div>
      <p className="mt-2 text-[17px] font-semibold">{it.context}</p>
      <div className="mt-4 grid gap-2.5">
        {it.options.map((o, n) => (
          <button key={n} type="button" className="v2-option" aria-pressed={picked === n} onClick={() => pick(n)}
            data-state={picked === null ? undefined : n === it.answer ? "right" : n === picked ? "wrong" : undefined}>
            <span className="v2-key">{"ABCD"[n]}</span><span>{o}</span>
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="v2-pop-in mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="font-semibold">{it.why}</p>
          <button type="button" className="v2-btn v2-btn-primary" onClick={() => { setI(i + 1); setPicked(null); }}>Next →</button>
        </div>
      )}
    </div>
  );
}
