"use client";

import { useMemo, useState } from "react";
import type { Challenge } from "@/lib/v2/types";
import { CopyButton } from "./CopyButton";

interface Group {
  lab: Challenge["lab"];
  name: string;
  color: string;
  items: Pick<Challenge, "slug" | "title" | "brief" | "minutes" | "level">[];
}

export function HireForm({ groups }: { groups: Group[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [made, setMade] = useState<{ token: string; adminKey: string } | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pickedTitle = useMemo(
    () => groups.flatMap((g) => g.items).find((i) => i.slug === picked)?.title,
    [groups, picked],
  );

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return setErr("Pick a challenge first.");
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/v2/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge: picked, label }),
      });
      const data = (await res.json()) as { token?: string; adminKey?: string; error?: string };
      if (!res.ok || !data.token || !data.adminKey) throw new Error(data.error ?? "Couldn't create the link.");
      setMade({ token: data.token, adminKey: data.adminKey });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (made) {
    const candidate = `${origin}/v2/challenge/${made.token}`;
    const results = `${origin}/v2/challenge/${made.token}/results?key=${made.adminKey}`;
    return (
      <div className="v2-card v2-card-lg v2-pop-in">
        <h2 className="v2-h2">Your link is ready.</h2>
        <p className="v2-muted mt-3 font-semibold">{label} · {pickedTitle}</p>
        <LinkRow title="Send this to candidates" url={candidate} fill="var(--c-green)" />
        <LinkRow title="Keep this one private: it shows everyone's work" url={results} fill="var(--c-yellow)" />
        <button type="button" className="v2-btn mt-6" onClick={() => { setMade(null); setPicked(null); setLabel(""); }}>
          Make another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={create} className="space-y-8">
      {groups.map((g) => (
        <fieldset key={g.lab}>
          <legend className="v2-h3 mb-4 flex items-center gap-3">
            <span className="inline-block h-4 w-4 rounded-full" style={{ background: g.color, border: "2px solid var(--line)" }} aria-hidden />
            {g.name}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((c) => {
              const on = picked === c.slug;
              return (
                <label
                  key={c.slug}
                  className={`v2-card v2-card-sm v2-press flex cursor-pointer flex-col gap-2 ${on ? "v2-fill" : ""}`}
                  style={on ? { ["--fill" as string]: g.color } : undefined}
                >
                  <input type="radio" name="challenge" value={c.slug} checked={on} onChange={() => setPicked(c.slug)} className="sr-only" />
                  <span className="flex items-center justify-between gap-2">
                    <span className="v2-tag">Level {c.level}</span>
                    <span className="v2-small">{c.minutes} min</span>
                  </span>
                  <span className="text-lg font-extrabold leading-tight">{c.title}</span>
                  <span className={`text-[14px] font-semibold ${on ? "" : "v2-muted"}`}>{c.brief}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="v2-card v2-card-lg flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <label htmlFor="role" className="v2-kicker">Which role is this for?</label>
          <input id="role" className="v2-input mt-2" required minLength={2} maxLength={80} placeholder="e.g. Marketing coordinator" value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <button type="submit" className="v2-btn v2-btn-primary" disabled={busy || !picked || label.trim().length < 2}>
          {busy ? "Creating…" : "Create the link →"}
        </button>
      </div>
      {err && <p role="alert" className="font-bold" style={{ color: "var(--bad)" }}>{err}</p>}
    </form>
  );
}

function LinkRow({ title, url, fill }: { title: string; url: string; fill: string }) {
  return (
    <div className="v2-soft v2-fill mt-5 p-4" style={{ ["--fill" as string]: fill }}>
      <div className="v2-kicker">{title}</div>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
        <code className="v2-mono min-w-0 flex-1 break-all text-[14px] font-semibold">{url}</code>
        <CopyButton text={url} />
      </div>
    </div>
  );
}
