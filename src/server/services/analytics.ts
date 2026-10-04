/**
 * Site analytics for administrators: totals and trends from the app's own records (accounts,
 * sign-ins, progress, quizzes, placement, reports). Counts only: no individual's answers,
 * notes or portfolio are shown, and nothing is sent to an outside analytics service.
 */
import 'server-only';
import { and, count, eq, gte, isNotNull, sum } from 'drizzle-orm';
import { getDb } from '../db/client';
import * as t from '../db/schema';

const DAY = 24 * 60 * 60 * 1000;

/** The day (UTC, YYYY-MM-DD) a moment falls on. */
export const dayKey = (d: Date | string) => new Date(d).toISOString().slice(0, 10);

/** The last `days` days, oldest first, each with how many of `moments` fall on it. */
export function perDay(moments: (Date | string)[], now: Date, days = 30): { day: string; n: number }[] {
  const counts = new Map<string, number>();
  for (const m of moments) counts.set(dayKey(m), (counts.get(dayKey(m)) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const day = dayKey(new Date(now.getTime() - (days - 1 - i) * DAY));
    return { day, n: counts.get(day) ?? 0 };
  });
}

/** Distinct people per day, from (person, moment) pairs. */
export function distinctPerDay(events: { userId: string; at: Date | string }[], now: Date, days = 30): { day: string; n: number }[] {
  const seen = new Map<string, Set<string>>();
  for (const e of events) {
    const k = dayKey(e.at);
    if (!seen.has(k)) seen.set(k, new Set());
    seen.get(k)!.add(e.userId);
  }
  return perDay([], now, days).map(({ day }) => ({ day, n: seen.get(day)?.size ?? 0 }));
}

export async function siteAnalytics(now = new Date()) {
  const db = getDb();
  const since30 = new Date(now.getTime() - 30 * DAY);
  const since7 = new Date(now.getTime() - 7 * DAY);
  const [users, signIns, started, completions, lessonsDone, hintsOpened, quizzes, placements, reports, projects, courses] = await Promise.all([
    db.select({ createdAt: t.user.createdAt }).from(t.user),
    db
      .select({ userId: t.activity.userId, at: t.activity.createdAt })
      .from(t.activity)
      .where(and(eq(t.activity.type, 'signed_in'), gte(t.activity.createdAt, since30))),
    db.select({ n: count() }).from(t.userProjectProgress).where(isNotNull(t.userProjectProgress.startedAt)),
    db
      .select({ userId: t.projectCompletion.userId, projectSlug: t.projectCompletion.projectSlug, at: t.projectCompletion.completedAt, independent: t.projectCompletion.independent, solutionViewed: t.projectCompletion.solutionViewed })
      .from(t.projectCompletion),
    db.select({ n: count() }).from(t.userLessonProgress).where(isNotNull(t.userLessonProgress.completedAt)),
    db.select({ n: count() }).from(t.userHint),
    db.select({ n: count(), score: sum(t.quizAttempt.score), total: sum(t.quizAttempt.total) }).from(t.quizAttempt),
    db.select({ result: t.assessmentAttempt.result }).from(t.assessmentAttempt),
    db.select({ status: t.problemReport.status, n: count() }).from(t.problemReport).groupBy(t.problemReport.status),
    db.select({ slug: t.project.slug, code: t.project.code, title: t.project.title, level: t.project.level }).from(t.project),
    db.select({ level: t.course.level, title: t.course.title }).from(t.course),
  ]);

  const projectBySlug = new Map(projects.map((p) => [p.slug, p]));
  const completionsBy = new Map<string, number>();
  for (const c of completions) completionsBy.set(c.projectSlug, (completionsBy.get(c.projectSlug) ?? 0) + 1);
  const topProjects = [...completionsBy]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([slug, n]) => ({ slug, code: projectBySlug.get(slug)?.code ?? slug, title: projectBySlug.get(slug)?.title ?? slug, completions: n }));
  const byLevel = courses
    .sort((a, b) => a.level - b.level)
    .map((c) => ({ level: c.level, title: c.title, completions: completions.filter((x) => projectBySlug.get(x.projectSlug)?.level === c.level).length }));
  const placedAt = new Map<number, number>();
  for (const p of placements) placedAt.set(p.result.level, (placedAt.get(p.result.level) ?? 0) + 1);
  const quizScore = Number(quizzes[0]?.score ?? 0);
  const quizTotal = Number(quizzes[0]?.total ?? 0);
  const reportCount = (status: string) => reports.find((r) => r.status === status)?.n ?? 0;

  return {
    asOf: now.toISOString(),
    accounts: {
      total: users.length,
      new7: users.filter((u) => new Date(u.createdAt) >= since7).length,
      new30: users.filter((u) => new Date(u.createdAt) >= since30).length,
      active7: new Set(signIns.filter((e) => new Date(e.at) >= since7).map((e) => e.userId)).size,
      active30: new Set(signIns.map((e) => e.userId)).size,
    },
    daily: {
      signUps: perDay(users.map((u) => u.createdAt), now),
      activeLearners: distinctPerDay(signIns, now),
      completions: perDay(completions.map((c) => c.at), now),
    },
    learning: {
      projectsStarted: started[0]?.n ?? 0,
      projectsCompleted: completions.length,
      learnersWithACompletion: new Set(completions.map((c) => c.userId)).size,
      independentCompletions: completions.filter((c) => c.independent).length,
      solutionsViewed: completions.filter((c) => c.solutionViewed).length,
      lessonsCompleted: lessonsDone[0]?.n ?? 0,
      hintsOpened: hintsOpened[0]?.n ?? 0,
    },
    quizzes: { attempts: quizzes[0]?.n ?? 0, averagePercent: quizTotal ? Math.round((quizScore / quizTotal) * 100) : null },
    placement: { attempts: placements.length, byLevel: [...placedAt].sort((a, b) => a[0] - b[0]).map(([level, n]) => ({ level, n })) },
    reports: { open: reportCount('open'), resolved: reportCount('resolved') },
    topProjects,
    byLevel,
  };
}

export type SiteAnalytics = Awaited<ReturnType<typeof siteAnalytics>>;
