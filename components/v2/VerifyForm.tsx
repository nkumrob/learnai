"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Accepts a full certificate URL (…/verify/<token>) or just the code. */
export function extractToken(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  const m = s.match(/verify\/([A-Za-z0-9_-]+)/);
  const token = m ? m[1] : s.replace(/^.*\//, "");
  return /^[A-Za-z0-9_-]{4,}$/.test(token) ? token : null;
}

export function VerifyForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="v2-card v2-card-lg flex flex-col gap-4 md:flex-row md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const t = extractToken(value);
        if (!t) return setErr("That doesn't look like a certificate link or code.");
        router.push(`/verify/${t}`);
      }}
    >
      <div className="flex-1">
        <label htmlFor="cert" className="v2-kicker">Certificate link or code</label>
        <input id="cert" className="v2-input mt-2" placeholder="https://learnai.to/verify/…" value={value} onChange={(e) => { setValue(e.target.value); setErr(null); }} />
        {err && <p role="alert" className="mt-2 text-sm font-semibold" style={{ color: "var(--bad)" }}>{err}</p>}
      </div>
      <button type="submit" className="v2-btn v2-btn-primary" disabled={!value.trim()}>Check it →</button>
    </form>
  );
}
