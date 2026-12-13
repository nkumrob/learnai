"use client";

import { AppWindow, Avatar, SheetGrid, SimPill } from "../AppWindow";

// Where a prompt's output ends up in real life: a reply draft in Mail, a
// message in Team Chat, a Docs page, or a row in Sheets.

export type DestApp = "mail" | "chat" | "docs" | "sheets";

/** Renders a markdown pipe table if the text has one; otherwise plain text. */
function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  const tableLines = lines.filter((l) => /^\s*\|.*\|\s*$/.test(l));
  if (tableLines.length >= 2) {
    const rows = tableLines
      .filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l))
      .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
    const [head, ...body] = rows;
    const before = lines.slice(0, lines.indexOf(tableLines[0])).join("\n").trim();
    const after = lines.slice(lines.indexOf(tableLines[tableLines.length - 1]) + 1).join("\n").trim();
    return (
      <div className="grid gap-3 text-[14.5px] leading-relaxed">
        {before && <p className="whitespace-pre-wrap">{before}</p>}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr>{head.map((h, i) => <th key={i} className="border-b px-2.5 py-2 text-left font-semibold" style={{ borderColor: "var(--line-strong)" }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {body.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j} className="border-b px-2.5 py-2 align-top" style={{ borderColor: "var(--line)" }}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        {after && <p className="whitespace-pre-wrap">{after}</p>}
      </div>
    );
  }
  return <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed">{text}</p>;
}

function parseJson(text: string): Record<string, unknown> | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const o = JSON.parse(m[0]) as unknown;
    return o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function Destination({ app, title, output }: { app: DestApp; title: string; output: string }) {
  if (app === "mail") {
    return (
      <AppWindow app="mail" title={title} status={<SimPill>Draft</SimPill>}>
        {[["To", "Customer"], ["Subject", "Re: your message"]].map(([k, v]) => (
          <div key={k} className="flex gap-3 border-b px-4 py-2 text-[13px]" style={{ borderColor: "var(--line)" }}>
            <span className="v2-muted w-16">{k}</span>
            <span>{v}</span>
          </div>
        ))}
        <div className="px-4 py-4"><RichText text={output} /></div>
        <div className="flex justify-end px-4 pb-4">
          <span className="inline-flex min-h-[34px] items-center rounded-full px-4 text-[13px] font-semibold" style={{ background: "var(--accent)", color: "var(--on-accent)", opacity: 0.55 }} aria-hidden>
            Send
          </span>
        </div>
      </AppWindow>
    );
  }
  if (app === "chat") {
    return (
      <AppWindow app="chat" title={title}>
        <div className="flex gap-3 p-4">
          <Avatar name="You" size={32} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-[14px] font-semibold">You</span>
              <span className="v2-small v2-muted">just now</span>
            </div>
            <div className="mt-1"><RichText text={output} /></div>
          </div>
        </div>
      </AppWindow>
    );
  }
  if (app === "sheets") {
    const obj = parseJson(output);
    return (
      <AppWindow app="sheets" title={title} toolbar={<span className="v2-small v2-muted">New row added from the assistant&apos;s JSON</span>}>
        {obj ? (
          <SheetGrid columns={Object.keys(obj)} rows={[Object.values(obj).map((v) => (v === null ? "" : String(v)))]} highlight={[0]} emptyRows={2} />
        ) : (
          <p className="v2-muted p-4 text-[14px]">No JSON object to add: the sheet can&apos;t read this output.</p>
        )}
      </AppWindow>
    );
  }
  return (
    <AppWindow app="docs" title={title}>
      <div className="px-5 py-5 sm:px-8"><RichText text={output} /></div>
    </AppWindow>
  );
}
