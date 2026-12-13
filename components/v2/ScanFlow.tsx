"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { LensId } from "@/lib/v2/types";
import { LENSES } from "@/lib/v2/moves";
import { SKILLS } from "@/lib/v2/moves";
import { displayOrder, nextItem, type Confidence, type ScanAnswer } from "@/lib/v2/scan";
import type { ScanItem } from "@/lib/v2/content/scan";
import { AppWindow, Avatar } from "./sim/AppWindow";

const TOOLS = ["ChatGPT", "Claude", "Gemini", "Copilot", "Another tool", "None yet"];
const SURE: { v: Confidence; label: string }[] = [
  { v: 0, label: "Guessing" },
  { v: 1, label: "Fairly sure" },
  { v: 2, label: "Certain" },
];

export function ScanFlow() {
  const router = useRouter();
  const [lens, setLens] = useState<LensId | null>(null);
  const [tools, setTools] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<ScanAnswer[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const item = useMemo(() => (started && lens ? nextItem(answers, lens) : null), [started, lens, answers]);
  const revealed = choice !== null && confidence !== null;

  useEffect(() => {
    if (revealed) nextRef.current?.focus();
  }, [revealed]);

  async function finish(all: ScanAnswer[]) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lens, tools, answers: all }),
      });
      if (!res.ok) throw new Error(String(res.status));
      router.push("/v2/gap");
    } catch {
      setError("Couldn't save your scan. Try again.");
      setSaving(false);
    }
  }

  function next() {
    if (!item || choice === null || confidence === null || !lens) return;
    const all = [...answers, { id: item.id, choice, confidence }];
    setChoice(null);
    setConfidence(null);
    if (!nextItem(all, lens)) {
      setAnswers(all);
      void finish(all);
    } else {
      setAnswers(all);
    }
  }

  // ---- step 1: goal and tools (one screen) ----
  if (!started) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="v2-h1">What&apos;s your AI gap?</h1>
        <p className="v2-muted mt-4 text-lg">A few real situations. No sign-up. You&apos;ll see exactly what you can and can&apos;t do yet.</p>
        <fieldset className="mt-10">
          <legend className="v2-h3">Where do you want AI to help?</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {LENSES.map((l) => (
              <button key={l.id} type="button" className="v2-chip" aria-pressed={lens === l.id} onClick={() => setLens(l.id)}>
                {l.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-8">
          <legend className="v2-h3">Which AI tools can you use?</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {TOOLS.map((t) => (
              <button
                key={t}
                type="button"
                className="v2-chip"
                aria-pressed={tools.includes(t)}
                onClick={() => setTools((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur.filter((x) => (t === "None yet" ? false : x !== "None yet")), t]))}
              >
                {t}
              </button>
            ))}
          </div>
        </fieldset>
        <button type="button" className="v2-btn v2-btn-primary mt-10" disabled={!lens} onClick={() => setStarted(true)}>
          Start →
        </button>
      </div>
    );
  }

  if (saving || !item) {
    return (
      <div className="mx-auto grid max-w-xl place-items-center py-24 text-center" aria-live="polite">
        <div className="v2-h2">Mapping your gap…</div>
        {error && (
          <div className="mt-6">
            <p role="alert" style={{ color: "var(--bad)" }}>{error}</p>
            <button type="button" className="v2-btn mt-4" onClick={() => void finish(answers)}>Try again</button>
          </div>
        )}
      </div>
    );
  }

  const skillName = SKILLS.find((s) => s.id === item.skill)?.name ?? "";
  const order = displayOrder(item);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start" key={item.id}>
      <div className="v2-pop-in">
        <Scene item={item} choice={choice} revealed={revealed} onPick={(i) => !revealed && setChoice(i)} />
      </div>
      <div className="v2-pop-in">
        <div className="v2-kicker">{skillName}</div>
        <h2 className="v2-h3 mt-2">{item.question}</h2>

        {item.kind === "choose" && (
          <div className="mt-5 grid gap-2.5">
            {order.map((orig, pos) => {
              const state = !revealed ? undefined : orig === item.answer ? "right" : orig === choice ? "wrong" : undefined;
              return (
                <button
                  key={orig}
                  type="button"
                  className="v2-option"
                  data-state={state}
                  aria-pressed={choice === orig}
                  disabled={revealed}
                  onClick={() => setChoice(orig)}
                  style={choice === orig && !revealed ? { borderColor: "var(--ink)", boxShadow: "0 0 0 1px var(--ink)" } : undefined}
                >
                  <span className="v2-key">{"ABCD"[pos]}</span>
                  <span>{item.options[orig]}</span>
                </button>
              );
            })}
          </div>
        )}
        {item.kind === "flaw" && !revealed && (
          <p className="v2-muted mt-4 text-[15px]">{choice === null ? "Tap a sentence in the window." : "Got it. How sure are you?"}</p>
        )}

        {choice !== null && !revealed && (
          <div className="mt-6">
            <div className="v2-small v2-muted">How sure are you?</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SURE.map((s) => (
                <button key={s.v} type="button" className="v2-chip" onClick={() => setConfidence(s.v)}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {revealed && (
          <div className="mt-6" aria-live="polite">
            <div className="v2-check" data-pass={choice === item.answer ? "true" : "false"}>
              <span className="v2-dot" aria-hidden>{choice === item.answer ? "✓" : "!"}</span>
              <span>
                <span className="block font-semibold">{choice === item.answer ? "Right." : "Not quite."}</span>
                <span className="mt-0.5 block font-normal">{item.why}</span>
              </span>
            </div>
            <button ref={nextRef} type="button" className="v2-btn v2-btn-ink mt-5" onClick={next}>
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** The situation, shown inside the app it would happen in. */
function Scene({
  item,
  choice,
  revealed,
  onPick,
}: {
  item: ScanItem;
  choice: number | null;
  revealed: boolean;
  onPick: (i: number) => void;
}) {
  const { scene } = item;
  const isAssistant = scene.app === "assistant";
  const fromYou = scene.from?.startsWith("You");
  const header = scene.from && !isAssistant && (
    <div className="flex items-center gap-3 border-b px-5 py-3" style={{ borderColor: "var(--line)" }}>
      <Avatar name={scene.from.replace(/<.*>/, "").trim() || "You"} size={32} />
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold">{scene.from}</div>
        {scene.title && <div className="v2-muted truncate text-[13px]">{scene.title}</div>}
      </div>
    </div>
  );
  const paragraphs =
    item.kind === "flaw" ? (
      <div className="grid gap-2">
        {item.sentences.map((s, i) => {
          const state = !revealed ? undefined : i === item.answer ? "right" : i === choice ? "wrong" : undefined;
          const picked = choice === i;
          return (
            <button
              key={i}
              type="button"
              disabled={revealed}
              onClick={() => onPick(i)}
              className="rounded-lg px-3 py-2 text-left text-[15px] leading-relaxed transition-colors"
              style={{
                background: state === "right" ? "var(--good-bg)" : state === "wrong" ? "var(--bad-bg)" : picked ? "color-mix(in srgb, var(--accent-ink) 12%, transparent)" : "transparent",
                outline: picked && !revealed ? "1px solid var(--accent-ink)" : state ? `1px solid var(--${state === "right" ? "good" : "bad"})` : "1px dashed var(--line-strong)",
                cursor: revealed ? "default" : "pointer",
              }}
            >
              {s}
            </button>
          );
        })}
      </div>
    ) : (
      scene.body?.map((p, i) => (
        <p key={i} className="text-[15px] leading-relaxed">
          {p}
        </p>
      ))
    );

  return (
    <AppWindow app={scene.app} title={scene.title} minHeight={260}>
      {header}
      <div className="space-y-3 p-5">
        {isAssistant && scene.from !== "Assistant" && scene.body?.length ? (
          <div className="ml-auto max-w-[85%]">
            {!fromYou && <div className="v2-small v2-muted mb-1 text-right">{scene.from}</div>}
            <div className="sim-bubble sim-bubble-user">{scene.body.join(" ")}</div>
          </div>
        ) : isAssistant ? (
          <>
            <div className="v2-small v2-muted">Assistant</div>
            {paragraphs}
          </>
        ) : (
          paragraphs
        )}
        {isAssistant && fromYou && !scene.body?.length && (
          <div className="sim-composer">
            <span className="v2-muted flex-1 py-1.5 text-[14px]">Message Assistant…</span>
          </div>
        )}
      </div>
    </AppWindow>
  );
}
