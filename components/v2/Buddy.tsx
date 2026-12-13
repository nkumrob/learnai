// The LearnAI buddy: a small friendly face that reacts to what you do.
export type Mood = "idle" | "happy" | "think" | "oops" | "cheer";

export function Buddy({
  mood = "idle",
  color = "var(--c-yellow)",
  size = 84,
  label = "LearnAI buddy",
  bob = true,
}: {
  mood?: Mood;
  color?: string;
  size?: number;
  label?: string;
  bob?: boolean;
}) {
  const eyeRy = mood === "happy" || mood === "cheer" ? 4 : mood === "oops" ? 7 : 9;
  const mouth =
    mood === "happy" || mood === "cheer"
      ? "M28 54 Q46 72 64 54"
      : mood === "oops"
        ? "M32 62 Q46 52 60 62"
        : mood === "think"
          ? "M36 60 L58 58"
          : "M34 58 Q46 64 58 58";
  return (
    <span className={bob ? "v2-bob inline-block" : "inline-block"} aria-hidden={label ? undefined : true}>
      <svg width={size} height={(size * 84) / 92} viewBox="0 0 92 84" role="img" aria-label={label}>
        <rect x="4" y="10" width="84" height="70" rx="24" fill={color} stroke="var(--ink)" strokeWidth="3" />
        <line x1="46" y1="10" x2="46" y2="2" stroke="var(--ink)" strokeWidth="3" />
        <circle cx="46" cy="3" r="3.5" fill="var(--c-orange)" stroke="var(--ink)" strokeWidth="2" />
        {mood === "think" ? (
          <>
            <ellipse cx="32" cy="38" rx="7" ry="9" fill="var(--ink)" />
            <ellipse cx="60" cy="38" rx="7" ry="9" fill="var(--ink)" />
            <circle cx="34" cy="34" r="2.5" fill="#fff" />
            <circle cx="62" cy="34" r="2.5" fill="#fff" />
          </>
        ) : (
          <>
            <ellipse cx="32" cy="40" rx="7" ry={eyeRy} fill="var(--ink)" />
            <ellipse cx="60" cy="40" rx="7" ry={eyeRy} fill="var(--ink)" />
          </>
        )}
        <path d={mouth} fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
        {mood === "cheer" && (
          <>
            <path d="M2 30 L-6 22" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
            <path d="M90 30 L98 22" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
      </svg>
    </span>
  );
}

export function Stars({ n, size = 22 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} of 3 stars`} role="img">
      {[0, 1, 2].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
          <path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
            fill={i < n ? "var(--c-yellow)" : "var(--surface-2)"}
            stroke="var(--ink)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
