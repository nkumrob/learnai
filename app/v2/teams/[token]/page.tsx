import type { Metadata } from "next";
import Link from "next/link";
import { getTeam, listTeamTasks } from "@/lib/server/v2/db";
import { MOVES } from "@/lib/v2/moves";
import { challengesForMove } from "@/lib/v2/challenges";
import type { MoveId } from "@/lib/v2/types";
import { TeamTaskForm } from "@/components/v2/TeamTaskForm";
import { Buddy } from "@/components/v2/Buddy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Team AI audit",
  robots: { index: false, follow: false },
};

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { token } = await params;
  const { key } = await searchParams;
  const team = await getTeam(token);

  if (!team) {
    return (
      <main className="v2-wrap py-16">
        <div className="v2-card v2-card-lg flex flex-col items-start gap-4">
          <Buddy mood="oops" />
          <h1 className="v2-h2">We couldn&apos;t find this team.</h1>
          <Link href="/v2/teams" className="v2-btn v2-btn-primary">Start a team audit →</Link>
        </div>
      </main>
    );
  }

  const suggestions = Object.fromEntries(
    MOVES.map((m) => {
      const c = challengesForMove(m.id)[0];
      return [m.id, c ? { slug: c.slug, title: c.title } : null];
    }),
  );
  const isManager = Boolean(key && key === team.adminKey);
  const tasks = isManager ? await listTeamTasks(token) : [];

  return (
    <main>
      <section className="v2-wrap pt-6 pb-8 md:pt-10">
        <span className="v2-tag" style={{ ["--fill" as string]: "var(--c-orange)" }}>Team AI audit</span>
        <h1 className="v2-h2 mt-4">{team.name}</h1>
        <p className="v2-muted mt-3 max-w-xl text-lg font-medium">
          Name the tasks that eat your week. We match each one to the AI skill that helps.
        </p>
      </section>

      {isManager && <ManagerView tasks={tasks} />}

      <section className="v2-wrap pb-16">
        {isManager && <h2 className="v2-h3 mb-5">Add your own tasks</h2>}
        <TeamTaskForm token={token} suggestions={suggestions} />
      </section>
    </main>
  );
}

function ManagerView({ tasks }: { tasks: { member: string; task: string; move: MoveId; minutes: number }[] }) {
  const members = [...new Set(tasks.map((t) => t.member))];
  const grid = new Map<string, number>();
  const perMove = new Map<MoveId, number>();
  for (const t of tasks) {
    grid.set(`${t.member}|${t.move}`, (grid.get(`${t.member}|${t.move}`) ?? 0) + 1);
  }
  for (const m of MOVES) {
    const people = new Set(tasks.filter((t) => t.move === m.id).map((t) => t.member)).size;
    if (people) perMove.set(m.id, people);
  }
  const max = Math.max(1, ...grid.values());
  const ranked = MOVES.filter((m) => perMove.get(m.id)).sort((a, b) => (perMove.get(b.id) ?? 0) - (perMove.get(a.id) ?? 0));

  return (
    <section className="v2-wrap pb-12">
      <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
        <div className="v2-card v2-card-lg v2-fill flex flex-col justify-between gap-4" style={{ ["--fill" as string]: "var(--c-yellow)" }}>
          <div className="v2-kicker">Where AI could help your team</div>
          <div>
            <div className="v2-display text-6xl md:text-7xl">{ranked.length ? ranked[0].name : "—"}</div>
            <div className="text-lg font-medium">is the most common need across {members.length} {members.length === 1 ? "person" : "people"}</div>
          </div>
          <p className="v2-small">From what your team said takes their time. Each person&apos;s gap scan shows who needs which skill.</p>
        </div>

        <div className="v2-card v2-card-lg overflow-hidden">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="v2-h3">Heat map</h2>
            <span className="v2-small v2-muted">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
          </div>
          {members.length === 0 ? (
            <p className="v2-muted font-medium">No tasks yet. Share the team link and this fills in as people answer.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-separate" style={{ borderSpacing: 6 }}>
                <thead>
                  <tr>
                    <th scope="col" className="sr-only">Person</th>
                    {MOVES.map((m) => (
                      <th key={m.id} scope="col" className="text-[11px] font-semibold capitalize">{m.verb}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member}>
                      <th scope="row" className="max-w-[120px] truncate pr-2 text-left text-sm font-semibold">{member}</th>
                      {MOVES.map((m) => {
                        const v = grid.get(`${member}|${m.id}`) ?? 0;
                        return (
                          <td
                            key={m.id}
                            title={v ? `${member}: ${m.name}` : undefined}
                            className="h-11 rounded-lg text-center text-[11px] font-semibold"
                            style={{
                              background: v ? `color-mix(in srgb, ${m.color} ${30 + Math.round((v / max) * 70)}%, var(--surface))` : "var(--surface-2)",
                              border: "1.5px solid var(--line)",
                              color: v ? "var(--on-color)" : "transparent",
                            }}
                          >
                            {v ? "●".repeat(Math.min(v, 3)) : "·"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {ranked.length > 0 && (
        <div className="mt-8">
          <h2 className="v2-h3 mb-4">Where to train first</h2>
          <ul className="v2-rail md:grid md:grid-cols-3 md:overflow-visible">
            {ranked.slice(0, 6).map((m) => {
              const labs = challengesForMove(m.id).slice(0, 2);
              return (
                <li key={m.id} className="v2-card v2-card-sm w-[78vw] max-w-[340px] md:w-auto md:max-w-none">
                  <div className="flex items-center justify-between gap-2">
                    <span className="v2-tag" style={{ ["--fill" as string]: m.color }}>{m.name}</span>
                    <span className="v2-small">{perMove.get(m.id)} {perMove.get(m.id) === 1 ? "person" : "people"}</span>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {labs.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/v2/labs/${c.slug}`} className="text-[15px] font-semibold underline">{c.title} →</Link>
                      </li>
                    ))}
                    {labs.length === 0 && <li className="v2-small v2-muted">Lab coming soon</li>}
                  </ul>
                </li>
              );
            })}
          </ul>
          <div className="v2-soft mt-6 flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <p className="font-semibold">Want us to train your team on these?</p>
            <Link href="/partners" className="v2-btn v2-btn-ink">Talk to LearnAI →</Link>
          </div>
        </div>
      )}
    </section>
  );
}
