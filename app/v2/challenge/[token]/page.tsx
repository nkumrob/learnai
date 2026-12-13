import type { Metadata } from "next";
import Link from "next/link";
import { getLink } from "@/lib/server/v2/db";
import { findChallenge, LAB_INFO } from "@/lib/v2/challenges";
import { MOVE_BY_ID } from "@/lib/v2/moves";
import { CandidateGate } from "@/components/v2/CandidateGate";
import { Buddy } from "@/components/v2/Buddy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your AI skills challenge",
  robots: { index: false, follow: false },
};

export default async function CandidatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await getLink(token);
  const challenge = link ? findChallenge(link.challenge) : undefined;

  if (!link || !challenge) {
    return (
      <main className="v2-wrap py-16">
        <div className="v2-card v2-card-lg flex flex-col items-start gap-4">
          <Buddy mood="oops" />
          <h1 className="v2-h2">This challenge link doesn&apos;t work.</h1>
          <p className="v2-muted font-semibold">Check the link with whoever sent it. You can still practise for free.</p>
          <Link href="/v2/labs" className="v2-btn v2-btn-primary">Practise in the labs →</Link>
        </div>
      </main>
    );
  }

  const lab = LAB_INFO[challenge.lab];
  return (
    <main>
      <section className="v2-wrap pt-6 pb-8 md:pt-10">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <span className="v2-tag" style={{ ["--fill" as string]: lab.color }}>Challenge for: {link.label}</span>
            <h1 className="v2-h2 mt-4">{challenge.title}</h1>
            <p className="v2-muted mt-3 max-w-xl text-lg font-semibold">{challenge.brief}</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Fact big={`${challenge.minutes}`} small="minutes" fill="var(--c-yellow)" />
            <Fact big={lab.name.replace(" Lab", "")} small="lab" fill={lab.color} />
            <Fact big={MOVE_BY_ID[challenge.move].verb} small="skill" fill="var(--c-green)" />
          </div>
        </div>
        <p className="v2-small v2-muted mt-6 max-w-2xl">
          The employer sees your work and which checks it passed. Try as many times as you like. No account needed.
        </p>
      </section>
      <section className="v2-wrap pb-16">
        <CandidateGate challenge={challenge} token={token} />
      </section>
    </main>
  );
}

function Fact({ big, small, fill }: { big: string; small: string; fill: string }) {
  return (
    <div className="v2-card v2-card-sm v2-fill flex flex-col gap-1" style={{ ["--fill" as string]: fill }}>
      <span className="v2-display truncate text-2xl capitalize md:text-3xl">{big}</span>
      <span className="v2-small">{small}</span>
    </div>
  );
}
