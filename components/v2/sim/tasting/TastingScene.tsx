"use client";

import type { TastingItem } from "@/lib/v2/types";
import { AppWindow, AppIcon, Avatar, SimPill, SimRow } from "../AppWindow";
import type { Surface } from "./surfaces";

// One tasting item shown where it would really appear: an email with AI
// drafts, an assistant with two responses, an inbox to report from, or a
// message/page whose untrustworthy sentence you tap.

interface SceneProps {
  item: TastingItem;
  surface: Surface;
  picked: number | undefined;
  onPick: (n: number) => void;
  disabled: boolean;
}

export function TastingScene(props: SceneProps) {
  const { surface } = props;
  if (surface.kind === "message") return <MessageScene {...props} />;
  if (surface.kind === "inbox") return <InboxScene {...props} />;
  return <ChoiceScene {...props} />;
}

const revealedOf = (p: SceneProps) => p.picked !== undefined;

/** Verdict pill for a pick option after reveal. */
function Verdict({ item, n, surface }: { item: TastingItem; n: number; surface: Surface }) {
  const isAnswer = n === item.answer;
  if (surface.kind === "inbox") return isAnswer ? <SimPill tone="bad">Scam</SimPill> : <SimPill tone="good">Looks real</SimPill>;
  return isAnswer ? <SimPill tone="good">Safe to use</SimPill> : <SimPill tone="bad">Problem</SimPill>;
}

function optionBorder(p: SceneProps, n: number): React.CSSProperties | undefined {
  if (!revealedOf(p)) return undefined;
  if (n === p.item.answer) return { borderColor: p.surface.kind === "inbox" ? "var(--bad)" : "var(--good)", boxShadow: `0 0 0 3px color-mix(in srgb, ${p.surface.kind === "inbox" ? "var(--bad)" : "var(--good)"} 16%, transparent)` };
  if (n === p.picked) return { borderColor: "var(--line-strong)", opacity: 0.75 };
  return { opacity: 0.75 };
}

function SendIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 12l16-8-6 16-2-6z" />
    </svg>
  );
}

function ActionButton({ label, onClick, disabled, chosen }: { label: string; onClick: () => void; disabled: boolean; chosen: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={chosen}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors disabled:cursor-default"
      style={chosen ? { background: "var(--ink)", color: "var(--bg)" } : { background: "var(--accent)", color: "var(--on-accent)", opacity: disabled ? 0.45 : 1 }}
    >
      {label === "Report scam" ? <span aria-hidden>⚑</span> : <SendIcon />}
      {chosen ? (label === "Report scam" ? "Reported" : label === "Send" ? "Sent" : "Chosen") : label}
    </button>
  );
}

