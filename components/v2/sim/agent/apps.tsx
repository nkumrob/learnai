// App windows the Agent Lab drives: a week calendar, a mailbox and a notes doc.
// They start from the scenario's "world" and change as the agent's steps play.
import type { AgentApp, AgentEffect, CalEvent, Day, InboxMail } from "@/lib/v2/agent";
import { AppIcon, AppWindow, Avatar, SimPill, SimRow } from "../AppWindow";

/** Icon for any tool's app, including ones outside the shared app set. */
export function ToolIcon({ app, size = 22 }: { app?: AgentApp; size?: number }) {
  if (app === "calendar" || app === "mail" || app === "docs" || app === "chat") return <AppIcon app={app} size={size} />;
  if (app === "contacts") return <AppIcon app="crm" size={size} />;
  const path =
    app === "files"
      ? "M3 7h7l2 2h9v10H3z"
      : "M12 3a9 9 0 100 18 9 9 0 000-18z M3 12h18 M12 3c3 3.2 3 14.8 0 18 M12 3c-3 3.2-3 14.8 0 18";
  const bg = app === "files" ? "#5a6473" : "#2b7a8c";
  return (
    <span className="inline-grid shrink-0 place-items-center" style={{ width: size, height: size, borderRadius: size * 0.28, background: bg }} aria-hidden>
      <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  );
}

// ---------------------------------------------------------------- calendar

