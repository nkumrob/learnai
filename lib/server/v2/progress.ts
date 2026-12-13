import "server-only";
import { listAttempts, listHours, summarise, pendingReviewCount, getProfile, certsForSession, listPublished, latestCustom } from "./db";
import { skillMap, streak, type BestLite } from "@/lib/v2/progress";
import { scansFor } from "./db";
import { gapState, nextChallenge } from "@/lib/v2/gap";
import type { LensId } from "@/lib/v2/types";

/** Everything the progress page and portfolio need, in one read. */
export async function loadProgress(sessionId: string) {
  const attempts = await listAttempts(sessionId);
  const progress = summarise(attempts);
  const best: BestLite[] = progress.map((p) => ({
    challenge: p.challenge,
    stars: p.best.stars,
    score: p.best.score,
    firstScore: p.first.score,
    passed: p.best.passed,
  }));
  const [hours, reviews, profile, certs, published, custom] = await Promise.all([
    listHours(sessionId),
    pendingReviewCount(sessionId),
    getProfile(sessionId),
    certsForSession(sessionId),
    listPublished({ sessionId }),
    latestCustom(sessionId),
  ]);
  return {
    attempts,
    progress,
    best,
    skills: skillMap(best),
    streak: streak(attempts.filter((a) => a.passed).map((a) => a.createdAt)),
    hours,
    totalMinutes: hours.reduce((n, h) => n + h.minutes, 0),
    reviews,
    profile,
    certs,
    published,
    custom,
  };
}

/** The learner's gap now (scans + passes) and the one next challenge. */
export async function loadGap(sessionId: string) {
  const [scans, attempts, profile] = await Promise.all([scansFor(sessionId), listAttempts(sessionId), getProfile(sessionId)]);
  const progress = summarise(attempts);
  const passes = progress.map((p) => ({ challenge: p.challenge, stars: p.best.stars }));
  const lens: LensId = scans.latest?.lens ?? (profile?.lens as LensId | null) ?? "work";
  const state = gapState({ lens, first: scans.first?.result ?? null, latest: scans.latest?.result ?? null, passes });
  const passed = new Set(progress.filter((p) => p.best.passed).map((p) => p.challenge));
  return { state, next: nextChallenge(state, passed), scans, passed, progress, tools: scans.latest?.tools ?? [] };
}
