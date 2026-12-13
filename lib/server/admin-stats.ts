import "server-only";
import { getDb } from "@/lib/server/db/client";
import { ensureSchema } from "@/lib/server/db/schema";

type Row = Record<string, unknown>;

async function rows(sql: string, args: (string | number)[] = []): Promise<Row[]> {
  const res = await getDb().execute({ sql, args });
  return res.rows as unknown as Row[];
}

async function num(sql: string): Promise<number> {
  const [r] = await rows(sql);
  return Number(r ? Object.values(r)[0] : 0) || 0;
}

export interface AdminTotals {
  sessions: number;
  learners: number;
  emails: number;
  accounts: number;
  modulesPassed: number;
  tasksDone: number;
  certificates: number;
  partnerRequests: number;
}

export interface MonthRow {
  month: string;
  sessions: number;
  learners: number;
  emails: number;
  modulesPassed: number;
  certificates: number;
}

export interface TrackRow {
  slug: string;
  title: string;
  modules: number;
  started: number;
  completed: number;
  certificates: number;
}

export async function getTotals(): Promise<AdminTotals> {
  await ensureSchema();
  const [sessions, learners, emails, accounts, modulesPassed, tasksDone, certificates, partnerRequests] =
    await Promise.all([
      num(`SELECT COUNT(*) FROM sessions`),
      num(`SELECT COUNT(DISTINCT session_id) FROM progress`),
      num(`SELECT COUNT(*) FROM sessions WHERE email IS NOT NULL AND email != ''`),
      num(`SELECT COUNT(*) FROM accounts`),
      num(`SELECT COUNT(*) FROM progress WHERE status = 'passed'`),
      num(`SELECT COUNT(*) FROM progress WHERE task_done = 1`),
      num(`SELECT COUNT(*) FROM certificates`),
      num(`SELECT COUNT(*) FROM partner_requests`),
    ]);
  return { sessions, learners, emails, accounts, modulesPassed, tasksDone, certificates, partnerRequests };
}

/** Last 12 months, newest first. */
export async function getMonthly(): Promise<MonthRow[]> {
  await ensureSchema();
  const [s, l, e, p, c] = await Promise.all([
    rows(`SELECT substr(created_at,1,7) AS m, COUNT(*) AS n FROM sessions GROUP BY m`),
    rows(`SELECT substr(first,1,7) AS m, COUNT(*) AS n FROM
            (SELECT MIN(updated_at) AS first FROM progress GROUP BY session_id) GROUP BY m`),
    rows(`SELECT substr(created_at,1,7) AS m, COUNT(*) AS n FROM sessions
            WHERE email IS NOT NULL AND email != '' GROUP BY m`),
    rows(`SELECT strftime('%Y-%m', passed_at/1000, 'unixepoch') AS m, COUNT(*) AS n
            FROM progress WHERE status = 'passed' AND passed_at IS NOT NULL GROUP BY m`),
    rows(`SELECT substr(issued_at,1,7) AS m, COUNT(*) AS n FROM certificates GROUP BY m`),
  ]);
  const toMap = (rs: Row[]) => new Map(rs.map((r) => [String(r.m), Number(r.n)]));
  const [sm, lm, em, pm, cm] = [s, l, e, p, c].map(toMap);
  const months = new Set<string>([...sm.keys(), ...lm.keys(), ...em.keys(), ...pm.keys(), ...cm.keys()]);
  return [...months]
    .filter((m) => /^\d{4}-\d{2}$/.test(m))
    .sort()
    .reverse()
    .slice(0, 12)
    .map((month) => ({
      month,
      sessions: sm.get(month) ?? 0,
      learners: lm.get(month) ?? 0,
      emails: em.get(month) ?? 0,
      modulesPassed: pm.get(month) ?? 0,
      certificates: cm.get(month) ?? 0,
    }));
}

/** Per level: how many learners started, finished every module, and got a cert. */
export async function getTracks(): Promise<TrackRow[]> {
  await ensureSchema();
  const rs = await rows(`
    SELECT t.slug, t.title,
      (SELECT COUNT(*) FROM modules m WHERE m.track_id = t.id) AS modules,
      (SELECT COUNT(DISTINCT p.session_id) FROM progress p
         JOIN modules m ON m.id = p.module_id WHERE m.track_id = t.id) AS started,
      (SELECT COUNT(*) FROM (
         SELECT p.session_id FROM progress p JOIN modules m ON m.id = p.module_id
         WHERE m.track_id = t.id AND p.status = 'passed'
         GROUP BY p.session_id
         HAVING COUNT(*) >= (SELECT COUNT(*) FROM modules m2 WHERE m2.track_id = t.id)
      )) AS completed,
      (SELECT COUNT(*) FROM certificates c WHERE c.track_id = t.id) AS certificates
    FROM tracks t ORDER BY t."order"`);
  return rs.map((r) => ({
    slug: String(r.slug),
    title: String(r.title),
    modules: Number(r.modules),
    started: Number(r.started),
    completed: Number(r.completed),
    certificates: Number(r.certificates),
  }));
}

