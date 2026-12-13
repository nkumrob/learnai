import type { SkillLevel } from "@/lib/v2/progress";

// Hexagon skill map. Levels 0..5 come only from passed challenges.
export function SkillRadar({ skills, size = 300 }: { skills: SkillLevel[]; size?: number }) {
  const c = size / 2;
  const r = size / 2 - 44;
  const pt = (i: number, f: number) => {
    const a = (Math.PI * 2 * i) / skills.length - Math.PI / 2;
    return [c + Math.cos(a) * r * f, c + Math.sin(a) * r * f] as const;
  };
  const ring = (f: number) => skills.map((_, i) => pt(i, f).join(",")).join(" ");
  const shape = skills.map((s, i) => pt(i, Math.max(0.06, s.level / 5)).join(",")).join(" ");
  return (
    <svg viewBox={`-40 0 ${size + 80} ${size}`} width="100%" style={{ maxWidth: size + 80 }} role="img" aria-label={skills.map((s) => `${s.name} level ${s.level} of 5`).join(", ")}>
      {[1, 0.8, 0.6, 0.4, 0.2].map((f) => (
        <polygon key={f} points={ring(f)} fill={f === 1 ? "var(--surface-2)" : "none"} stroke="var(--line-strong)" strokeWidth="1" />
      ))}
      <polygon points={shape} fill="var(--accent-ink)" fillOpacity="0.14" stroke="var(--accent-ink)" strokeWidth="1.75" strokeLinejoin="round" />
      {skills.map((s, i) => {
        const [x, y] = pt(i, Math.max(0.06, s.level / 5));
        const [lx, ly] = pt(i, 1.22);
        return (
          <g key={s.id}>
            {s.level > 0 && <circle cx={x} cy={y} r="3.5" fill="var(--accent-ink)" />}
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="12.5" fontWeight="500" fill="var(--ink)">
              {s.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
