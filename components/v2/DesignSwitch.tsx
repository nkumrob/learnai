"use client";

import { useEffect, useRef, useState } from "react";

// Flips between the two V2 designs instantly and remembers the choice.
export function DesignSwitch({ initial }: { initial: "pop" | "clay" }) {
  const [design, setDesign] = useState(initial);
  const first = useRef(true);
  useEffect(() => {
    document.getElementById("v2-root")?.setAttribute("data-design", design);
    if (first.current) { first.current = false; return; }
    window.document.cookie = `v2design=${design}; path=/; max-age=31536000; samesite=lax`;
  }, [design]);
  const pick = (d: "pop" | "clay") => setDesign(d);
  return (
    <div role="group" aria-label="Design" className="flex items-center gap-1 rounded-full p-1" style={{ background: "var(--surface-2)" }}>
      {(["pop", "clay"] as const).map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={design === d}
          onClick={() => pick(d)}
          className="rounded-full px-3 py-1.5 text-sm font-medium"
          style={design === d ? { background: "var(--ink)", color: "var(--bg)" } : { color: "var(--ink)" }}
        >
          {d === "pop" ? "Paper" : "Studio"}
        </button>
      ))}
    </div>
  );
}
