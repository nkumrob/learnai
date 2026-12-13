import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/lib/server/session";
import { loadGap } from "@/lib/server/v2/progress";
import { GapLegend, GapMap } from "@/components/v2/GapMap";
import { CONCEPT_BY_ID } from "@/lib/v2/concepts";
import { LENS_BY_ID } from "@/lib/v2/moves";

export const metadata: Metadata = { title: "Your AI gap", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function GapPage() {
  const session = await getCurrentSession();
  const gap = session ? await loadGap(session.id) : null;

  if (!gap?.state.scanned) {
    return (
      <main className="v2-wrap v2-section">
        <h1 className="v2-h1">Find your AI gap first.</h1>
        <p className="v2-muted mt-4 max-w-lg text-lg">A few real situations in the apps you use. Then you&apos;ll see exactly what to work on.</p>
        <Link href="/v2/scan" className="v2-btn v2-btn-primary mt-8">Find my gap →</Link>
      </main>
    );
  }

  const { state } = gap;
  const notYet = state.notYet.map((id) => CONCEPT_BY_ID[id]);
  const can = state.can.map((id) => CONCEPT_BY_ID[id]);
  const trust =
    state.trust?.read === "over"
      ? { title: "You trust AI a bit too much", body: "You were certain on answers that were wrong. Check facts and sources before you use them." }
      : state.trust?.read === "under"
        ? { title: "You know more than you think", body: "You were often right while guessing. Trust your judgment a little more." }
        : { title: "Your trust is well judged", body: "Your confidence matched your answers. Keep checking the high-stakes ones." };

  return (
    <main className="v2-wrap pt-6 pb-20 md:pt-12">
      <div className="v2-kicker">{LENS_BY_ID[state.lens].name}</div>
      <h1 className="v2-h1 mt-2">Your AI gap</h1>
      {gap.next && (
        <Link href="/v2/next" className="v2-btn v2-btn-primary mt-6 lg:hidden">Close it →</Link>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="v2-card v2-card-lg">
          <GapMap skills={state.skills} />
          <div className="mt-6"><GapLegend /></div>
        </section>

        <div className="grid content-start gap-6">
          <section className="v2-card v2-card-lg">
            <h2 className="v2-h3">Not yet</h2>
            {notYet.length ? (
              <ul className="mt-4 grid gap-2.5">
                {notYet.slice(0, 6).map((c) => (
                  <li key={c.id} className="flex gap-3 text-[15px]">
                    <span aria-hidden style={{ color: "var(--bad)" }}>○</span>
                    {c.can}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="v2-muted mt-3">No gaps against what your world needs. Keep growing below.</p>
            )}
            {gap.next && (
              <Link href="/v2/next" className="v2-btn v2-btn-primary v2-btn-block mt-6">Close it →</Link>
            )}
          </section>

          <section className="v2-card">
            <div className="v2-kicker">Trust</div>
            <div className="mt-1 font-semibold">{trust.title}</div>
            <p className="v2-muted mt-1 text-[15px]">{trust.body}</p>
          </section>
        </div>
      </div>

      {can.length > 0 && (
        <section className="mt-6 v2-card v2-card-lg">
          <h2 className="v2-h3">You can</h2>
          <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
            {can.map((c) => (
              <li key={c.id} className="flex gap-3 text-[15px]">
                <span aria-hidden style={{ color: "var(--good)" }}>✓</span>
                {c.can}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="v2-small v2-muted mt-8">
        Things change fast. <Link href="/v2/scan" className="underline">Re-check your gap</Link> any time.
      </p>
    </main>
  );
}
