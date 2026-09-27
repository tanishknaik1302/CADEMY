import { desc, eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { getContentIndex } from './content';

export async function getHistory(userId: string) {
  const db = getDb();
  const idx = await getContentIndex();
  const [attempts, completions, quizzes, assessments, hints] = await Promise.all([
    db.select().from(t.projectAttempt).where(eq(t.projectAttempt.userId, userId)).orderBy(desc(t.projectAttempt.startedAt)).limit(200),
    db.select().from(t.projectCompletion).where(eq(t.projectCompletion.userId, userId)).orderBy(desc(t.projectCompletion.completedAt)).limit(200),
    db
      .select({ id: t.quizAttempt.id, quizSlug: t.quizAttempt.quizSlug, title: t.quiz.title, score: t.quizAttempt.score, total: t.quizAttempt.total, completedAt: t.quizAttempt.completedAt })
      .from(t.quizAttempt)
      .innerJoin(t.quiz, eq(t.quiz.slug, t.quizAttempt.quizSlug))
      .where(eq(t.quizAttempt.userId, userId))
      .orderBy(desc(t.quizAttempt.completedAt))
      .limit(100),
    db
      .select({ id: t.assessmentAttempt.id, slug: t.assessmentAttempt.assessmentSlug, title: t.assessment.title, score: t.assessmentAttempt.score, total: t.assessmentAttempt.total, result: t.assessmentAttempt.result, completedAt: t.assessmentAttempt.completedAt })
      .from(t.assessmentAttempt)
      .innerJoin(t.assessment, eq(t.assessment.slug, t.assessmentAttempt.assessmentSlug))
      .where(eq(t.assessmentAttempt.userId, userId))
      .orderBy(desc(t.assessmentAttempt.completedAt))
      .limit(50),
    db.select().from(t.userHint).where(eq(t.userHint.userId, userId)),
  ]);
  const title = (slug: string) => {
    const p = idx.projectsBySlug.get(slug);
    return p ? `${p.code} ${p.title}` : slug;
  };
  // Hint usage by skill: diagnostic, never shown as a penalty.
  const hintBySkill = new Map<string, number>();
  for (const h of hints) for (const s of idx.projectsBySlug.get(h.projectSlug)?.skills ?? []) hintBySkill.set(s.slug, (hintBySkill.get(s.slug) ?? 0) + 1);
  return {
    completions: completions.map((c) => ({
      id: c.id,
      projectSlug: c.projectSlug,
      title: title(c.projectSlug),
      completedAt: c.completedAt.toISOString(),
      hintsUsed: c.hintsUsed,
      solutionViewed: c.solutionViewed,
      independent: c.independent,
      confidence: c.confidence,
      performance: c.performance,
    })),
    attempts: attempts.map((a) => ({ id: a.id, projectSlug: a.projectSlug, title: title(a.projectSlug), outcome: a.outcome, hintsUsed: a.hintsUsed, solutionViewed: a.solutionViewed, startedAt: a.startedAt.toISOString(), endedAt: a.endedAt?.toISOString() ?? null })),
    quizzes: quizzes.map((q) => ({ ...q, completedAt: q.completedAt.toISOString() })),
    assessments: assessments.map((a) => ({ ...a, completedAt: a.completedAt.toISOString() })),
    hintUsageBySkill: [...hintBySkill.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([slug, count]) => ({ slug, name: idx.skills.get(slug)?.name ?? slug, count })),
  };
}