// ---- Lists (used by the page and the CSV downloads) ----

export const EXPORTS = {
  partners: {
    label: "Partner inquiries",
    sql: `SELECT created_at, name, email, organization, interest, message
          FROM partner_requests ORDER BY created_at DESC`,
  },
  emails: {
    label: "Email signups",
    sql: `SELECT s.created_at AS started_at, s.email, s.start_level,
            (SELECT COUNT(*) FROM progress p WHERE p.session_id = s.id AND p.status = 'passed') AS modules_passed,
            (SELECT COUNT(*) FROM certificates c WHERE c.session_id = s.id) AS certificates,
            CASE WHEN s.email_marketing_ok = 1 THEN 'yes' ELSE 'no' END AS reminders_ok
          FROM sessions s WHERE s.email IS NOT NULL AND s.email != ''
          ORDER BY s.created_at DESC`,
  },
  learners: {
    label: "Learners with progress",
    sql: `SELECT p.session_id AS learner, s.email, s.start_level,
            MIN(p.updated_at) AS first_activity, MAX(p.updated_at) AS last_activity,
            SUM(CASE WHEN p.status = 'passed' THEN 1 ELSE 0 END) AS modules_passed,
            SUM(p.task_done) AS tasks_done
          FROM progress p LEFT JOIN sessions s ON s.id = p.session_id
          GROUP BY p.session_id ORDER BY last_activity DESC`,
  },
  certificates: {
    label: "Certificates",
    sql: `SELECT c.issued_at, c.learner_name, t.title AS level, c.verify_token
          FROM certificates c JOIN tracks t ON t.id = c.track_id
          ORDER BY c.issued_at DESC`,
  },
} as const;

export type ExportKind = keyof typeof EXPORTS;

export async function getList(kind: ExportKind, limit?: number): Promise<Row[]> {
  await ensureSchema();
  const sql = EXPORTS[kind].sql + (limit ? ` LIMIT ${Math.floor(limit)}` : "");
  return rows(sql);
}

export function toCsv(data: Row[]): string {
  if (data.length === 0) return "";
  const cols = Object.keys(data[0]);
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    // Stop spreadsheet apps treating a value as a formula.
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...data.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}

export interface PlaceRow {
  place: string;
  sessions: number;
  learners: number;
}

export interface Locations {
  withLocation: number;
  since: string | null;
  countries: PlaceRow[];
  usStates: PlaceRow[];
  cities: PlaceRow[];
}

/** Where visitors come from. Only sessions recorded after location tracking
 *  started have a country; older visits are in Google Analytics only. */
export async function getLocations(): Promise<Locations> {
  await ensureSchema();
  const learnersExpr = `SUM(CASE WHEN EXISTS (SELECT 1 FROM progress p WHERE p.session_id = s.id) THEN 1 ELSE 0 END)`;
  const toRows = (rs: Row[]): PlaceRow[] =>
    rs.map((r) => ({
      place: String(r.place),
      sessions: Number(r.sessions),
      learners: Number(r.learners),
    }));
  const [meta, countries, states, cities] = await Promise.all([
    rows(`SELECT COUNT(*) AS n, MIN(created_at) AS since FROM sessions WHERE country IS NOT NULL`),
    rows(`SELECT country AS place, COUNT(*) AS sessions, ${learnersExpr} AS learners
          FROM sessions s WHERE country IS NOT NULL
          GROUP BY country ORDER BY learners DESC, sessions DESC LIMIT 15`),
    rows(`SELECT region AS place, COUNT(*) AS sessions, ${learnersExpr} AS learners
          FROM sessions s WHERE country = 'US' AND region IS NOT NULL
          GROUP BY region ORDER BY learners DESC, sessions DESC LIMIT 60`),
    rows(`SELECT city || CASE WHEN region IS NOT NULL THEN ', ' || region ELSE '' END || ', ' || country AS place,
            COUNT(*) AS sessions, ${learnersExpr} AS learners
          FROM sessions s WHERE city IS NOT NULL
          GROUP BY city, region, country ORDER BY learners DESC, sessions DESC LIMIT 15`),
  ]);
  return {
    withLocation: Number(meta[0]?.n ?? 0),
    since: meta[0]?.since ? String(meta[0].since) : null,
    countries: toRows(countries),
    usStates: toRows(states),
    cities: toRows(cities),
  };
}
