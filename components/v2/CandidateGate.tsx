"use client";

import { useState } from "react";
import type { Challenge } from "@/lib/v2/types";
import { LabRunner } from "@/components/v2/LabRunner";

export function CandidateGate({ challenge, token }: { challenge: Challenge; token: string }) {
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);

  if (ready) {
    return (
      <div>
        <p className="v2-small v2-muted mb-4">Submitting as <strong style={{ color: "var(--ink)" }}>{name}</strong>. Your best attempt is the one they see.</p>
        <LabRunner challenge={challenge} linkToken={token} candidate={name} />
      </div>
    );
  }

  return (
    <form
      className="v2-card v2-card-lg flex flex-col gap-4 md:flex-row md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length >= 2) setReady(true);
      }}
    >
      <div className="flex-1">
        <label htmlFor="cand" className="v2-kicker">Your name, as the employer knows it</label>
        <input id="cand" className="v2-input mt-2" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <button type="submit" className="v2-btn v2-btn-primary" disabled={name.trim().length < 2}>Start the task →</button>
    </form>
  );
}
