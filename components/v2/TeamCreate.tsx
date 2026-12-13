"use client";

import { useState } from "react";
import Link from "next/link";
import { CopyButton } from "./CopyButton";

export function TeamCreate() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [made, setMade] = useState<{ token: string; adminKey: string } | null>(null);

  if (made) {
    const origin = window.location.origin;
    const share = `${origin}/v2/teams/${made.token}`;
    const manager = `${share}?key=${made.adminKey}`;
    return (
      <div className="v2-card v2-card-lg v2-pop-in space-y-4">
        <h2 className="v2-h3">{name} is set up.</h2>
        <Row title="Share with your team" url={share} fill="var(--c-green)" />
        <Row title="Your manager view (keep private)" url={manager} fill="var(--c-yellow)" />
        <Link href={`/v2/teams/${made.token}?key=${made.adminKey}`} className="v2-btn v2-btn-ink">Open the manager view →</Link>
      </div>
    );
  }

  return (
    <form
      className="v2-card v2-card-lg flex flex-col gap-4 sm:flex-row sm:items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          const res = await fetch("/api/v2/teams", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          });
          const data = (await res.json()) as { token?: string; adminKey?: string; error?: string };
          if (!res.ok || !data.token || !data.adminKey) throw new Error(data.error ?? "Couldn't create the team.");
          setMade({ token: data.token, adminKey: data.adminKey });
        } catch (e) {
          setErr((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex-1">
        <label htmlFor="team" className="v2-kicker">Team name</label>
        <input id="team" className="v2-input mt-2" required minLength={2} maxLength={80} placeholder="e.g. Customer support" value={name} onChange={(e) => setName(e.target.value)} />
        {err && <p role="alert" className="mt-2 text-sm font-semibold" style={{ color: "var(--bad)" }}>{err}</p>}
      </div>
      <button type="submit" className="v2-btn v2-btn-primary" disabled={busy || name.trim().length < 2}>
        {busy ? "Creating…" : "Start the audit →"}
      </button>
    </form>
  );
}

function Row({ title, url, fill }: { title: string; url: string; fill: string }) {
  return (
    <div className="v2-soft v2-fill p-4" style={{ ["--fill" as string]: fill }}>
      <div className="v2-kicker">{title}</div>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
        <code className="v2-mono min-w-0 flex-1 break-all text-[14px] font-medium">{url}</code>
        <CopyButton text={url} />
      </div>
    </div>
  );
}
