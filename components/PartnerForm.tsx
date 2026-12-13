"use client";

import { useState } from "react";

type Phase = "ask" | "sending" | "sent" | "error";

const INTERESTS = [
  { value: "partnership", label: "Partnering with LearnAI" },
  { value: "training", label: "AI training for our organization" },
  { value: "other", label: "Something else" },
] as const;

const field =
  "mt-2 w-full rounded-[var(--r-md)] border border-line bg-paper px-4 py-3 text-base text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none disabled:opacity-60";

export function PartnerForm() {
  const [phase, setPhase] = useState<Phase>("ask");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setPhase("sending");
    setError(null);
    try {
      const res = await fetch("/api/partner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setPhase("error");
        return;
      }
      setPhase("sent");
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setPhase("error");
    }
  }

  if (phase === "sent") {
    return (
      <div className="card p-7" role="status">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
          Thanks, we got your message.
        </h2>
        <p className="mt-2 text-ink-2">
          We&apos;ll reply by email within a few working days.
        </p>
      </div>
    );
  }

  const busy = phase === "sending";

  return (
    <form onSubmit={submit} className="card space-y-5 p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block font-medium text-ink">
          Your name
          <input name="name" required maxLength={120} autoComplete="name" disabled={busy} className={field} />
        </label>
        <label className="block font-medium text-ink">
          Work email
          <input name="email" type="email" required maxLength={320} autoComplete="email" disabled={busy} className={field} />
        </label>
      </div>
      <label className="block font-medium text-ink">
        Organization
        <input name="organization" required maxLength={200} autoComplete="organization" disabled={busy} className={field} />
      </label>
      <label className="block font-medium text-ink">
        I&apos;m interested in
        <select name="interest" required defaultValue="partnership" disabled={busy} className={field}>
          {INTERESTS.map((i) => (
            <option key={i.value} value={i.value}>
              {i.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block font-medium text-ink">
        Message
        <textarea
          name="message"
          required
          maxLength={4000}
          rows={5}
          placeholder="Tell us a little about your organization and what you have in mind."
          disabled={busy}
          className={field}
        />
      </label>

      {/* Honeypot: hidden from people, bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn-primary w-full justify-center disabled:opacity-60">
        {busy ? "Sending…" : "Send message →"}
      </button>
    </form>
  );
}