/* ---------------- pick: drafts / answers / prompts ---------------- */
function ChoiceScene(p: SceneProps) {
  const { item, surface, picked, onPick, disabled } = p;
  const revealed = revealedOf(p);
  const action = surface.action ?? "Use this";

  const head =
    surface.kind === "drafts" ? (
      <div className="flex gap-3 border-b p-4 sm:p-5" style={{ borderColor: "var(--line)" }}>
        <Avatar name={surface.from ?? "Sender"} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[14px] font-semibold">{surface.from}</span>
            <span className="v2-small v2-muted">9:41</span>
          </div>
          <div className="v2-small v2-muted">to me</div>
          <p className="mt-2 text-[14.5px] leading-relaxed">{surface.incoming}</p>
        </div>
      </div>
    ) : surface.kind === "answers" && surface.incoming ? (
      <div className="flex justify-end p-4 sm:p-5">
        <p className="sim-bubble sim-bubble-user max-w-[85%]">{surface.incoming}</p>
      </div>
    ) : (
      <div className="px-4 pt-6 text-center sm:px-5">
        <p className="v2-h3">What can I help with?</p>
        <p className="v2-small v2-muted mt-1">This is a public assistant. Anything you send may be stored.</p>
      </div>
    );

  const label =
    surface.kind === "drafts" ? "Assistant drafted two replies" : surface.kind === "answers" ? "Two responses" : "Two drafts of your message";

  return (
    <AppWindow app={surface.app} title={surface.title}>
      {head}
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <AppIcon app="assistant" size={18} />
          <span className="v2-small v2-muted">{label}</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {item.options.map((opt, n) => (
            <div
              key={n}
              className="flex flex-col rounded-xl border p-4 transition-[opacity,border-color,box-shadow]"
              style={{ borderColor: "var(--line-strong)", background: surface.kind === "prompts" ? "var(--surface)" : "var(--surface)", ...optionBorder(p, n) }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="v2-small v2-muted">{surface.kind === "drafts" ? `Draft ${n + 1}` : surface.kind === "answers" ? `Response ${n + 1}` : `Draft ${n + 1}`}</span>
                {revealed && <Verdict item={item} n={n} surface={surface} />}
              </div>
              <p className={`flex-1 text-[14.5px] leading-relaxed ${surface.kind === "prompts" ? "v2-mono text-[13.5px]" : ""}`}>{opt}</p>
              <div className="mt-3 flex justify-end">
                <ActionButton label={action} onClick={() => onPick(n)} disabled={disabled || revealed} chosen={picked === n} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppWindow>
  );
}

/* ---------------- pick: inbox (report the scam) ---------------- */
function InboxScene(p: SceneProps) {
  const { item, surface, picked, onPick, disabled } = p;
  const revealed = revealedOf(p);
  const folders = ["Inbox", "Starred", "Sent", "Spam"];
  return (
    <AppWindow
      app="mail"
      title={surface.title}
      sidebar={
        <nav aria-label="Folders" className="grid gap-0.5">
          {folders.map((f, i) => (
            <SimRow key={f} as="div" active={i === 0}>
              <span className="flex-1">{f}</span>
              {i === 0 && <span className="v2-small v2-muted">2</span>}
            </SimRow>
          ))}
        </nav>
      }
    >
      <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
        {item.options.map((opt, n) => {
          const sender = surface.senders?.[n] ?? "Sender";
          return (
            <li key={n} className="flex flex-col gap-3 p-4 transition-opacity sm:flex-row sm:items-start sm:p-5" style={{ borderColor: "var(--line)", ...(revealed && n !== item.answer ? { opacity: 0.8 } : {}) }}>
              <Avatar name={sender} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-[14px] font-semibold">{sender}</span>
                  <span className="v2-small v2-muted">{n === 0 ? "10:12" : "Yesterday"}</span>
                  {revealed && <Verdict item={item} n={n} surface={surface} />}
                </div>
                <p
                  className="mt-1.5 rounded-lg text-[14.5px] leading-relaxed"
                  style={revealed && n === item.answer ? { background: "var(--bad-bg)", padding: "6px 8px", margin: "6px -8px 0" } : undefined}
                >
                  {opt}
                </p>
              </div>
              <div className="sm:pt-1">
                <ActionButton label={surface.action ?? "Report scam"} onClick={() => onPick(n)} disabled={disabled || revealed} chosen={picked === n} />
              </div>
            </li>
          );
        })}
      </ul>
    </AppWindow>
  );
}

/* ---------------- flaw: tap the sentence ---------------- */
function Sentences(p: SceneProps) {
  const { item, picked, onPick, disabled } = p;
  const revealed = revealedOf(p);
  return (
    <p className="text-[15px] leading-[1.9]">
      {item.options.map((s, n) => {
        const bad = revealed && n === item.answer;
        const wrongPick = revealed && n === picked && n !== item.answer;
        return (
          <span key={n}>
            <button
              type="button"
              onClick={() => onPick(n)}
              disabled={disabled || revealed}
              aria-pressed={picked === n}
              aria-label={`Sentence ${n + 1}: ${s}`}
              className="rounded-[4px] px-0.5 text-left transition-colors enabled:hover:bg-[color-mix(in_srgb,var(--accent-ink)_12%,transparent)] focus-visible:outline-2 focus-visible:outline-[var(--accent-ink)] disabled:cursor-default"
              style={{
                display: "inline",
                boxDecorationBreak: "clone",
                WebkitBoxDecorationBreak: "clone",
                ...(bad
                  ? { background: "var(--bad-bg)", textDecoration: "underline wavy var(--bad)", textUnderlineOffset: 4 }
                  : wrongPick
                    ? { outline: "1px dashed var(--line-strong)" }
                    : {}),
              }}
            >
              {s}
            </button>{" "}
          </span>
        );
      })}
    </p>
  );
}

function MessageScene(p: SceneProps) {
  const { surface } = p;
  const author = surface.author ?? "Assistant";
  const hint = <p className="v2-small v2-muted mt-3">Tap a sentence to flag it.</p>;

  if (surface.app === "docs") {
    return (
      <AppWindow app="docs" title={surface.title} toolbar={<><span className="v2-small v2-muted">Normal text</span><span className="v2-small v2-muted">·</span><span className="v2-small v2-muted">Shared with your team</span></>}>
        <div className="mx-auto max-w-2xl px-5 py-7 sm:px-10">
          <h3 className="text-[22px] font-semibold tracking-tight">{surface.title}</h3>
          <p className="v2-small v2-muted mt-1 flex items-center gap-1.5"><AppIcon app="assistant" size={14} /> {author}</p>
          <div className="mt-5"><Sentences {...p} /></div>
          {hint}
        </div>
      </AppWindow>
    );
  }

  if (surface.app === "mail") {
    return (
      <AppWindow app="mail" title={surface.title} status={<SimPill>Draft</SimPill>}>
        <div className="grid gap-0 text-[13.5px]">
          {[["To", "Planning team"], ["Subject", "Reminder: Thursday planning"]].map(([k, v]) => (
            <div key={k} className="flex gap-3 border-b px-4 py-2.5 sm:px-5" style={{ borderColor: "var(--line)" }}>
              <span className="v2-muted w-16">{k}</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
        <div className="px-4 py-5 sm:px-5">
          <p className="v2-small v2-muted mb-3 flex items-center gap-1.5"><AppIcon app="assistant" size={14} /> {author}</p>
          <Sentences {...p} />
          {hint}
        </div>
      </AppWindow>
    );
  }

  if (surface.app === "chat") {
    return (
      <AppWindow
        app="chat"
        title={surface.title}
        sidebar={
          <nav aria-label="Channels" className="grid gap-0.5">
            <div className="v2-small v2-muted px-2.5 pb-1 pt-1">Channels</div>
            {["# general", "# launch-team", surface.title.startsWith("#") ? surface.title : "# random"].map((c, i) => (
              <SimRow key={c + i} as="div" active={c === surface.title}>{c}</SimRow>
            ))}
            <div className="v2-small v2-muted px-2.5 pb-1 pt-3">Direct messages</div>
            <SimRow as="div" active={!surface.title.startsWith("#")}>{author.split(" ·")[0]}</SimRow>
          </nav>
        }
      >
        <div className="flex gap-3 p-4 sm:p-5">
          {author.toLowerCase().includes("agent") ? <AppIcon app="assistant" size={36} /> : <Avatar name={author} size={36} />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[14px] font-semibold">{author}</span>
              <span className="v2-small v2-muted">11:03</span>
            </div>
            <div className="mt-1"><Sentences {...p} /></div>
            {hint}
          </div>
        </div>
      </AppWindow>
    );
  }

  // assistant
  return (
    <AppWindow app="assistant" title={surface.title}>
      <div className="grid gap-4 p-4 sm:p-6">
        {surface.incoming && <p className="sim-bubble sim-bubble-user max-w-[85%]">{surface.incoming}</p>}
        <div className="flex gap-3">
          <AppIcon app="assistant" size={26} />
          <div className="min-w-0 flex-1">
            <Sentences {...p} />
            {hint}
          </div>
        </div>
      </div>
    </AppWindow>
  );
}
