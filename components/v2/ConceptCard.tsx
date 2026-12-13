import type { Concept } from "@/lib/v2/concepts";

// The idea, shown at the moment someone trips on it: name, one sentence, and
// a before/after. Never the answer to the challenge itself.
export function ConceptCard({ concept }: { concept: Concept }) {
  return (
    <div className="v2-card v2-card-sm" style={{ background: "var(--surface-2)" }}>
      <div className="v2-kicker">The idea: {concept.name}</div>
      <p className="mt-2 text-[16px]">{concept.idea}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-[10px] p-3 text-[14px]" style={{ background: "var(--bad-bg)" }}>
          <div className="v2-small" style={{ color: "var(--bad)" }}>Instead of</div>
          <div className="mt-1">{concept.before}</div>
        </div>
        <div className="rounded-[10px] p-3 text-[14px]" style={{ background: "var(--good-bg)" }}>
          <div className="v2-small" style={{ color: "var(--good)" }}>Try</div>
          <div className="mt-1">{concept.after}</div>
        </div>
      </div>
    </div>
  );
}
