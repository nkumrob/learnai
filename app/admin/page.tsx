import type { Metadata } from "next";
import { adminEnabled, isAdmin } from "@/lib/server/admin-auth";
import {
  EXPORTS,
  getList,
  getLocations,
  getMonthly,
  getTotals,
  getTracks,
  type ExportKind,
} from "@/lib/server/admin-stats";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!adminEnabled()) {
    return (
      <Shell>
        <p className="text-ink-2">
          The admin area is turned off. Set <code>ADMIN_PASSWORD</code> in the
          environment to turn it on.
        </p>
      </Shell>
    );
  }

  if (!(await isAdmin())) {
    const { error } = await searchParams;
    return (
      <Shell>
        <form method="post" action="/admin/login" className="card max-w-sm space-y-4 p-7">
          <label className="block font-medium text-ink">
            Password
            <input
              name="password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              className="mt-2 w-full rounded-[var(--r-md)] border border-line bg-paper px-4 py-3 text-ink focus:border-accent focus:outline-none"
            />
          </label>
          {error && (
            <p className="text-sm text-danger" role="alert">
              Wrong password.
            </p>
          )}
          <button type="submit" className="btn-primary w-full justify-center">
            Sign in
          </button>
        </form>
      </Shell>
    );
  }

  const [totals, monthly, tracks, partners, emails, certs, geo] = await Promise.all([
    getTotals(),
    getMonthly(),
    getTracks(),
    getList("partners", 10),
    getList("emails", 10),
    getList("certificates", 10),
    getLocations(),
  ]);
  const countryName = new Intl.DisplayNames(["en"], { type: "region" });
  const nameOf = (code: string) => {
    try {
      return countryName.of(code) ?? code;
    } catch {
      return code;
    }
  };

  const tiles: [string, number, string?][] = [
    ["Sessions", totals.sessions, "Browser visits that got a learner id (includes bots)"],
    ["Learners", totals.learners, "Sessions that attempted at least one lesson"],
    ["Email signups", totals.emails],
    ["Signed-in accounts", totals.accounts],
    ["Lessons passed", totals.modulesPassed],
    ["Practice tasks done", totals.tasksDone],
    ["Certificates", totals.certificates],
    ["Partner inquiries", totals.partnerRequests],
  ];

  return (
    <Shell
      action={
        <form method="post" action="/admin/logout">
          <button className="text-sm text-ink-3 hover:text-ink">Sign out</button>
        </form>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, value, hint]) => (
          <div key={label} className="rounded-[var(--r-lg)] border border-line bg-surface p-4" title={hint}>
            <div className="text-sm text-ink-3">{label}</div>
            <div className="mt-1 font-display text-3xl font-medium tabular-nums">
              {value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      <Section title="By month">
        <Table
          cols={["Month", "Sessions", "New learners", "Email signups", "Lessons passed", "Certificates"]}
          rows={monthly.map((m) => [m.month, m.sessions, m.learners, m.emails, m.modulesPassed, m.certificates])}
        />
      </Section>

      <Section title="By level">
        <Table
          cols={["Level", "Lessons", "Started", "Finished every lesson", "Certificates"]}
          rows={tracks.map((t, i) => [`${i + 1}. ${t.title}`, t.modules, t.started, t.completed, t.certificates])}
        />
      </Section>

      <Section title="Where visitors come from">
        {geo.withLocation === 0 ? (
          <p className="text-sm text-ink-3">
            No locations yet. Location is recorded from the next visit after
            this update goes live; earlier visits are only in Google Analytics.
          </p>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-3">
              {geo.withLocation.toLocaleString()} sessions with a location
              {geo.since ? ` since ${geo.since.slice(0, 10)}` : ""}. Earlier
              visits are only in Google Analytics.
            </p>
            <div className="grid gap-6 lg:grid-cols-3">
              <div>
                <h3 className="mb-2 font-medium">Countries</h3>
                <Table
                  cols={["Country", "Sessions", "Learners"]}
                  rows={geo.countries.map((c) => [nameOf(c.place), c.sessions, c.learners])}
                />
              </div>
              <div>
                <h3 className="mb-2 font-medium">
                  U.S. states ({geo.usStates.length})
                </h3>
                <Table
                  cols={["State", "Sessions", "Learners"]}
                  rows={geo.usStates.map((s) => [s.place, s.sessions, s.learners])}
                />
              </div>
              <div>
                <h3 className="mb-2 font-medium">Cities</h3>
                <Table
                  cols={["City", "Sessions", "Learners"]}
                  rows={geo.cities.map((c) => [c.place, c.sessions, c.learners])}
                />
              </div>
            </div>
          </>
        )}
      </Section>

      <ListSection kind="partners" total={totals.partnerRequests} data={partners}
        cols={["created_at", "name", "email", "organization", "interest", "message"]} />
      <ListSection kind="emails" total={totals.emails} data={emails}
        cols={["started_at", "email", "modules_passed", "certificates"]} />
      <ListSection kind="certificates" total={totals.certificates} data={certs}
        cols={["issued_at", "learner_name", "level"]} />

      <p className="mt-10 text-sm text-ink-3">
        Full data:{" "}
        <a className="text-accent underline" href="/admin/export?kind=learners">
          download every learner&apos;s progress (CSV)
        </a>
        .
      </p>
    </Shell>
  );
}

function Shell({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-3xl font-medium tracking-tight">Admin</h1>
        {action}
      </div>
      {children}
    </div>
  );
}

function Section({ title, extra, children }: { title: string; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-medium tracking-tight">{title}</h2>
        {extra}
      </div>
      {children}
    </section>
  );
}

function ListSection({
  kind,
  total,
  data,
  cols,
}: {
  kind: ExportKind;
  total: number;
  data: Record<string, unknown>[];
  cols: string[];
}) {
  return (
    <Section
      title={`${EXPORTS[kind].label} (${total.toLocaleString()})`}
      extra={
        <a className="text-sm text-accent underline" href={`/admin/export?kind=${kind}`}>
          Download all (CSV)
        </a>
      }
    >
      {data.length === 0 ? (
        <p className="text-sm text-ink-3">None yet.</p>
      ) : (
        <Table
          cols={cols.map((c) => c.replace(/_/g, " "))}
          rows={data.map((r) => cols.map((c) => format(r[c])))}
        />
      )}
      {total > data.length && <p className="mt-2 text-xs text-ink-3">Showing the latest {data.length}.</p>}
    </Section>
  );
}

function format(v: unknown): string | number {
  if (v == null) return "";
  if (typeof v === "number" || typeof v === "bigint") return Number(v);
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}T/.test(s) ? s.slice(0, 16).replace("T", " ") : s;
}

function Table({ cols, rows }: { cols: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--r-lg)] border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-2/50 text-ink-3">
          <tr>
            {cols.map((c) => (
              <th key={c} className="whitespace-nowrap px-3 py-2 font-medium capitalize">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line align-top">
              {r.map((v, j) => (
                <td key={j} className={`px-3 py-2 ${typeof v === "number" ? "tabular-nums" : "max-w-xs break-words"}`}>
                  {typeof v === "number" ? v.toLocaleString() : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
