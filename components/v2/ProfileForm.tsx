"use client";

import { useState } from "react";
import Link from "next/link";

export function ProfileForm({ initialName, initialPublic, handle: initialHandle }: { initialName: string; initialPublic: boolean; handle: string | null }) {
  const [name, setName] = useState(initialName);
  const [isPublic, setPublic] = useState(initialPublic);
  const [handle, setHandle] = useState(initialHandle);
  const [msg, setMsg] = useState<string | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/v2/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: name, isPublic }),
    });
    const data = (await res.json()) as { handle?: string; error?: string };
    if (data.handle) { setHandle(data.handle); setMsg("Saved."); } else setMsg(data.error ?? "Couldn't save.");
  }
  return (
    <form onSubmit={save} className="grid gap-3">
      <label htmlFor="pname" className="v2-kicker">Name on your portfolio</label>
      <input id="pname" className="v2-input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ama Mensah" />
      <label className="flex min-h-[44px] items-center gap-3 font-medium">
        <input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} className="h-5 w-5 accent-[var(--ink)]" />
        Anyone with the link can see it
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="v2-btn v2-btn-ink v2-btn-sm" disabled={name.trim().length < 2}>{handle ? "Update" : "Create my portfolio"}</button>
        {handle && <Link href={`/v2/p/${handle}`} className="font-semibold underline">learnai.to/v2/p/{handle}</Link>}
        {msg && <span className="v2-small" role="status">{msg}</span>}
      </div>
    </form>
  );
}
