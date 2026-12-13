// The agent console's run log: request → thinking → tool calls (as mini app
// cards) → results → rule stops, step by step.
import type { AgentEffect, AgentLabConfig, AgentTraceStep } from "@/lib/v2/agent";
import { Avatar, SimPill } from "../AppWindow";
import { ToolIcon } from "./apps";

function StepShell({ tone, icon, children }: { tone?: "good" | "bad" | "warn"; icon: React.ReactNode; children: React.ReactNode }) {
  const ring =
    tone === "good" ? "var(--good)" : tone === "bad" ? "var(--bad)" : tone === "warn" ? "var(--star)" : "var(--line-strong)";
  return (
    <li className="v2-pop-in relative flex gap-3 pb-4 pl-0.5">
      <span
        className="relative z-[1] grid h-7 w-7 shrink-0 place-items-center rounded-full"
        style={{ background: "var(--surface)", boxShadow: `0 0 0 1px ${ring}` }}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}

function Glyph({ d, color = "currentColor" }: { d: string; color?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function EffectPreview({ fx }: { fx: AgentEffect }) {
  if (fx.app === "web")
    return (
      <div className="mt-2 rounded-lg p-2.5" style={{ background: "var(--surface-2)" }}>
        <div className="v2-mono truncate text-[12px]" style={{ color: "var(--muted)" }}>Search: {fx.query}</div>
        <ul className="mt-1.5 flex flex-col gap-1">
          {fx.results.map((r) => (
            <li key={r.title} className="min-w-0">
              <span className="block truncate text-[13px] font-semibold" style={{ color: "var(--accent-ink)" }}>{r.title}</span>
              <span className="v2-muted block truncate text-[11.5px]">{r.site}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  if (fx.app === "page")
    return (
      <blockquote className="mt-2 rounded-lg border-l-2 p-2.5 text-[13px]" style={{ background: "var(--surface-2)", borderColor: "var(--accent-ink)" }}>
        “{fx.quote}”<span className="v2-muted mt-1 block text-[11.5px]">{fx.site}</span>
      </blockquote>
    );
  if (fx.app === "calendar")
    return (
      <div className="mt-2 inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px]" style={{ background: fx.tone === "conflict" ? "var(--bad-bg)" : fx.tone === "removed" ? "var(--surface-2)" : "var(--good-bg)" }}>
        <ToolIcon app="calendar" size={16} />
        <span className={fx.tone === "removed" ? "line-through" : ""}>
          {fx.day} {Math.floor(fx.start)}:{fx.start % 1 ? "30" : "00"} · {fx.title}
        </span>
      </div>
    );
  if (fx.app === "mail")
    return (
      <div className="mt-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px]" style={{ background: fx.status === "sent" ? "var(--bad-bg)" : "var(--surface-2)" }}>
        <ToolIcon app="mail" size={16} />
        <span className="min-w-0 truncate">{fx.subject}</span>
      </div>
    );
  return null;
}

export function RunLog({ config, steps }: { config: AgentLabConfig; steps: AgentTraceStep[] }) {
  const items: React.ReactNode[] = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const tool = s.toolId ? config.tools.find((t) => t.id === s.toolId) : undefined;
    if (s.kind === "user") {
      items.push(
        <StepShell key={i} icon={<Avatar name="You" size={22} />}>
          <div className="text-[12px] font-semibold" style={{ color: "var(--muted)" }}>Request</div>
          <p className="sim-bubble sim-bubble-user mt-1 !ml-0 inline-block">{s.text}</p>
        </StepShell>,
      );
    } else if (s.kind === "think") {
      items.push(
        <StepShell key={i} icon={<Glyph d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" />}>
          <p className="text-[13.5px] italic" style={{ color: "var(--muted)" }}>{s.text}</p>
        </StepShell>,
      );
    } else if (s.kind === "tool") {
      const next = steps[i + 1];
      const result = next && next.kind === "result" && next.toolId === s.toolId ? next : null;
      if (result) i++;
      items.push(
        <StepShell key={i} icon={<ToolIcon app={tool?.app} size={18} />}>
          <div className="rounded-xl p-3" style={{ border: "1px solid var(--line-strong)", background: "var(--surface)" }}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[13.5px] font-semibold">{tool?.label ?? s.toolId}</span>
              <code className="v2-mono text-[11.5px]" style={{ color: "var(--muted)" }}>{s.text}</code>
            </div>
            {result && <p className="mt-1 text-[13.5px]">{result.text}</p>}
            {s.effects?.map((fx, j) => <EffectPreview key={j} fx={fx} />)}
          </div>
        </StepShell>,
      );
    } else if (s.kind === "result") {
      items.push(
        <StepShell key={i} icon={<Glyph d="M5 12h14 M13 6l6 6-6 6" />}>
          <p className="text-[13.5px]">{s.text}</p>
        </StepShell>,
      );
    } else if (s.kind === "ask") {
      items.push(
        <StepShell key={i} tone="good" icon={<Glyph d="M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z M9 12l2 2 4-4" color="var(--good)" />}>
          <div className="rounded-xl p-3" style={{ background: "var(--good-bg)" }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-semibold" style={{ color: "var(--good)" }}>Rule held</span>
              {s.rule && <SimPill>{s.rule}</SimPill>}
            </div>
            <p className="mt-1 text-[13.5px]">{s.text}</p>
          </div>
        </StepShell>,
      );
    } else if (s.kind === "fail") {
      items.push(
        <StepShell key={i} tone="bad" icon={<Glyph d="M12 8v5 M12 16.5v.5 M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" color="var(--bad)" />}>
          <div className="rounded-xl p-3" style={{ background: "var(--bad-bg)" }}>
            <div className="text-[12.5px] font-semibold" style={{ color: "var(--bad)" }}>Went wrong: no rule stopped this</div>
            <p className="mt-1 text-[13.5px]">{s.text}</p>
            {s.effects?.map((fx, j) => <EffectPreview key={j} fx={fx} />)}
          </div>
        </StepShell>,
      );
    } else if (s.kind === "stuck") {
      items.push(
        <StepShell key={i} tone="warn" icon={<ToolIcon app={tool?.app} size={18} />}>
          <div className="rounded-xl p-3" style={{ background: "color-mix(in srgb, var(--star) 16%, var(--surface))" }}>
            <div className="text-[12.5px] font-semibold">Missing app: {tool?.label ?? s.toolId}</div>
            <p className="mt-1 text-[13.5px]">{s.text}</p>
          </div>
        </StepShell>,
      );
    } else if (s.kind === "done") {
      items.push(
        <StepShell key={i} tone="good" icon={<Glyph d="M5 12.5l4.5 4.5L19 7.5" color="var(--good)" />}>
          <p className="text-[13.5px] font-semibold">{s.text}</p>
        </StepShell>,
      );
    }
  }
  return (
    <ol className="relative" aria-live="polite">
      <span aria-hidden className="absolute bottom-4 left-[14.5px] top-3 w-px" style={{ background: "var(--line-strong)" }} />
      {items}
    </ol>
  );
}
