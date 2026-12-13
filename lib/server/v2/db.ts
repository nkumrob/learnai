import "server-only";
import { getDb } from "@/lib/server/db/client";
import { ensureSchema } from "@/lib/server/db/schema";
import type { LensId, MoveId } from "@/lib/v2/types";
import type { ScanAnswer, ScanResult } from "@/lib/v2/scan";

// V2 tables live beside V1's and never alter them.
const V2_TABLES = [
  `CREATE TABLE IF NOT EXISTS v2_attempts (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    challenge TEXT NOT NULL,
    lab TEXT NOT NULL,
    score INTEGER NOT NULL,
    stars INTEGER NOT NULL,
    passed INTEGER NOT NULL,
    mode TEXT NOT NULL,
    blind INTEGER NOT NULL DEFAULT 0,
    payload TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS v2_attempts_session ON v2_attempts(session_id, challenge)`,
  `CREATE TABLE IF NOT EXISTS v2_custom (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    lens TEXT NOT NULL,
    task TEXT NOT NULL,
    move TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_review (
    session_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    correct INTEGER NOT NULL,
    due_at INTEGER NOT NULL,
    PRIMARY KEY (session_id, item_id)
  )`,
  `CREATE TABLE IF NOT EXISTS v2_hours (
    session_id TEXT NOT NULL,
    challenge TEXT NOT NULL,
    label TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (session_id, challenge)
  )`,
  `CREATE TABLE IF NOT EXISTS v2_profile (
    session_id TEXT PRIMARY KEY,
    handle TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    lens TEXT,
    is_public INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_published (
    slug TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    challenge TEXT NOT NULL,
    title TEXT NOT NULL,
    lens TEXT,
    summary TEXT NOT NULL,
    payload TEXT NOT NULL,
    score INTEGER NOT NULL,
    forks INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_links (
    token TEXT PRIMARY KEY,
    admin_key TEXT NOT NULL,
    challenge TEXT NOT NULL,
    label TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_link_results (
    id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    candidate TEXT NOT NULL,
    score INTEGER NOT NULL,
    stars INTEGER NOT NULL,
    payload TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_teams (
    token TEXT PRIMARY KEY,
    admin_key TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_team_tasks (
    id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    member TEXT NOT NULL,
    task TEXT NOT NULL,
    move TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS v2_scans (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    lens TEXT NOT NULL,
    tools TEXT NOT NULL,
    answers TEXT NOT NULL,
    result TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS v2_scans_session ON v2_scans(session_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS v2_runs (
    session_id TEXT NOT NULL,
    day TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (session_id, day)
  )`,
];

let ready = false;
export async function ensureV2(): Promise<void> {
  if (ready) return;
  await ensureSchema();
  const db = getDb();
  for (const sql of V2_TABLES) await db.execute(sql);
  ready = true;
}

type Row = Record<string, unknown>;
const id = () => crypto.randomUUID();
export const newToken = (n = 10) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");

// ---------- attempts ----------
export interface Attempt {
  id: string;
  challenge: string;
  lab: string;
  score: number;
  stars: number;
  passed: boolean;
  mode: string;
  blind: boolean;
  payload: unknown;
  createdAt: number;
}

function toAttempt(r: Row): Attempt {
  let payload: unknown = null;
  try {
    payload = JSON.parse(String(r.payload));
  } catch {}
  return {
    id: String(r.id),
    challenge: String(r.challenge),
    lab: String(r.lab),
    score: Number(r.score),
    stars: Number(r.stars),
    passed: Number(r.passed) === 1,
    mode: String(r.mode),
    blind: Number(r.blind) === 1,
    payload,
    createdAt: Number(r.created_at),
  };
}