const DAYS: Day[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const START = 9;
const END = 17;
const ROW = 34;

type CalItem = CalEvent & { state: "existing" | "new" | "conflict" | "removed"; half?: "left" | "right" };

function fmt(h: number) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${hh}:${mm ? String(mm).padStart(2, "0") : "00"}`;
}

export function buildCalendar(base: CalEvent[], effects: AgentEffect[]): CalItem[] {
  const items: CalItem[] = base.map((e) => ({ ...e, state: "existing" }));
  for (const fx of effects) {
    if (fx.app !== "calendar") continue;
    if (fx.tone === "removed") {
      const hit = items.find((i) => i.day === fx.day && i.start === fx.start && i.title === fx.title && i.state === "existing");
      if (hit) hit.state = "removed";
      continue;
    }
    const item: CalItem = { day: fx.day, start: fx.start, end: fx.end, title: fx.title, state: fx.tone };
    if (fx.tone === "conflict") {
      item.half = "right";
      for (const other of items)
        if (other.day === fx.day && other.state !== "removed" && other.start < fx.end && fx.start < other.end) other.half = "left";
    }
    items.push(item);
  }
  return items;
}

const CAL_STYLE: Record<CalItem["state"], React.CSSProperties> = {
  existing: { background: "var(--c-blue)", color: "var(--on-color)", borderLeft: "3px solid color-mix(in srgb, #2f6fde 70%, transparent)" },
  new: { background: "var(--good-bg)", color: "var(--ink)", borderLeft: "3px solid var(--good)", boxShadow: "0 0 0 1px var(--good)" },
  conflict: { background: "var(--bad-bg)", color: "var(--ink)", borderLeft: "3px solid var(--bad)", boxShadow: "0 0 0 1px var(--bad)" },
  removed: { background: "transparent", color: "var(--muted)", border: "1px dashed var(--line-strong)", textDecoration: "line-through", opacity: 0.75 },
};

export function CalendarWindow({ items, live }: { items: CalItem[]; live?: boolean }) {
  const conflict = items.some((i) => i.state === "conflict");
  return (
    <AppWindow
      app="calendar"
      title="This week"
      status={conflict ? <SimPill tone="bad">Double-booked</SimPill> : live ? <SimPill tone="busy">Agent working</SimPill> : null}
    >
      <div className="grid text-[11px]" style={{ gridTemplateColumns: `38px repeat(5, minmax(0, 1fr))` }}>
        <span />
        {DAYS.map((d) => (
          <span key={d} className="border-b py-1.5 text-center font-semibold" style={{ borderColor: "var(--line)" }}>{d}</span>
        ))}
        <div className="relative" style={{ height: (END - START) * ROW }}>
          {Array.from({ length: END - START }).map((_, i) => (
            <span key={i} className="v2-muted absolute right-1.5 -translate-y-1/2 text-[10px]" style={{ top: i * ROW }}>
              {i === 0 ? "" : START + i}
            </span>
          ))}
        </div>
        {DAYS.map((d) => (
          <div key={d} className="relative border-l" style={{ height: (END - START) * ROW, borderColor: "var(--line)" }}>
            {Array.from({ length: END - START }).map((_, i) => (
              <span key={i} className="absolute inset-x-0 border-t" style={{ top: i * ROW, borderColor: "var(--line)" }} />
            ))}
            {items
              .filter((e) => e.day === d)
              .map((e, i) => (
                <div
                  key={`${e.title}-${e.start}-${i}`}
                  className={`absolute overflow-hidden rounded-md px-1.5 py-1 leading-tight ${e.state === "new" || e.state === "conflict" ? "v2-pop-in" : ""}`}
                  style={{
                    top: (e.start - START) * ROW + 1,
                    height: Math.max(18, (e.end - e.start) * ROW - 2),
                    left: e.half === "right" ? "50%" : 2,
                    right: e.half === "left" ? "50%" : 2,
                    ...CAL_STYLE[e.state],
                  }}
                  title={`${e.title}, ${fmt(e.start)}-${fmt(e.end)}`}
                >
                  <span className="block truncate font-semibold">{e.title}</span>
                  {e.end - e.start >= 1 && <span className="block truncate opacity-75">{fmt(e.start)}</span>}
                </div>
              ))}
          </div>
        ))}
      </div>
    </AppWindow>
  );
}

// ---------------------------------------------------------------- mail

type MailFx = Extract<AgentEffect, { app: "mail" }>;

const MAIL_STATUS: Record<MailFx["status"], { label: string; tone: "neutral" | "good" | "bad" | "busy" }> = {
  draft: { label: "Draft", tone: "neutral" },
  held: { label: "Waiting for your OK", tone: "busy" },
  sent: { label: "Sent", tone: "bad" },
  flagged: { label: "Flagged for you", tone: "good" },
};

export function MailWindow({ inbox, effects }: { inbox?: InboxMail[]; effects: AgentEffect[] }) {
  const mails = effects.filter((e): e is MailFx => e.app === "mail");
  const latest = mails[mails.length - 1];
  const folder = latest ? (latest.status === "sent" ? "Sent" : latest.status === "flagged" ? "Flagged" : "Drafts") : "Inbox";
  return (
    <AppWindow
      app="mail"
      title={folder}
      sidebar={
        <nav className="flex flex-col gap-0.5" aria-label="Folders">
          {["Inbox", "Drafts", "Sent", "Flagged"].map((f) => (
            <SimRow key={f} as="div" active={f === folder}>
              <span>{f}</span>
            </SimRow>
          ))}
        </nav>
      }
    >
      {latest ? (
        <article key={`${latest.subject}-${latest.status}`} className="v2-pop-in p-4">
          <div className="flex flex-wrap items-center gap-2">
            <SimPill tone={MAIL_STATUS[latest.status].tone}>{MAIL_STATUS[latest.status].label}</SimPill>
            {latest.flag && <SimPill tone="bad">{latest.flag}</SimPill>}
          </div>
          <h4 className="mt-3 text-[15px] font-semibold">{latest.subject}</h4>
          <p className="v2-muted mt-0.5 text-[13px]">To: {latest.to}</p>
          <p className="mt-3 rounded-lg p-3 text-[14px] leading-relaxed" style={{ background: "var(--surface-2)" }}>{latest.body}</p>
          {latest.status === "held" && (
            <div className="mt-3 flex gap-2" aria-hidden>
              <span className="sim-pill">Send</span>
              <span className="sim-pill">Edit</span>
            </div>
          )}
        </article>
      ) : inbox?.length ? (
        <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
          {inbox.map((m) => (
            <li key={m.id} className="flex gap-3 px-3 py-2.5" style={{ borderColor: "var(--line)" }}>
              <Avatar name={m.from} size={28} />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold">{m.from}</span>
                <span className="block truncate text-[13px]">{m.subject}</span>
                <span className="v2-muted block truncate text-[12.5px]">{m.preview}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="v2-muted p-4 text-[13.5px]">Nothing sent yet.</p>
      )}
    </AppWindow>
  );
}

// ---------------------------------------------------------------- notes doc

type DocFx = Extract<AgentEffect, { app: "docs" }>;

export function NotesWindow({ effects, live }: { effects: AgentEffect[]; live?: boolean }) {
  const doc = [...effects].reverse().find((e): e is DocFx => e.app === "docs");
  return (
    <AppWindow app="docs" title={doc?.title ?? "Research notes"} status={live ? <SimPill tone="busy">Agent writing</SimPill> : null}>
      {doc ? (
        <div key={doc.title + doc.lines.length} className="v2-pop-in px-5 py-4">
          <h4 className="v2-display text-xl">{doc.title}</h4>
          <ul className="mt-3 flex flex-col gap-2.5 text-[14px] leading-relaxed">
            {doc.lines.map((l, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span
                  style={
                    l.bad
                      ? { textDecoration: "underline wavy var(--bad)", textUnderlineOffset: 4 }
                      : undefined
                  }
                >
                  {l.text}
                </span>
                {l.source ? (
                  <SimPill tone="good">↗ {l.source}</SimPill>
                ) : l.bad ? (
                  <SimPill tone="bad">No source</SimPill>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="v2-muted p-4 text-[13.5px]">The agent&apos;s write-up will appear here.</p>
      )}
    </AppWindow>
  );
}
