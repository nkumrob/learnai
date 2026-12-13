// Status mark: a calm, abstract signal of how things are going (no mascot).
export type Mood = "idle" | "happy" | "think" | "oops" | "cheer";

export function Buddy({
  mood = "idle",
  size = 84,
  label = "Status",
}: {
  mood?: Mood;
  color?: string;
  size?: number;
  label?: string;
  bob?: boolean;
}) {
  const s = Math.round(size * 0.6);
  const tone =
    mood === "happy" || mood === "cheer" ? "var(--good)" : mood === "oops" ? "var(--bad)" : "var(--accent-ink)";
  return (
    <span className="inline-grid place-items-center" aria-hidden={label ? undefined : true}>
      <svg width={s} height={s} viewBox="0 0 48 48" role="img" aria-label={label}>
        <circle cx="24" cy="24" r="22.5" fill="none" stroke="var(--line-strong)" strokeWidth="1" />
        <circle cx="24" cy="24" r="16" fill={`color-mix(in srgb, ${tone} 14%, transparent)`} />
        {mood === "happy" || mood === "cheer" ? (
          <path d="M17 24.5l4.6 4.6L31 19.5" fill="none" stroke={tone} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        ) : mood === "oops" ? (
          <path d="M24 16.5v9M24 30.5v.5" fill="none" stroke={tone} strokeWidth="2.6" strokeLinecap="round" />
        ) : mood === "think" ? (
          <g fill={tone}><circle cx="18" cy="24" r="2" /><circle cx="24" cy="24" r="2" /><circle cx="30" cy="24" r="2" /></g>
        ) : (
          <circle cx="24" cy="24" r="4" fill={tone} />
        )}
      </svg>
    </span>
  );
}

export function Stars({ n, size = 20 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} of 3 stars`} role="img">
      {[0, 1, 2].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
          <path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
            fill={i < n ? "var(--star)" : "var(--surface-2)"}
            stroke={i < n ? "var(--star)" : "var(--line-strong)"}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