export async function saveAttempt(a: {
  sessionId: string;
  challenge: string;
  lab: string;
  score: number;
  stars: number;
  passed: boolean;
  mode: string;
  blind?: boolean;
  payload: unknown;
}): Promise<string> {
  await ensureV2();
  const aid = id();
  await getDb().execute({
    sql: `INSERT INTO v2_attempts (id, session_id, challenge, lab, score, stars, passed, mode, blind, payload, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    args: [aid, a.sessionId, a.challenge, a.lab, a.score, a.stars, a.passed ? 1 : 0, a.mode, a.blind ? 1 : 0,
      JSON.stringify(a.payload).slice(0, 20000), Date.now()],
  });
  return aid;
}

export async function listAttempts(sessionId: string): Promise<Attempt[]> {
  await ensureV2();
  const res = await getDb().execute({
    sql: `SELECT * FROM v2_attempts WHERE session_id = ? ORDER BY created_at ASC`,
    args: [sessionId],
  });
  return res.rows.map((r) => toAttempt(r as Row));
}

export async function getAttempt(attemptId: string, sessionId: string): Promise<Attempt | null> {
  await ensureV2();
  const res = await getDb().execute({
    sql: `SELECT * FROM v2_attempts WHERE id = ? AND session_id = ?`,
    args: [attemptId, sessionId],
  });
  return res.rows[0] ? toAttempt(res.rows[0] as Row) : null;
}

/** First and best attempt per challenge, for ghost replay and the skill map. */
export interface ChallengeProgress {
  challenge: string;
  first: Attempt;
  best: Attempt;
  latest: Attempt;
  attempts: number;
}

export function summarise(attempts: Attempt[]): ChallengeProgress[] {
  const map = new Map<string, ChallengeProgress>();
  for (const a of attempts) {
    const p = map.get(a.challenge);
    if (!p) {
      map.set(a.challenge, { challenge: a.challenge, first: a, best: a, latest: a, attempts: 1 });
    } else {
      p.attempts++;
      p.latest = a;
      if (a.score > p.best.score || (a.score === p.best.score && a.stars > p.best.stars)) p.best = a;
    }
  }
  return [...map.values()];
}

// ---------- runs (rate limit for live model calls) ----------
export async function bumpRuns(sessionId: string): Promise<number> {
  await ensureV2();
  const day = new Date().toISOString().slice(0, 10);
  await getDb().execute({
    sql: `INSERT INTO v2_runs (session_id, day, count) VALUES (?,?,1)
          ON CONFLICT(session_id, day) DO UPDATE SET count = count + 1`,
    args: [sessionId, day],
  });
  const res = await getDb().execute({ sql: `SELECT count FROM v2_runs WHERE session_id=? AND day=?`, args: [sessionId, day] });
  return Number((res.rows[0] as Row)?.count ?? 0);
}

export async function runsThisMonth(): Promise<number> {
  await ensureV2();
  const month = new Date().toISOString().slice(0, 7);
  const res = await getDb().execute({ sql: `SELECT COALESCE(SUM(count),0) AS n FROM v2_runs WHERE day LIKE ?`, args: [`${month}%`] });
  return Number((res.rows[0] as Row)?.n ?? 0);
}

// ---------- custom (bring your own task) ----------
export async function saveCustom(c: { sessionId: string; lens: LensId; task: string; move: MoveId; minutes: number }) {
  await ensureV2();
  const cid = id();
  await getDb().execute({
    sql: `INSERT INTO v2_custom (id, session_id, lens, task, move, minutes, created_at) VALUES (?,?,?,?,?,?,?)`,
    args: [cid, c.sessionId, c.lens, c.task.slice(0, 200), c.move, c.minutes, Date.now()],
  });
  return cid;
}

export async function latestCustom(sessionId: string) {
  await ensureV2();
  const res = await getDb().execute({
    sql: `SELECT * FROM v2_custom WHERE session_id=? ORDER BY created_at DESC LIMIT 1`,
    args: [sessionId],
  });
  const r = res.rows[0] as Row | undefined;
  return r ? { lens: String(r.lens) as LensId, task: String(r.task), move: String(r.move) as MoveId, minutes: Number(r.minutes) } : null;
}

// ---------- spaced review ----------
const DAY = 86_400_000;
export async function recordReview(sessionId: string, itemId: string, correct: boolean) {
  await ensureV2();
  // Wrong answers come back in 2 days; right ones in 7.
  const due = Date.now() + (correct ? 7 : 2) * DAY;
  await getDb().execute({
    sql: `INSERT INTO v2_review (session_id, item_id, correct, due_at) VALUES (?,?,?,?)
          ON CONFLICT(session_id, item_id) DO UPDATE SET correct=excluded.correct, due_at=excluded.due_at`,
    args: [sessionId, itemId, correct ? 1 : 0, due],
  });
}

export async function dueReviews(sessionId: string): Promise<string[]> {
  await ensureV2();
  const res = await getDb().execute({
    sql: `SELECT item_id FROM v2_review WHERE session_id=? AND correct=0 AND due_at <= ? LIMIT 5`,
    args: [sessionId, Date.now()],
  });
  return res.rows.map((r) => String((r as Row).item_id));
}

export async function pendingReviewCount(sessionId: string): Promise<{ due: number; upcoming: number }> {
  await ensureV2();
  const res = await getDb().execute({
    sql: `SELECT SUM(CASE WHEN due_at <= ? THEN 1 ELSE 0 END) AS due, COUNT(*) AS total FROM v2_review WHERE session_id=? AND correct=0`,
    args: [Date.now(), sessionId],
  });
  const r = res.rows[0] as Row;
  const due = Number(r?.due ?? 0);
  return { due, upcoming: Number(r?.total ?? 0) - due };
}

// ---------- hours ledger ----------
export async function setHours(sessionId: string, challenge: string, label: string, minutes: number) {
  await ensureV2();
  if (minutes <= 0) {
    await getDb().execute({ sql: `DELETE FROM v2_hours WHERE session_id=? AND challenge=?`, args: [sessionId, challenge] });
    return;
  }
  await getDb().execute({
    sql: `INSERT INTO v2_hours (session_id, challenge, label, minutes, created_at) VALUES (?,?,?,?,?)
          ON CONFLICT(session_id, challenge) DO UPDATE SET minutes=excluded.minutes, label=excluded.label`,
    args: [sessionId, challenge, label.slice(0, 120), Math.min(Math.round(minutes), 600), Date.now()],
  });
}

export async function listHours(sessionId: string) {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT challenge, label, minutes FROM v2_hours WHERE session_id=? ORDER BY minutes DESC`, args: [sessionId] });
  return res.rows.map((r) => ({ challenge: String((r as Row).challenge), label: String((r as Row).label), minutes: Number((r as Row).minutes) }));
}

