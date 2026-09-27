import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { Errors } from '../api/http';
import { getDb, type Transaction } from '../db/client';
import * as t from '../db/schema';
import { applyPlacement, applyQuizAnswer, skillState } from '../engine/mastery';
import { placement, scoreAnswers } from '../engine/scoring';
import { logActivity } from './activity';
import { getContentIndex } from './content';
import { statsFromRow } from './learner';
import { refreshRecommendation } from './recommendations';

export const answersSchema = z.object({ answers: z.record(z.string().min(1).max(80), z.number().int().min(0).max(9)) });

/* ─────────────────────────── quizzes ─────────────────────────── */

export async function listQuizzes(userId: string) {
  const db = getDb();
  const [quizzes, counts, attempts] = await Promise.all([
    db.select().from(t.quiz).where(eq(t.quiz.published, true)).orderBy(asc(t.quiz.level), asc(t.quiz.sortOrder)),
    db.select({ quizSlug: t.quizQuestion.quizSlug, n: sql<number>`count(*)::int` }).from(t.quizQuestion).groupBy(t.quizQuestion.quizSlug),
    db.select().from(t.quizAttempt).where(eq(t.quizAttempt.userId, userId)).orderBy(desc(t.quizAttempt.completedAt)),
  ]);
  return quizzes.map((q) => {
    const mine = attempts.filter((a) => a.quizSlug === q.slug);
    return {
      slug: q.slug,
      title: q.title,
      description: q.description,
      level: q.level,
      questions: counts.find((c) => c.quizSlug === q.slug)?.n ?? 0,
      best: mine.length ? Math.max(...mine.map((a) => a.score)) : null,
      attempts: mine.length,
      lastAttemptAt: mine[0]?.completedAt.toISOString() ?? null,
    };
  });
}

export async function getQuiz(slug: string) {
  const db = getDb();
  const [quiz] = await db.select().from(t.quiz).where(and(eq(t.quiz.slug, slug), eq(t.quiz.published, true))).limit(1);
  if (!quiz) throw Errors.notFound('Quiz');
  const questions = await db.select().from(t.quizQuestion).where(eq(t.quizQuestion.quizSlug, slug)).orderBy(asc(t.quizQuestion.sortOrder));
  return {
    slug: quiz.slug,
    title: quiz.title,
    description: quiz.description,
    level: quiz.level,
    // Answers and explanations are only returned after submission.
    questions: questions.map((q) => ({ id: q.id, prompt: q.prompt, choices: q.choices, skill: q.skillSlug, difficulty: q.difficulty })),
  };
}

async function applySkillUpdates(userId: string, updates: Map<string, (s: ReturnType<typeof statsFromRow>) => ReturnType<typeof statsFromRow>>, tx: Transaction) {
  if (!updates.size) return;
  const rows = await tx.select().from(t.userSkill).where(eq(t.userSkill.userId, userId));
  const bySkill = new Map(rows.map((r) => [r.skillSlug, r]));
  for (const [skillSlug, fn] of updates) {
    const next = fn(statsFromRow(bySkill.get(skillSlug)));
    const state = skillState(next, { exposed: true });
    await tx
      .insert(t.userSkill)
      .values({ userId, skillSlug, state, ...next })
      .onConflictDoUpdate({ target: [t.userSkill.userId, t.userSkill.skillSlug], set: { state, ...next } });
  }
}

export async function submitQuiz(userId: string, slug: string, answers: Record<string, number>) {
  const db = getDb();
  const [quiz] = await db.select().from(t.quiz).where(and(eq(t.quiz.slug, slug), eq(t.quiz.published, true))).limit(1);
  if (!quiz) throw Errors.notFound('Quiz');
  const questions = await db.select().from(t.quizQuestion).where(eq(t.quizQuestion.quizSlug, slug)).orderBy(asc(t.quizQuestion.sortOrder));
  const unknown = Object.keys(answers).filter((id) => !questions.some((q) => q.id === id));
  if (unknown.length) throw Errors.invalid('Answers reference questions that are not in this quiz.');
  const scored = scoreAnswers(
    questions.map((q) => ({ id: q.id, skill: q.skillSlug, answer: q.answerIndex, choices: q.choices, explanation: q.explanation })),
    answers,
  );
  const updates = new Map<string, (s: ReturnType<typeof statsFromRow>) => ReturnType<typeof statsFromRow>>();
  for (const r of scored.results) {
    const prev = updates.get(r.skill);
    updates.set(r.skill, (s) => applyQuizAnswer(prev ? prev(s) : s, r.correct));
  }
  await db.transaction(async (tx) => {
    await tx.insert(t.quizAttempt).values({ userId, quizSlug: slug, answers, score: scored.score, total: scored.total });
    await applySkillUpdates(userId, updates, tx);
    await logActivity(userId, 'quiz_completed', { type: 'quiz', slug }, { score: scored.score, total: scored.total }, tx);
  });
  return {
    score: scored.score,
    total: scored.total,
    results: scored.results.map((r) => {
      const q = questions.find((x) => x.id === r.id)!;
      return { ...r, prompt: q.prompt, choices: q.choices };
    }),
  };
}

