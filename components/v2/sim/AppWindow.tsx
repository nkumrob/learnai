// Shared kit for the simulations: realistic app windows that feel like the
// tools people use every day, without copying any real brand. Every lab
// builds its screens from these pieces so the sims look like one family.
import type { ReactNode } from "react";

export type AppId = "mail" | "sheets" | "chat" | "assistant" | "flow" | "docs" | "calendar" | "form" | "crm";

/** Generic app identities: a name, a colour and a simple glyph. */
export const APPS: Record<AppId, { name: string; color: string; glyph: string }> = {
  mail: { name: "Mail", color: "#2f6fde", glyph: "M3 6.5h18v11H3z M3.5 7l8.5 6 8.5-6" },
  sheets: { name: "Sheets", color: "#1e8e5a", glyph: "M4 4h16v16H4z M4 10h16 M4 15h16 M10 4v16" },
  chat: { name: "Team Chat", color: "#6b4fd8", glyph: "M4 5h16v10H9l-5 4z" },
  assistant: { name: "Assistant", color: "#55556a", glyph: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" },
  flow: { name: "Flow", color: "#e0662f", glyph: "M5 12h4 M15 12h4 M9 9h6v6H9z M3 10h2v4H3z M19 10h2v4h-2z" },
  docs: { name: "Docs", color: "#3b6ea8", glyph: "M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7" },
  calendar: { name: "Calendar", color: "#d0423a", glyph: "M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5" },
  form: { name: "Forms", color: "#0f8b8d", glyph: "M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h3" },
  crm: { name: "Clients", color: "#9a5b13", glyph: "M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c1-4 4-6 8-6s7 2 8 6" },
};

export function AppIcon({ app, size = 22 }: { app: AppId; size?: number }) {
  const a = APPS[app];
  return (
    <span
      className="inline-grid shrink-0 place-items-center"
      style={{ width: size, height: size, borderRadius: size * 0.28, background: a.color }}
      aria-hidden
    >
      <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d={a.glyph} />
      </svg>
    </span>
  );
}

/** A desktop-style app window. `title` sits in the title bar; `toolbar` under it. */
export function AppWindow({
  app,
  title,
  toolbar,
  sidebar,
  children,
  footer,
  className = "",
  bodyClassName = "",
  minHeight,
  status,
}: {
  app: AppId;
  title?: ReactNode;
  toolbar?: ReactNode;
  sidebar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  minHeight?: number;
  /** Small live status at the right of the title bar (e.g. "Running…"). */
  status?: ReactNode;
}) {
  return (
    <section className={`sim-window ${className}`} aria-label={`${APPS[app].name}${typeof title === "string" ? `: ${title}` : ""}`}>
      <header className="sim-titlebar">
        <span className="sim-lights" aria-hidden><i /><i /><i /></span>
        <AppIcon app={app} size={18} />
        <span className="sim-appname">{APPS[app].name}</span>
        {title && <span className="sim-title">{title}</span>}
        <span className="ml-auto flex items-center gap-2">{status}</span>
      </header>
      {toolbar && <div className="sim-toolbar">{toolbar}</div>}
      <div className="sim-body" style={minHeight ? { minHeight } : undefined}>
        {sidebar && <aside className="sim-sidebar">{sidebar}</aside>}
        <div className={`sim-main ${bodyClassName}`}>{children}</div>
      </div>
      {footer && <footer className="sim-footer">{footer}</footer>}
    </section>
  );
}

/** A row in a list pane (mail list, channel list, file list). */
export function SimRow({
  active,
  unread,
  onClick,
  children,
  as = "button",
}: {
  active?: boolean;
  unread?: boolean;
  onClick?: () => void;
  children: ReactNode;
  as?: "button" | "div";
}) {
  const cls = `sim-row${active ? " is-active" : ""}${unread ? " is-unread" : ""}`;
  if (as === "div") return <div className={cls}>{children}</div>;
  return (
    <button type="button" className={cls} onClick={onClick} aria-pressed={active}>
      {children}
    </button>
  );
}

/** Round initials avatar. */
export function Avatar({ name, size = 28, color }: { name: string; size?: number; color?: string }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.38, background: color ?? `hsl(${h} 45% 88%)`, color: color ? "#fff" : `hsl(${h} 45% 28%)` }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

/** Spreadsheet grid with column letters and row numbers. */
export function SheetGrid({
  columns,
  rows,
  highlight,
  emptyRows = 3,
}: {
  columns: string[];
  rows: (string | ReactNode)[][];
  /** Row indexes (0-based in `rows`) to flash as newly added. */
  highlight?: number[];
  emptyRows?: number;
}) {
  const letters = "ABCDEFGHIJ";
  return (
    <div className="sim-sheet" role="table" aria-label="Sheet">
      <div className="sim-sheet-row sim-sheet-letters" role="row">
        <span role="columnheader" />
        {columns.map((_, i) => (
          <span key={i} role="columnheader">{letters[i]}</span>
        ))}
      </div>
      <div className="sim-sheet-row sim-sheet-head" role="row">
        <span role="rowheader">1</span>
        {columns.map((c) => (
          <span key={c} role="cell">{c}</span>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={i} className={`sim-sheet-row${highlight?.includes(i) ? " is-new" : ""}`} role="row">
          <span role="rowheader">{i + 2}</span>
          {columns.map((_, j) => (
            <span key={j} role="cell">{r[j] ?? ""}</span>
          ))}
        </div>
      ))}
      {Array.from({ length: emptyRows }).map((_, i) => (
        <div key={`e${i}`} className="sim-sheet-row" role="row">
          <span role="rowheader">{rows.length + i + 2}</span>
          {columns.map((_, j) => (
            <span key={j} role="cell" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Small status pill used inside sims ("Sent", "Failed", "Running"). */
export function SimPill({ tone = "neutral", children }: { tone?: "neutral" | "good" | "bad" | "busy"; children: ReactNode }) {
  return <span className={`sim-pill sim-pill-${tone}`}>{children}</span>;
}
