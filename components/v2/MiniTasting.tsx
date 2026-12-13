"use client";

import { useState } from "react";
import Link from "next/link";
import type { TastingItem } from "@/lib/v2/types";

// One playable tasting round for the homepage. Not graded or stored.
export function MiniTasting({ item }: { item: TastingItem }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === item.answer;
  return (
    <div>
      <p className="v2-muted text-[17px] font-medium">{item.context}</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {item.options.map((o, n) => (
          <button
            key={n}
            type="button"
            className="v2-option"
            style={{ alignItems: "flex-start", minHeight: 120, fontSize: 17, lineHeight: 1.45, color: "var(--ink)" }}
            data-state={picked === null ? undefined : n === item.answer ? "right" : n === picked ? "wrong" : undefined}
            aria-pressed={picked === n}
            onClick={() => picked === null && setPicked(n)}
          >
            <span className="v2-key">{"AB"[n]}</span>
            <span>{o}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 min-h-[56px]" aria-live="polite">
        {picked !== null && (
          <div className="v2-pop-in flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-lg font-semibold">
              <span className="v2-accent-text">{right ? "Nice eye. " : "Careful. "}</span>
              {item.why}
            </p>
            <Link href="/v2/labs/spot-the-fake" className="v2-btn v2-btn-primary shrink-0">Play 5 rounds →</Link>
          </div>
        )}
      </div>
    </div>
  );
}