/* ─────────────────────────── assessments ─────────────────────────── */

export async function getAssessment(slug: string) {
  const db = getDb();
  const [a] = await db.select().from(t.assessment).where(and(eq(t.assessment.slug, slug), eq(t.assessment.published, true))).limit(1);
  if (!a) throw Errors.notFound('Assessment');
  const questions = await db.select().from(t.assessmentQuestion).where(eq(t.assessmentQuestion.assessmentSlug, slug)).orderBy(asc(t.assessmentQuestion.sortOrder));
  return { slug: a.slug, kind: a.kind, title: a.title, description: a.description, level: a.level, questions: questions.map((q) => ({ id: q.id, prompt: q.prompt, choices: q.choices, level: q.level })) };
}

export async function latestAssessmentAttempt(userId: string, slug: string) {
  const rows = await getDb()
    .select()
    .from(t.assessmentAttempt)
    .where(and(eq(t.assessmentAttempt.userId, userId), eq(t.assessmentAttempt.assessmentSlug, slug)))
    .orderBy(desc(t.assessmentAttempt.completedAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function submitAssessment(userId: string, slug: string, answers: Record<string, number>) {
  const db = getDb();
  const [a] = await db.select().from(t.assessment).where(and(eq(t.assessment.slug, slug), eq(t.assessment.published, true))).limit(1);
  if (!a) throw Errors.notFound('Assessment');
  const questions = await db.select().from(t.assessmentQuestion).where(eq(t.assessmentQuestion.assessmentSlug, slug)).orderBy(asc(t.assessmentQuestion.sortOrder));
  if (Object.keys(answers).some((id) => !questions.some((q) => q.id === id))) throw Errors.invalid('Answers reference questions that are not in this assessment.');
  const index = await getContentIndex();
  const outcome = placement({
    questions: questions.map((q) => ({ id: q.id, skill: q.skillSlug, answer: q.answerIndex, choices: q.choices, explanation: q.explanation, level: q.level })),
    answers,
    skillLevels: index.skillLevels,
    projects: index.projects.map((p) => ({ slug: p.slug, level: p.level, number: p.number, moduleSlug: p.moduleSlug })),
    modules: index.modules.map((m) => ({ slug: m.slug, level: m.level, order: m.order })),
  });
  const scored = scoreAnswers(
    questions.map((q) => ({ id: q.id, skill: q.skillSlug, answer: q.answerIndex, choices: q.choices, explanation: q.explanation })),
    answers,
  );
  const result = {
    level: outcome.level,
    strongSkills: outcome.strongSkills,
    weakSkills: outcome.weakSkills,
    missingPrerequisites: outcome.missingPrerequisites,
    recommendedProject: outcome.recommendedProject,
    recommendedPath: outcome.recommendedPath,
    byLevel: outcome.byLevel,
  };
  await db.transaction(async (tx) => {
    await tx.insert(t.assessmentAttempt).values({ userId, assessmentSlug: slug, answers, score: outcome.score, total: outcome.total, result });
    if (a.kind === 'placement') {
      await tx.update(t.profile).set({ placementLevel: outcome.level, placementCompletedAt: new Date() }).where(eq(t.profile.userId, userId));
      const updates = new Map<string, (s: ReturnType<typeof statsFromRow>) => ReturnType<typeof statsFromRow>>();
      for (const [skill, r] of Object.entries(scored.bySkill)) updates.set(skill, (s) => applyPlacement(s, r.correct / r.total));
      await applySkillUpdates(userId, updates, tx);
    }
    await logActivity(userId, 'assessment_completed', { type: 'assessment', slug }, { score: outcome.score, total: outcome.total, level: outcome.level }, tx);
  });
  await refreshRecommendation(userId);
  return {
    ...result,
    score: outcome.score,
    total: outcome.total,
    results: scored.results.map((r) => {
      const q = questions.find((x) => x.id === r.id)!;
      return { ...r, prompt: q.prompt, choices: q.choices };
    }),
  };
}
