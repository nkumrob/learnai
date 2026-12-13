// Small line drawings that show what each lab does at a glance.
import type { LabKind } from "@/lib/v2/types";

export function LabGlyph({ kind, size = 72 }: { kind: LabKind; size?: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 96 72" aria-hidden style={{ opacity: 0.85 }}>
      {kind === "tasting" && (
        <g {...common}>
          <rect x="6" y="8" width="84" height="22" rx="6" />
          <rect x="6" y="40" width="84" height="22" rx="6" fill="var(--surface)" />
          <path d="M14 19h40M14 51h34" opacity="0.5" />
          <path d="M72 48l4 4 8-8" strokeWidth="2" />
        </g>
      )}
      {kind === "prompt" && (
        <g {...common}>
          <rect x="6" y="8" width="84" height="56" rx="6" fill="var(--surface)" />
          <path d="M16 22h52M16 32h40M16 42h46" opacity="0.5" />
          <path d="M16 54h18" />
          <path d="M37 50v8" strokeWidth="2" />
        </g>
      )}
      {kind === "workflow" && (
        <g {...common}>
          <rect x="4" y="26" width="20" height="20" rx="5" fill="var(--surface)" />
          <rect x="38" y="26" width="20" height="20" rx="10" fill="var(--surface)" />
          <rect x="72" y="8" width="20" height="20" rx="5" fill="var(--surface)" />
          <rect x="72" y="44" width="20" height="20" rx="5" fill="var(--surface)" />
          <path d="M24 36h14M58 36c8 0 6-18 14-18M58 36c8 0 6 18 14 18" />
        </g>
      )}
      {kind === "agent" && (
        <g {...common}>
          <circle cx="24" cy="36" r="12" fill="var(--surface)" />
          <circle cx="24" cy="36" r="3" fill="currentColor" />
          <path d="M36 36h16M52 36l10-20h22M52 36h32M52 36l10 20h22" />
          <path d="M80 52l6 8M86 52l-6 8" opacity="0.6" />
        </g>
      )}
      {kind === "rag" && (
        <g {...common}>
          <path d="M10 6h40l12 12v48H10z" fill="var(--surface)" />
          <path d="M50 6v12h12" />
          <path d="M18 28h34M18 38h26M18 48h30" opacity="0.5" />
          <rect x="16" y="34" width="32" height="8" rx="2" fill="currentColor" opacity="0.15" stroke="none" />
          <path d="M66 38h24M80 30l10 8-10 8" />
        </g>
      )}
    </svg>
  );
}