// ---------- profile / portfolio ----------
export interface Profile {
  sessionId: string;
  handle: string;
  displayName: string;
  lens: LensId | null;
  isPublic: boolean;
}

function toProfile(r: Row): Profile {
  return {
    sessionId: String(r.session_id),
    handle: String(r.handle),
    displayName: String(r.display_name),
    lens: r.lens ? (String(r.lens) as LensId) : null,
    isPublic: Number(r.is_public) === 1,
  };
}

export async function getProfile(sessionId: string): Promise<Profile | null> {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT * FROM v2_profile WHERE session_id=?`, args: [sessionId] });
  return res.rows[0] ? toProfile(res.rows[0] as Row) : null;
}

export async function getProfileByHandle(handle: string): Promise<Profile | null> {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT * FROM v2_profile WHERE handle=?`, args: [handle.toLowerCase()] });
  return res.rows[0] ? toProfile(res.rows[0] as Row) : null;
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

export async function upsertProfile(sessionId: string, displayName: string, isPublic: boolean, lens: LensId | null): Promise<Profile> {
  await ensureV2();
  const existing = await getProfile(sessionId);
  const db = getDb();
  if (existing) {
    await db.execute({
      sql: `UPDATE v2_profile SET display_name=?, is_public=?, lens=? WHERE session_id=?`,
      args: [displayName, isPublic ? 1 : 0, lens, sessionId],
    });
    return { ...existing, displayName, isPublic, lens };
  }
  const base = slugify(displayName) || "learner";
  let handle = base;
  for (let i = 0; i < 5; i++) {
    const taken = await getProfileByHandle(handle);
    if (!taken) break;
    handle = `${base}-${newToken(4)}`;
  }
  await db.execute({
    sql: `INSERT INTO v2_profile (session_id, handle, display_name, lens, is_public, created_at) VALUES (?,?,?,?,?,?)`,
    args: [sessionId, handle, displayName, lens, isPublic ? 1 : 0, Date.now()],
  });
  return { sessionId, handle, displayName, lens, isPublic };
}

