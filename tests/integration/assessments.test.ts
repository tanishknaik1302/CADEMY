import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { curriculum } from '@/curriculum';
import * as t from '@/server/db/schema';
import { getQuiz, listQuizzes, submitAssessment, submitQuiz } from '@/server/services/assessments';
import { createTestUser, setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

let conn: TestConnection;
beforeAll(async () => {
  conn = await setupTestDb();
});
afterAll(async () => {
  await teardownTestDb(conn);
});

describe('quizzes', () => {
  const quiz = curriculum.quizzes[0]!;

  it('lists every quiz and hides answers until submission', async () => {
    const u = await createTestUser(conn, 'quiz-lister');
    expect(await listQuizzes(u.id)).toHaveLength(curriculum.quizzes.length);
    const q = await getQuiz(quiz.slug);
    expect(q.questions).toHaveLength(quiz.questions.length);
    expect(Object.keys(q.questions[0]!)).not.toContain('answerIndex');
    expect(Object.keys(q.questions[0]!)).not.toContain('explanation');
  });

  it('scores a submission and credits the skills it covers', async () => {
    const u = await createTestUser(conn, 'quiz-taker');
    const answers = Object.fromEntries(quiz.questions.map((q) => [q.id, q.answer]));
    const result = await submitQuiz(u.id, quiz.slug, answers);
    expect(result.score).toBe(quiz.questions.length);
    expect(result.results.every((r) => r.correct)).toBe(true);
    const skill = quiz.questions[0]!.skill;
    const rows = await conn.db.select().from(t.userSkill).where(and(eq(t.userSkill.userId, u.id), eq(t.userSkill.skillSlug, skill)));
    expect(rows[0]?.evidence).toBeGreaterThan(0);
  });

  it('rejects answers to questions from another quiz', async () => {
    const u = await createTestUser(conn, 'quiz-cheat');
    const other = curriculum.quizzes[1]!.questions[0]!;
    await expect(submitQuiz(u.id, quiz.slug, { [other.id]: 0 })).rejects.toMatchObject({ status: 400 });
  });
});

describe('placement test', () => {
  const placement = curriculum.assessments.find((a) => a.kind === 'placement')!;
  const answersFor = (passLevels: number[]) =>
    Object.fromEntries(placement.questions.map((q) => [q.id, passLevels.includes(q.level) ? q.answer : (q.answer + 1) % q.choices.length]));

  it('places at the first level not yet known and stores it on the profile', async () => {
    const u = await createTestUser(conn, 'placed-learner');
    const result = await submitAssessment(u.id, 'placement', answersFor([1, 2]));
    expect(result.level).toBe(3);
    expect(result.recommendedProject).toBe(curriculum.projects.find((p) => p.level === 3)!.slug);
    const [profile] = await conn.db.select().from(t.profile).where(eq(t.profile.userId, u.id));
    expect(profile?.placementLevel).toBe(3);
  });

  it('never places beyond level 4', async () => {
    const u = await createTestUser(conn, 'expert-learner');
    const result = await submitAssessment(u.id, 'placement', answersFor([1, 2, 3, 4, 5]));
    expect(result.level).toBe(4);
    expect(result.score).toBe(placement.questions.length);
  });
});
