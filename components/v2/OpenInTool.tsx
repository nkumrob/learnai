"use client";

import { useState } from "react";

// Take what you built into the AI tool you actually use. We copy the prompt
// and open a fresh chat; nothing is put in the URL.
const TOOLS = [
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Claude", url: "https://claude.ai/new" },
  { name: "Gemini", url: "https://gemini.google.com/app" },
  { name: "Copilot", url: "https://copilot.microsoft.com/" },
];

export function OpenInTool({ prompt, preferred = [] }: { prompt: string; preferred?: string[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const text = prompt.replaceAll("{{input}}", "[paste your own text here]");
  const ordered = [...TOOLS].sort((a, b) => Number(preferred.includes(b.name)) - Number(preferred.includes(a.name)));

  async function go(t: (typeof TOOLS)[number]) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(t.name);
    } catch {
      setCopied(null);
    }
    window.open(t.url, "_blank", "noopener,noreferrer");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {ordered.map((t) => (
          <button key={t.name} type="button" className="v2-btn v2-btn-sm" onClick={() => void go(t)}>
            {t.name} ↗
          </button>
        ))}
      </div>
      <p className="v2-small v2-muted mt-2" aria-live="polite">
        {copied ? `Prompt copied. Paste it into ${copied} and swap in your own text.` : "We copy your prompt and open a new chat. Paste, then use your own text."}
      </p>
    </div>
  );
}