// ---------- published workflows (gallery) ----------
export interface Published {
  slug: string;
  sessionId: string;
  challenge: string;
  title: string;
  lens: string | null;
  summary: string;
  payload: unknown;
  score: number;
  forks: number;
  createdAt: number;
  author?: string | null;
  authorHandle?: string | null;
}

function toPublished(r: Row): Published {
  let payload: unknown = null;
  try {
    payload = JSON.parse(String(r.payload));
  } catch {}
  return {
    slug: String(r.slug),
    sessionId: String(r.session_id),
    challenge: String(r.challenge),
    title: String(r.title),
    lens: r.lens ? String(r.lens) : null,
    summary: String(r.summary),
    payload,
    score: Number(r.score),
    forks: Number(r.forks),
    createdAt: Number(r.created_at),
    author: r.display_name ? String(r.display_name) : null,
    authorHandle: r.handle && Number(r.is_public) === 1 ? String(r.handle) : null,
  };
}

const PUB_SELECT = `SELECT w.*, p.display_name, p.handle, p.is_public FROM v2_published w LEFT JOIN v2_profile p ON p.session_id = w.session_id`;

export async function publish(p: { sessionId: string; challenge: string; title: string; lens: string | null; summary: string; payload: unknown; score: number }) {
  await ensureV2();
  const slug = `${slugify(p.title)}-${newToken(4)}`;
  await getDb().execute({
    sql: `INSERT INTO v2_published (slug, session_id, challenge, title, lens, summary, payload, score, forks, created_at) VALUES (?,?,?,?,?,?,?,?,0,?)`,
    args: [slug, p.sessionId, p.challenge, p.title.slice(0, 90), p.lens, p.summary.slice(0, 300), JSON.stringify(p.payload).slice(0, 20000), p.score, Date.now()],
  });
  return slug;
}

export async function listPublished(opts: { lens?: string; challenge?: string; sessionId?: string; limit?: number } = {}): Promise<Published[]> {
  await ensureV2();
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (opts.lens) { where.push("w.lens = ?"); args.push(opts.lens); }
  if (opts.challenge) { where.push("w.challenge = ?"); args.push(opts.challenge); }
  if (opts.sessionId) { where.push("w.session_id = ?"); args.push(opts.sessionId); }
  const res = await getDb().execute({
    sql: `${PUB_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY w.forks DESC, w.created_at DESC LIMIT ${opts.limit ?? 60}`,
    args,
  });
  return res.rows.map((r) => toPublished(r as Row));
}

export async function getPublished(slug: string): Promise<Published | null> {
  await ensureV2();
  const res = await getDb().execute({ sql: `${PUB_SELECT} WHERE w.slug = ?`, args: [slug] });
  return res.rows[0] ? toPublished(res.rows[0] as Row) : null;
}

export async function bumpFork(slug: string) {
  await ensureV2();
  await getDb().execute({ sql: `UPDATE v2_published SET forks = forks + 1 WHERE slug=?`, args: [slug] });
}

// ---------- employer challenge links ----------
export async function createLink(challenge: string, label: string) {
  await ensureV2();
  const token = newToken(10);
  const adminKey = newToken(16);
  await getDb().execute({
    sql: `INSERT INTO v2_links (token, admin_key, challenge, label, created_at) VALUES (?,?,?,?,?)`,
    args: [token, adminKey, challenge, label.slice(0, 80), Date.now()],
  });
  return { token, adminKey };
}

export async function getLink(token: string) {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT * FROM v2_links WHERE token=?`, args: [token] });
  const r = res.rows[0] as Row | undefined;
  return r ? { token: String(r.token), adminKey: String(r.admin_key), challenge: String(r.challenge), label: String(r.label), createdAt: Number(r.created_at) } : null;
}

export async function addLinkResult(token: string, candidate: string, score: number, stars: number, payload: unknown) {
  await ensureV2();
  await getDb().execute({
    sql: `INSERT INTO v2_link_results (id, token, candidate, score, stars, payload, created_at) VALUES (?,?,?,?,?,?,?)`,
    args: [id(), token, candidate.slice(0, 80), score, stars, JSON.stringify(payload).slice(0, 20000), Date.now()],
  });
}

export async function listLinkResults(token: string) {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT * FROM v2_link_results WHERE token=? ORDER BY score DESC, created_at ASC`, args: [token] });
  return res.rows.map((r) => {
    const row = r as Row;
    let payload: unknown = null;
    try { payload = JSON.parse(String(row.payload)); } catch {}
    return { id: String(row.id), candidate: String(row.candidate), score: Number(row.score), stars: Number(row.stars), payload, createdAt: Number(row.created_at) };
  });
}

