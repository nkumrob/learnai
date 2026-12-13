"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

/** Reveals `text` like an assistant typing (about a second, whatever the
 *  length). Instant with reduced motion. Key the caller by text to restart. */
export function useTyped(text: string): { shown: string; done: boolean } {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let i = 0;
    const step = Math.max(2, Math.ceil(text.length / 70));
    const id = window.setInterval(() => {
      i += step;
      setN(Math.min(i, text.length));
      if (i >= text.length) window.clearInterval(id);
    }, 16);
    return () => window.clearInterval(id);
  }, [text, reduce]);
  if (reduce) return { shown: text, done: true };
  return { shown: text.slice(0, n), done: n >= text.length };
}
