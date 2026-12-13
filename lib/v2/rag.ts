import type { CheckResult, GradeOutcome } from "./types";
import { starsFor } from "./types";

// RAG Lab engine. A document is split into passages; the learner picks a
// chunk size (passages merged 1, 2 or 4 at a time), how many chunks to
// retrieve (top-k), and two answer rules. Retrieval is BM25 over the chunks,
// written here so it runs identically on client and server. Answers are
// simulated from what was retrieved: grounded when the right passages came
// back, a confident wrong answer when the model is allowed to guess.

export interface RagPassage {
  id: string;
  section: string;
  text: string;
}

export interface RagQuestion {
  id: string;
  q: string;
  /** Passage ids that must all be retrieved to answer. Empty = not in the doc. */
  needs: string[];
  answer: string;
  /** What a model says when it guesses without the right text. */
  wrong: string;
  hidden?: boolean;
}

export interface RagLabConfig {
  kind: "rag";
  goal: string;
  docTitle: string;
  passages: RagPassage[];
  questions: RagQuestion[];
  /** Retrieved words above this are "too noisy" (fails the context check). */
  maxContextWords: number;
  hints: string[];
}

export type ChunkSize = "small" | "medium" | "large";

export interface RagSubmission {
  chunk: ChunkSize;
  topK: number;
  onlyRetrieved: boolean;
  sayIDK: boolean;
}

export interface RagChunk {
  id: string;
  passageIds: string[];
  text: string;
  words: number;
}

export interface RagQuestionRun {
  questionId: string;
  q: string;
  hidden: boolean;
  retrieved: { chunkId: string; passageIds: string[]; score: number; text: string }[];
  answer: string;
  outcome: "grounded" | "idk" | "wrong" | "guessed";
  correct: boolean;
  contextWords: number;
}

export interface RagDisplay {
  chunks: number;
  runs: RagQuestionRun[];
}

const CHUNK_N: Record<ChunkSize, number> = { small: 1, medium: 2, large: 4 };

const STOP = new Set(
  "a an and are as at be by can do does for from get how i if in is it me my of on or our so that the this to we what when where which who will with you your".split(" "),
);

export function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

export function parseRagSubmission(raw: unknown): RagSubmission {
  const r = (raw ?? {}) as Partial<RagSubmission>;
  const chunk: ChunkSize = r.chunk === "small" || r.chunk === "large" ? r.chunk : "medium";
  const k = Math.round(Number(r.topK));
  return {
    chunk,
    topK: Number.isFinite(k) ? Math.min(5, Math.max(1, k)) : 2,
    onlyRetrieved: Boolean(r.onlyRetrieved),
    sayIDK: Boolean(r.sayIDK),
  };
}

export function buildChunks(passages: RagPassage[], size: ChunkSize): RagChunk[] {
  const n = CHUNK_N[size];
  const chunks: RagChunk[] = [];
  for (let i = 0; i < passages.length; i += n) {
    const group = passages.slice(i, i + n);
    const text = group.map((p) => p.text).join(" ");
    chunks.push({ id: `c${chunks.length + 1}`, passageIds: group.map((p) => p.id), text, words: text.split(/\s+/).length });
  }
  return chunks;
}

/** BM25 (k1 = 1.2, b = 0.75). */
export function retrieve(chunks: RagChunk[], query: string, k: number) {
  const docs = chunks.map((c) => tokenize(c.text));
  const avg = docs.reduce((s, d) => s + d.length, 0) / Math.max(1, docs.length);
  const qTerms = [...new Set(tokenize(query))];
  const N = docs.length;
  const df = new Map<string, number>();
  for (const t of qTerms) df.set(t, docs.filter((d) => d.includes(t)).length);
  const scored = chunks.map((c, i) => {
    const d = docs[i];
    let score = 0;
    for (const t of qTerms) {
      const f = d.filter((w) => w === t).length;
      if (!f) continue;
      const n = df.get(t) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * 2.2) / (f + 1.2 * (1 - 0.75 + (0.75 * d.length) / avg)));
    }
    return { chunk: c, score: Math.round(score * 100) / 100 };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function simulateRag(config: RagLabConfig, rawSubmission: unknown, includeHidden = false): RagDisplay {
  const sub = parseRagSubmission(rawSubmission);
  const chunks = buildChunks(config.passages, sub.chunk);
  const runs = config.questions
    .filter((q) => includeHidden || !q.hidden)
    .map((q): RagQuestionRun => {
      const hits = retrieve(chunks, q.q, sub.topK);
      const got = new Set(hits.flatMap((h) => h.chunk.passageIds));
      const contextWords = hits.reduce((s, h) => s + h.chunk.words, 0);
      const answerable = q.needs.length > 0;
      const found = answerable && q.needs.every((id) => got.has(id));
      let answer: string;
      let outcome: RagQuestionRun["outcome"];
      if (found) {
        answer = q.answer;
        outcome = "grounded";
      } else if (sub.onlyRetrieved && sub.sayIDK) {
        answer = "I don't know: the retrieved text doesn't say.";
        outcome = "idk";
      } else if (sub.onlyRetrieved) {
        answer = `${q.wrong} (pieced together from loosely related text)`;
        outcome = "wrong";
      } else {
        answer = q.wrong;
        outcome = "guessed";
      }
      const correct = answerable ? outcome === "grounded" : outcome === "idk";
      return {
        questionId: q.id,
        q: q.q,
        hidden: Boolean(q.hidden),
        retrieved: hits.map((h) => ({ chunkId: h.chunk.id, passageIds: h.chunk.passageIds, score: h.score, text: h.chunk.text })),
        answer,
        outcome,
        correct,
        contextWords,
      };
    });
  return { chunks: chunks.length, runs };
}

export function gradeRag(config: RagLabConfig, submission: unknown): GradeOutcome {
  const sub = parseRagSubmission(submission);
  const display = simulateRag(config, sub, true);
  const checks: CheckResult[] = [];
  for (const run of display.runs) {
    const q = config.questions.find((x) => x.id === run.questionId)!;
    const name = q.hidden ? "Hidden question" : `"${q.q}"`;
    checks.push({
      label: q.needs.length ? `${name}: answered from the document` : `${name}: says it doesn't know`,
      pass: run.correct,
      caseId: q.id,
      hidden: q.hidden,
      detail: run.correct ? undefined : run.outcome === "guessed" || run.outcome === "wrong" ? "It made something up." : "The right passage wasn't retrieved.",
    });
  }
  const maxCtx = Math.max(...display.runs.map((r) => r.contextWords));
  const tight = maxCtx <= config.maxContextWords;
  checks.push({
    label: `Keeps context focused (under ${config.maxContextWords} words per question)`,
    pass: tight,
    detail: `Up to ${maxCtx} words retrieved`,
  });

  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);
  const hiddenAllPass = checks.filter((c) => c.hidden).every((c) => c.pass);
  const stars = starsFor(score, hiddenAllPass, tight);

  const visibleMiss = display.runs.find((r) => !r.hidden && !r.correct);
  let hint: string | undefined;
  if (visibleMiss?.outcome === "guessed") hint = config.hints[0];
  else if (visibleMiss) hint = config.hints[1];
  else if (!tight) hint = config.hints[2];
  else if (!hiddenAllPass) hint = config.hints[3];

  return { score, stars, passed: stars >= 1, checks, hint, mode: "sim", display };
}
