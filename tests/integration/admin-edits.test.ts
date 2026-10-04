/**
 * Admin editing of what learners see: levels, modules, quizzes, placement questions,
 * achievements and a project's dimensions and answers. Only administrators may edit,
 * input is validated, and a re-seed keeps the edited text.
 */
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { curriculum } from '@/curriculum';
import { drawnDimensionKeys } from '@/curriculum/validate';
import { seedCurriculum } from '@/server/db/seed';
import * as t from '@/server/db/schema';
import { getProjectAdmin } from '@/server/services/admin';
import { getContentIndex } from '@/server/services/content';
import { createTestUser, setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

vi.mock('@/server/auth/session', () => ({
  getSessionFromHeaders: async (h: Headers) => {
    const id = h.get('x-test-user');
    return id ? { id, email: `${id}@example.test`, name: id } : null;
  },
}));

const ORIGIN = 'http://localhost:3000';
const ADMIN = 'edit-admin';
const LEARNER = 'edit-learner';

function put(path: string, user: string, body: unknown) {
  return new Request(`${ORIGIN}${path}`, { method: 'PUT', headers: { 'content-type': 'application/json', 'x-test-user': user, origin: ORIGIN }, body: JSON.stringify(body) });
}
const params = <P>(p: P) => ({ params: Promise.resolve(p) });

let conn: TestConnection;
let adminsBefore: string | undefined;
beforeAll(async () => {
  conn = await setupTestDb();
  await createTestUser(conn, ADMIN);
  await createTestUser(conn, LEARNER);
  adminsBefore = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = `${ADMIN}@example.test`;
});
afterAll(async () => {
  process.env.ADMIN_EMAILS = adminsBefore;
  await teardownTestDb(conn);
});

describe('admin edits of learner-facing text', () => {
  const course = curriculum.courses[0]!;
  const mod = curriculum.modules[0]!;
  const quiz = curriculum.quizzes[0]!;
  const achievement = curriculum.achievements[0]!;

  it('is forbidden to learners', async () => {
    const { PUT } = await import('@/app/api/v1/admin/courses/[slug]/route');
    const res = await PUT(put(`/api/v1/admin/courses/${course.slug}`, LEARNER, { title: 'Hijacked', subtitle: 'Hijacked subtitle', description: 'x'.repeat(30) }), params({ slug: course.slug }));
    expect(res.status).toBe(403);
    const [row] = await conn.db.select().from(t.course).where(eq(t.course.slug, course.slug));
    expect(row!.title).toBe(course.title);
  });

  it('saves level, module, quiz and achievement text and shows it to learners', async () => {
    const courses = await import('@/app/api/v1/admin/courses/[slug]/route');
    const modules = await import('@/app/api/v1/admin/modules/[slug]/route');
    const quizzes = await import('@/app/api/v1/admin/quizzes/[slug]/route');
    const achievements = await import('@/app/api/v1/admin/achievements/[slug]/route');

    const c = await courses.PUT(put(`/api/v1/admin/courses/${course.slug}`, ADMIN, { title: 'Edited level', subtitle: 'An edited subtitle', description: 'An edited description of this level.' }), params({ slug: course.slug }));
    expect(c.status).toBe(200);
    const m = await modules.PUT(put(`/api/v1/admin/modules/${mod.slug}`, ADMIN, { title: 'Edited module', summary: 'An edited module summary.' }), params({ slug: mod.slug }));
    expect(m.status).toBe(200);
    const q = await quizzes.PUT(put(`/api/v1/admin/quizzes/${quiz.slug}`, ADMIN, { title: 'Edited quiz', description: 'An edited quiz description.' }), params({ slug: quiz.slug }));
    expect(q.status).toBe(200);
    const a = await achievements.PUT(put(`/api/v1/admin/achievements/${achievement.slug}`, ADMIN, { title: 'Edited badge', description: 'An edited achievement description.' }), params({ slug: achievement.slug }));
    expect(a.status).toBe(200);

    const index = await getContentIndex();
    expect(index.courses.find((x) => x.slug === course.slug)!.title).toBe('Edited level');
    expect(index.modules.find((x) => x.slug === mod.slug)!.title).toBe('Edited module');
  });

  it('rejects text that is too short and unknown items', async () => {
    const courses = await import('@/app/api/v1/admin/courses/[slug]/route');
    const bad = await courses.PUT(put(`/api/v1/admin/courses/${course.slug}`, ADMIN, { title: 'x', subtitle: 'y', description: 'z' }), params({ slug: course.slug }));
    expect(bad.status).toBe(400);
    const missing = await courses.PUT(put('/api/v1/admin/courses/no-such-level', ADMIN, { title: 'A level', subtitle: 'A subtitle', description: 'A long enough description.' }), params({ slug: 'no-such-level' }));
    expect(missing.status).toBe(404);
  });

  it('edits a placement question, checking the answer is one of the choices', async () => {
    const { PUT } = await import('@/app/api/v1/admin/placement-questions/[id]/route');
    const [question] = await conn.db.select().from(t.assessmentQuestion).limit(1);
    const body = { prompt: question!.prompt, choices: question!.choices, answerIndex: question!.answerIndex, explanation: question!.explanation, skillSlug: question!.skillSlug, level: question!.level };

    const wrong = await PUT(put(`/api/v1/admin/placement-questions/${question!.id}`, ADMIN, { ...body, answerIndex: question!.choices.length }), params({ id: question!.id }));
    expect(wrong.status).toBe(400);
    const unknownSkill = await PUT(put(`/api/v1/admin/placement-questions/${question!.id}`, ADMIN, { ...body, skillSlug: 'no-such-skill' }), params({ id: question!.id }));
    expect(unknownSkill.status).toBe(400);
    const ok = await PUT(put(`/api/v1/admin/placement-questions/${question!.id}`, ADMIN, { ...body, prompt: `${body.prompt} (edited)` }), params({ id: question!.id }));
    expect(ok.status).toBe(200);
    const [row] = await conn.db.select().from(t.assessmentQuestion).where(eq(t.assessmentQuestion.id, question!.id));
    expect(row!.prompt).toBe(`${body.prompt} (edited)`);
  });

  it('keeps edited text when the curriculum is re-seeded, unless forced', async () => {
    await seedCurriculum(conn.db, curriculum);
    const [kept] = await conn.db.select().from(t.course).where(eq(t.course.slug, course.slug));
    expect(kept!.title).toBe('Edited level');
    expect(kept!.level).toBe(course.level);
    const [keptBadge] = await conn.db.select().from(t.achievement).where(eq(t.achievement.slug, achievement.slug));
    expect(keptBadge!.title).toBe('Edited badge');

    await seedCurriculum(conn.db, curriculum, { force: true });
    const [reset] = await conn.db.select().from(t.course).where(eq(t.course.slug, course.slug));
    expect(reset!.title).toBe(course.title);
  });
});

describe('admin edits of project dimensions and answers', () => {
  // a project with a length that the drawing does not measure, and one it does
  const project = curriculum.projects.find((p) => p.drawing && p.evidence.some((e) => e.kind !== 'url' && e.expected !== undefined) && p.dimensions.some((d) => d.kind === 'length' && !drawnDimensionKeys(p).has(d.key)) && drawnDimensionKeys(p).size > 0)!;

  async function payload() {
    const { project: p, skills, prerequisites, hints } = await getProjectAdmin(project.slug);
    return {
      title: p.title,
      summary: p.summary,
      brief: p.brief,
      difficulty: p.difficulty,
      estimatedMinutes: p.estimatedMinutes,
      independence: p.independence,
      published: p.published,
      learningObjectives: p.learningObjectives,
      engineeringObjectives: p.engineeringObjectives,
      requirements: p.requirements,
      constraints: p.constraints,
      extensionChallenges: p.extensionChallenges,
      onshapeConcepts: p.onshapeConcepts,
      solutionExplanation: p.solutionExplanation,
      hints,
      prerequisites,
      skills,
      steps: p.steps,
      commonMistakes: p.commonMistakes,
      validationChecklist: p.validationChecklist,
      dimensions: p.dimensions.map((d) => ({ key: d.key, label: d.label, value: d.value, note: d.note })),
      evidence: p.evidence.map((e) => ({ id: e.id, label: e.label, help: e.help, required: e.required, expected: e.expected ?? null, relTol: e.relTol ?? null, absTol: e.absTol ?? null, min: e.min ?? null, max: e.max ?? null })),
    };
  }

  it('changes a size that is not on the drawing, and the expected answer', async () => {
    expect(project).toBeDefined();
    const { PUT } = await import('@/app/api/v1/admin/projects/[slug]/route');
    const body = await payload();
    const free = project.dimensions.find((d) => d.kind === 'length' && !drawnDimensionKeys(project).has(d.key))!;
    const answer = body.evidence.find((e) => e.expected !== null)!;
    body.dimensions = body.dimensions.map((d) => (d.key === free.key ? { ...d, value: d.value + 1, label: `${d.label} (edited)` } : d));
    body.evidence = body.evidence.map((e) => (e.id === answer.id ? { ...e, expected: answer.expected! * 2, label: `${e.label} (edited)` } : e));

    const res = await PUT(put(`/api/v1/admin/projects/${project.slug}`, ADMIN, body), params({ slug: project.slug }));
    expect(res.status).toBe(200);
    const [row] = await conn.db.select().from(t.project).where(eq(t.project.slug, project.slug));
    const dim = row!.dimensions.find((d) => d.key === free.key)!;
    expect(dim.value).toBe(free.value + 1);
    expect(dim.kind).toBe(free.kind);
    const ev = row!.evidence.find((e) => e.id === answer.id)!;
    expect(ev.expected).toBe(answer.expected! * 2);
    expect(ev.label).toContain('(edited)');
  });

  it('refuses to change a size measured on the drawing, or to add or rename dimensions', async () => {
    const { PUT } = await import('@/app/api/v1/admin/projects/[slug]/route');
    const drawn = [...drawnDimensionKeys(project)][0]!;
    const body = await payload();
    const moved = await PUT(put(`/api/v1/admin/projects/${project.slug}`, ADMIN, { ...body, dimensions: body.dimensions.map((d) => (d.key === drawn ? { ...d, value: d.value + 5 } : d)) }), params({ slug: project.slug }));
    expect(moved.status).toBe(400);
    expect((await moved.json()).error.message).toContain('drawing');

    const renamed = await PUT(put(`/api/v1/admin/projects/${project.slug}`, ADMIN, { ...body, dimensions: body.dimensions.map((d, i) => (i === 0 ? { ...d, key: 'renamed' } : d)) }), params({ slug: project.slug }));
    expect(renamed.status).toBe(400);
    const extraAnswer = await PUT(put(`/api/v1/admin/projects/${project.slug}`, ADMIN, { ...body, evidence: [...body.evidence, { ...body.evidence[0]!, id: 'extra' }] }), params({ slug: project.slug }));
    expect(extraAnswer.status).toBe(400);
  });

  it('is forbidden to learners', async () => {
    const { PUT } = await import('@/app/api/v1/admin/projects/[slug]/route');
    const res = await PUT(put(`/api/v1/admin/projects/${project.slug}`, LEARNER, await payload()), params({ slug: project.slug }));
    expect(res.status).toBe(403);
  });
});
