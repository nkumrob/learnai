import { SKILLS } from "@/lib/v2/moves";
import type { GapSkill } from "@/lib/v2/gap";

// The gap map: for each skill, where you are, where you started and what your
// world needs. Five segments, no numbers.
export function GapMap({ skills, compact = false }: { skills: GapSkill[]; compact?: boolean }) {
  return (
    <ul className={compact ? "grid gap-3" : "grid gap-5"} aria-label="Your AI gap by skill">
      {skills.map((s) => {
        const name = SKILLS.find((k) => k.id === s.skill)?.name ?? s.skill;
        const gap = s.need - s.level;
        const status = s.need === 0 ? "Optional" : gap <= 0 ? "Covered" : gap === 1 ? "Small gap" : "Gap";
        return (
          <li key={s.skill} aria-label={`${name}: ${status}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={compact ? "text-[14px] font-medium" : "font-semibold"}>{name}</span>
              <span className="v2-small" style={{ color: gap > 0 && s.need > 0 ? "var(--bad)" : "var(--good)" }}>{status}</span>
            </div>
            <div className="relative mt-2 grid grid-cols-5 gap-1" aria-hidden>
              {[1, 2, 3, 4, 5].map((n) => {
                const filled = n <= s.level;
                const wasFilled = s.first !== null && n <= s.first;
                const needed = n <= s.need;
                return (
                  <span
                    key={n}
                    className="block rounded-full"
                    style={{
                      height: compact ? 8 : 10,
                      background: filled
                        ? wasFilled || s.first === null
                          ? "var(--accent-ink)"
                          : "color-mix(in srgb, var(--accent-ink) 55%, var(--good))"
                        : needed
                          ? "transparent"
                          : "var(--surface-2)",
                      outline: !filled && needed ? "1.5px dashed color-mix(in srgb, var(--bad) 70%, transparent)" : undefined,
                      outlineOffset: -1.5,
                    }}
                  />
                );
              })}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function GapLegend() {
  return (
    <div className="v2-small v2-muted flex flex-wrap items-center gap-x-5 gap-y-2">
      <span className="flex items-center gap-2"><i className="inline-block h-2 w-5 rounded-full" style={{ background: "var(--accent-ink)" }} />What you showed</span>
      <span className="flex items-center gap-2"><i className="inline-block h-2 w-5 rounded-full" style={{ outline: "1.5px dashed var(--bad)", outlineOffset: -1.5 }} />What you need</span>
    </div>
  );
}