// ---------- team audit ----------
export async function createTeam(name: string) {
  await ensureV2();
  const token = newToken(8);
  const adminKey = newToken(16);
  await getDb().execute({ sql: `INSERT INTO v2_teams (token, admin_key, name, created_at) VALUES (?,?,?,?)`, args: [token, adminKey, name.slice(0, 80), Date.now()] });
  return { token, adminKey };
}

export async function getTeam(token: string) {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT * FROM v2_teams WHERE token=?`, args: [token] });
  const r = res.rows[0] as Row | undefined;
  return r ? { token: String(r.token), adminKey: String(r.admin_key), name: String(r.name) } : null;
}

export async function addTeamTask(token: string, member: string, task: string, move: MoveId, minutes: number) {
  await ensureV2();
  await getDb().execute({
    sql: `INSERT INTO v2_team_tasks (id, token, member, task, move, minutes, created_at) VALUES (?,?,?,?,?,?,?)`,
    args: [id(), token, member.slice(0, 60), task.slice(0, 200), move, Math.min(minutes, 600), Date.now()],
  });
}

export async function listTeamTasks(token: string) {
  await ensureV2();
  const res = await getDb().execute({ sql: `SELECT member, task, move, minutes FROM v2_team_tasks WHERE token=? ORDER BY created_at ASC`, args: [token] });
  return res.rows.map((r) => ({ member: String((r as Row).member), task: String((r as Row).task), move: String((r as Row).move) as MoveId, minutes: Number((r as Row).minutes) }));
}

// ---------- V1 certificates for a learner (read-only) ----------
export async function certsForSession(sessionId: string) {
  await ensureV2();
  const res = await getDb().execute({
    sql: `SELECT c.verify_token, c.issued_at, c.learner_name, t.title AS track_title, t.slug AS track_slug
          FROM certificates c JOIN tracks t ON t.id = c.track_id WHERE c.session_id = ? ORDER BY c.issued_at ASC`,
    args: [sessionId],
  });
  return res.rows.map((r) => ({
    verifyToken: String((r as Row).verify_token),
    issuedAt: String((r as Row).issued_at),
    learnerName: String((r as Row).learner_name),
    trackTitle: String((r as Row).track_title),
    trackSlug: String((r as Row).track_slug),
  }));
}

// ---------- gap scans ----------
export interface ScanRow {
  id: string;
  lens: LensId;
  tools: string[];
  result: ScanResult;
  createdAt: number;
}

export async function saveScan(sessionId: string, lens: LensId, tools: string[], answers: ScanAnswer[], result: ScanResult) {
  await ensureV2();
  const scanId = id();
  await getDb().execute({
    sql: "INSERT INTO v2_scans (id, session_id, lens, tools, answers, result, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    args: [scanId, sessionId, lens, JSON.stringify(tools), JSON.stringify(answers), JSON.stringify(result), Date.now()],
  });
  return scanId;
}

/** First and latest scan for a learner (null when they haven't scanned). */
export async function scansFor(sessionId: string): Promise<{ first: ScanRow | null; latest: ScanRow | null; count: number }> {
  await ensureV2();
  const res = await getDb().execute({
    sql: "SELECT id, lens, tools, result, created_at FROM v2_scans WHERE session_id = ? ORDER BY created_at ASC",
    args: [sessionId],
  });
  const rows: ScanRow[] = res.rows.map((r) => ({
    id: String(r.id),
    lens: String(r.lens) as LensId,
    tools: JSON.parse(String(r.tools)) as string[],
    result: JSON.parse(String(r.result)) as ScanResult,
    createdAt: Number(r.created_at),
  }));
  return { first: rows[0] ?? null, latest: rows[rows.length - 1] ?? null, count: rows.length };
}
