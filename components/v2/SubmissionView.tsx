import { CopyButton } from "./CopyButton";

// Renders any lab submission readably: a prompt as mono text, tasting answers
// as a list, other lab configs (workflow, agent, RAG) as labelled fields.

import { submissionText, type Obj } from "@/lib/v2/summary";

function label(k: string) {
  return k.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function SubmissionView({ submission }: { submission: unknown }) {
  const prompt = submissionText(submission);
  if (prompt) {
    return (
      <div className="v2-soft p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="v2-kicker">The prompt</span>
          <CopyButton text={prompt} label="Copy prompt" />
        </div>
        <pre className="v2-mono whitespace-pre-wrap break-words text-[15px] leading-relaxed">{prompt}</pre>
      </div>
    );
  }
  if (!submission || typeof submission !== "object") {
    return <p className="v2-muted v2-small">No details saved for this attempt.</p>;
  }
  return (
    <div className="v2-soft space-y-3 p-4">
      {Object.entries(submission as Obj).map(([k, v]) => (
        <div key={k}>
          <div className="v2-kicker mb-1">{label(k)}</div>
          <Value v={v} />
        </div>
      ))}
    </div>
  );
}

function Value({ v }: { v: unknown }) {
  if (v == null) return <span className="v2-muted v2-small">none</span>;
  if (typeof v === "string") return <p className="v2-mono whitespace-pre-wrap break-words text-[15px]">{v}</p>;
  if (typeof v === "number" || typeof v === "boolean") return <span className="font-semibold">{String(v)}</span>;
  if (Array.isArray(v)) {
    return (
      <ol className="space-y-1.5">
        {v.map((item, i) => (
          <li key={i} className="flex gap-2 text-[15px]">
            <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-yellow)" }}>{i + 1}</span>
            <span className="min-w-0 break-words font-medium">
              {item && typeof item === "object"
                ? Object.entries(item as Obj)
                    .filter(([, x]) => x != null && typeof x !== "object")
                    .map(([k, x]) => `${label(k)}: ${String(x)}`)
                    .join(" · ") || JSON.stringify(item)
                : String(item)}
            </span>
          </li>
        ))}
      </ol>
    );
  }
  return <pre className="v2-mono whitespace-pre-wrap break-words text-[14px]">{JSON.stringify(v, null, 2)}</pre>;
}
