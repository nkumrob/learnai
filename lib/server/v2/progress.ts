import "server-only";
import { listAttempts, listHours, summarise, pendingReviewCount, getProfile, certsForSession, listPublished, latestCustom } from "./db";
import { skillMap, streak, type BestLite } from "@/lib/v2/progress";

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
