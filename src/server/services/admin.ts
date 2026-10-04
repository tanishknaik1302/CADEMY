/**
 * Curriculum administration. Every edit is validated against the whole
 * curriculum (same validator as the build) before it is saved, so admins
 * cannot publish broken prerequisites, unknown skills or inconsistent drawings.
 */
import { asc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { drawnDimensionKeys, validateCurriculum, type CurriculumInput } from '@/curriculum/validate';
import type { DimensionSpec, DrawingItem, EvidenceSpec, ProjectSource } from '@/curriculum/types';
import { Errors, ApiError } from '../api/http';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { invalidateContentCache } from './content';

const kinds = ['conceptual', 'strategy', 'feature', 'specific'] as const;

interface ProjectRelations {
  skills: (typeof t.projectSkill.$inferSelect)[];
  prerequisites: (typeof t.projectPrerequisite.$inferSelect)[];
  links: (typeof t.projectLink.$inferSelect)[];
  hints: (typeof t.hint.$inferSelect)[];
}

/** Converts a stored project (and its relation rows) back into curriculum source form. */
function toProjectSource(p: typeof t.project.$inferSelect, rel: ProjectRelations, isPublished: (slug: string) => boolean): ProjectSource {
  const mine = <R extends { projectSlug: string }>(rows: R[]) => rows.filter((x) => x.projectSlug === p.slug);
  const skills = mine(rel.skills);
  return {
    slug: p.slug,
    title: p.title,
    module: p.moduleSlug,
    type: p.projectType,
    independence: p.independence,
    difficulty: p.difficulty,
    minutes: p.estimatedMinutes,
    parts: p.partsCount,
    summary: p.summary,
    brief: p.brief,
    skills: {
      introduces: skills.filter((x) => x.role === 'introduces').map((x) => x.skillSlug),
      practices: skills.filter((x) => x.role === 'practices').map((x) => x.skillSlug),
      applies: skills.filter((x) => x.role === 'applies').map((x) => x.skillSlug),
    },
    prerequisites: mine(rel.prerequisites)
      .filter((x) => isPublished(x.prerequisiteSlug))
      .map((x) => x.prerequisiteSlug),
    learningObjectives: p.learningObjectives,
    engineeringObjectives: p.engineeringObjectives,
    onshapeConcepts: p.onshapeConcepts,
    requirements: p.requirements,
    dimensions: p.dimensions,
    constraints: p.constraints,
    steps: p.steps,
    hints: kinds.map((_, i) => mine(rel.hints).find((h) => h.level === i + 1)?.body ?? '') as [string, string, string, string],
    commonMistakes: p.commonMistakes,
    checklist: p.validationChecklist,
    evidence: p.evidence,
    extensions: p.extensionChallenges,
    solution: p.solutionExplanation,
    related: mine(rel.links)
      .filter((x) => isPublished(x.relatedSlug))
      .map((x) => x.relatedSlug),
    drawing: p.drawing ? { views: p.drawing.views.map((v) => ({ name: v.name, items: v.items as DrawingItem[] })), notes: p.drawing.notes } : undefined,
    // Engineering checks live in the TypeScript source only; they were verified at build time.
    checks: [],
  };
}

/** Rebuilds the curriculum from the database so it can be validated as a whole. */
export async function loadCurriculumFromDb(): Promise<CurriculumInput> {
  const db = getDb();
  const [categories, skills, lessons, courses, modules, projects, ps, pre, links, hints, quizzes, questions, assessments, aQuestions, achievements] = await Promise.all([
    db.select().from(t.skillCategory).orderBy(asc(t.skillCategory.sortOrder)),
    db.select().from(t.skill).orderBy(asc(t.skill.sortOrder)),
    db.select().from(t.lesson),
    db.select().from(t.course).orderBy(asc(t.course.level)),
    db.select().from(t.courseModule).orderBy(asc(t.courseModule.sortOrder)),
    db.select().from(t.project).where(eq(t.project.published, true)).orderBy(asc(t.project.number)),
    db.select().from(t.projectSkill),
    db.select().from(t.projectPrerequisite),
    db.select().from(t.projectLink),
    db.select().from(t.hint),
    db.select().from(t.quiz),
    db.select().from(t.quizQuestion),
    db.select().from(t.assessment),
    db.select().from(t.assessmentQuestion),
    db.select().from(t.achievement),
  ]);
  const lessonBySkill = new Map(lessons.map((l) => [l.skillSlug, l]));
  const published = new Set(projects.map((p) => p.slug));
  return {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, description: c.description })),
    skills: skills.map((s) => {
      const l = lessonBySkill.get(s.slug);
      return {
        slug: s.slug,
        category: s.categorySlug,
        name: s.name,
        summary: s.summary,
        tier: s.tier as 1 | 2 | 3 | 4 | 5,
        lesson: l
          ? { ...l.content, minutes: l.estimatedMinutes }
          : { explanation: '', why: '', whenToUse: '', whenNotToUse: '', commonMistakes: [], miniExercise: '', guidedExample: [], advancedApplication: '', onshapeLocation: '', minutes: 0 },
      };
    }),
    courses: courses.map((c) => ({ slug: c.slug, level: c.level as 1 | 2 | 3 | 4 | 5, title: c.title, subtitle: c.subtitle, description: c.description })),
    modules: modules.map((m) => ({ slug: m.slug, course: m.courseSlug, code: m.code, title: m.title, summary: m.summary })),
    projects: projects.map((p) => toProjectSource(p, { skills: ps, prerequisites: pre, links, hints }, (slug) => published.has(slug))),
    quizzes: quizzes.map((q) => ({
      slug: q.slug,
      title: q.title,
      description: q.description,
      level: q.level as 1 | 2 | 3 | 4 | 5,
      questions: questions
        .filter((x) => x.quizSlug === q.slug)
        .map((x) => ({ id: x.id, skill: x.skillSlug, prompt: x.prompt, choices: x.choices, answer: x.answerIndex, explanation: x.explanation, difficulty: x.difficulty as 1 | 2 | 3 | 4 | 5 })),
    })),
    assessments: assessments.map((a) => ({
      slug: a.slug,
      kind: a.kind,
      title: a.title,
      description: a.description,
      level: a.level,
      questions: aQuestions
        .filter((x) => x.assessmentSlug === a.slug)
        .map((x) => ({ id: x.id, skill: x.skillSlug, prompt: x.prompt, choices: x.choices, answer: x.answerIndex, explanation: x.explanation, difficulty: 3 as const, level: x.level as 1 | 2 | 3 | 4 | 5 })),
    })),
    achievements: achievements.map((a) => ({ slug: a.slug, title: a.title, description: a.description })),
  };
}

export async function consistencyReport() {
  const curriculum = await loadCurriculumFromDb();
  const { errors, warnings } = validateCurriculum(curriculum);
  return { errors, warnings, counts: { projects: curriculum.projects.length, skills: curriculum.skills.length, quizzes: curriculum.quizzes.length } };
}

export async function listProjectsAdmin() {
  return getDb()
    .select({ slug: t.project.slug, code: t.project.code, number: t.project.number, title: t.project.title, level: t.project.level, difficulty: t.project.difficulty, published: t.project.published, revision: t.project.revision, adminEditedAt: t.project.adminEditedAt, independence: t.project.independence, projectType: t.project.projectType })
    .from(t.project)
    .orderBy(asc(t.project.number));
}

export async function getProjectAdmin(slug: string) {
  const db = getDb();
  const [p] = await db.select().from(t.project).where(eq(t.project.slug, slug)).limit(1);
  if (!p) throw Errors.notFound('Project');
  const [skills, pre, hints] = await Promise.all([
    db.select().from(t.projectSkill).where(eq(t.projectSkill.projectSlug, slug)),
    db.select().from(t.projectPrerequisite).where(eq(t.projectPrerequisite.projectSlug, slug)),
    db.select().from(t.hint).where(eq(t.hint.projectSlug, slug)).orderBy(asc(t.hint.level)),
  ]);
  return { project: p, skills: skills.map((s) => ({ slug: s.skillSlug, role: s.role })), prerequisites: pre.map((x) => x.prerequisiteSlug), hints: hints.map((h) => h.body) };
}

const lines = z.array(z.string().trim().min(1).max(2000)).max(40);

export const projectAdminSchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(15).max(400),
  brief: z.string().trim().min(40).max(4000),
  difficulty: z.number().int().min(1).max(10),
  estimatedMinutes: z.number().int().min(1).max(2000),
  independence: z.enum(['tutorial', 'guided', 'partial', 'independent', 'challenge', 'capstone']),
  published: z.boolean(),
  learningObjectives: lines,
  engineeringObjectives: lines,
  requirements: lines,
  constraints: lines,
  extensionChallenges: lines,
  onshapeConcepts: lines,
  solutionExplanation: z.string().trim().min(60).max(8000),
  hints: z.array(z.string().trim().min(20).max(2000)).length(4),
  prerequisites: z.array(z.string().min(1).max(120)).max(10),
  skills: z.array(z.object({ slug: z.string().min(1).max(80), role: z.enum(['introduces', 'practices', 'applies']) })).min(1).max(20),
  steps: z.array(z.object({ title: z.string().trim().min(1).max(200), body: z.string().trim().min(1).max(4000) })).max(20),
  commonMistakes: z.array(z.object({ mistake: z.string().trim().min(1).max(600), fix: z.string().trim().min(1).max(600) })).max(10),
  validationChecklist: z.array(z.object({ id: z.string().min(1).max(20), text: z.string().trim().min(1).max(400), deliverable: z.boolean() })).min(2).max(30),
  /** Values, labels and notes of the existing dimension table; keys and kinds cannot change. Omitted = unchanged. */
  dimensions: z
    .array(z.object({ key: z.string().min(1).max(60), label: z.string().trim().min(1).max(120), value: z.number().finite(), note: z.string().trim().max(300).optional() }))
    .max(80)
    .optional(),
  /** Wording, expected values and tolerances of the existing evidence checks; ids and kinds cannot change. Omitted = unchanged. */
  evidence: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        label: z.string().trim().min(1).max(200),
        help: z.string().trim().min(1).max(1000),
        required: z.boolean(),
        expected: z.number().finite().nullable().optional(),
        relTol: z.number().min(0).max(1).nullable().optional(),
        absTol: z.number().finite().min(0).nullable().optional(),
        min: z.number().finite().nullable().optional(),
        max: z.number().finite().nullable().optional(),
      }),
    )
    .max(20)
    .optional(),
});

type DimensionInput = NonNullable<z.infer<typeof projectAdminSchema>['dimensions']>;
type EvidenceInput = NonNullable<z.infer<typeof projectAdminSchema>['evidence']>;

/** Applies edited values to the stored dimension table without letting keys, kinds or drawn sizes change. */
function mergeDimensions(existing: DimensionSpec[], input: DimensionInput, drawn: Set<string>): DimensionSpec[] {
  if (input.length !== existing.length || input.some((d, i) => d.key !== existing[i]!.key)) throw Errors.invalid('Dimensions can be edited but not added, removed or renamed here.');
  return existing.map((old, i) => {
    const d = input[i]!;
    if (drawn.has(old.key) && d.value !== old.value) throw Errors.invalid(`"${old.label}" is measured on the drawing, whose lines are not redrawn here, so its value cannot change.`);
    const { note: _note, ...rest } = old;
    return { ...rest, label: d.label, value: d.value, ...(d.note ? { note: d.note } : {}) };
  });
}

/** Applies edited wording and tolerances to the stored evidence checks; ids and kinds stay. */
function mergeEvidence(existing: EvidenceSpec[], input: EvidenceInput): EvidenceSpec[] {
  if (input.length !== existing.length || input.some((e, i) => e.id !== existing[i]!.id)) throw Errors.invalid('Evidence checks can be edited but not added, removed or renamed here.');
  return existing.map((old, i) => {
    const e = input[i]!;
    const next: EvidenceSpec = { id: old.id, label: e.label, kind: old.kind, required: e.required, help: e.help };
    if (old.kind === 'url') return next;
    for (const k of ['expected', 'relTol', 'absTol', 'min', 'max'] as const) {
      const v = e[k];
      if (v !== null && v !== undefined) next[k] = v;
    }
    return next;
  });
}

export async function updateProjectAdmin(slug: string, input: z.infer<typeof projectAdminSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(t.project).where(eq(t.project.slug, slug)).limit(1);
  if (!existing) throw Errors.notFound('Project');

  const dimensions = input.dimensions ? mergeDimensions(existing.dimensions, input.dimensions, drawnDimensionKeys(existing)) : existing.dimensions;
  const evidence = input.evidence ? mergeEvidence(existing.evidence, input.evidence) : existing.evidence;

  // Validate the whole curriculum with this edit applied before writing anything.
  const curriculum = await loadCurriculumFromDb();
  const draft = curriculum.projects.find((p) => p.slug === slug);
  const candidate: ProjectSource = {
    ...(draft ?? ({} as ProjectSource)),
    slug,
    module: existing.moduleSlug,
    type: existing.projectType,
    title: input.title,
    summary: input.summary,
    brief: input.brief,
    difficulty: input.difficulty,
    minutes: input.estimatedMinutes,
    independence: input.independence,
    learningObjectives: input.learningObjectives,
    engineeringObjectives: input.engineeringObjectives,
    requirements: input.requirements,
    constraints: input.constraints,
    extensions: input.extensionChallenges,
    onshapeConcepts: input.onshapeConcepts,
    solution: input.solutionExplanation,
    hints: input.hints as [string, string, string, string],
    prerequisites: input.prerequisites,
    skills: {
      introduces: input.skills.filter((s) => s.role === 'introduces').map((s) => s.slug),
      practices: input.skills.filter((s) => s.role === 'practices').map((s) => s.slug),
      applies: input.skills.filter((s) => s.role === 'applies').map((s) => s.slug),
    },
    steps: input.steps,
    commonMistakes: input.commonMistakes,
    checklist: input.validationChecklist,
    dimensions,
    evidence,
    drawing: existing.drawing ? { views: existing.drawing.views.map((v) => ({ name: v.name, items: v.items as DrawingItem[] })), notes: existing.drawing.notes } : undefined,
    related: draft?.related ?? [],
    parts: existing.partsCount,
    checks: [],
  };
  const order = await db.select({ slug: t.project.slug }).from(t.project).orderBy(asc(t.project.number));
  const position = new Map(order.map((o, i) => [o.slug, i]));
  const others = curriculum.projects.filter((p) => p.slug !== slug);
  const projects = (input.published ? [...others, candidate] : others).sort((a, b) => (position.get(a.slug) ?? 0) - (position.get(b.slug) ?? 0));
  const key = (e: { where: string; message: string }) => `${e.where}|${e.message}`;
  const before = new Set(validateCurriculum(curriculum).errors.map(key));
  const introduced = validateCurriculum({ ...curriculum, projects }).errors.filter((e) => !before.has(key(e)));
  if (introduced.length) throw new ApiError(422, 'invalid_input', 'This edit would make the curriculum inconsistent.', introduced);

  await db.transaction(async (tx) => {
    await tx
      .update(t.project)
      .set({
        title: input.title,
        summary: input.summary,
        brief: input.brief,
        difficulty: input.difficulty,
        estimatedMinutes: input.estimatedMinutes,
        independence: input.independence,
        published: input.published,
        learningObjectives: input.learningObjectives,
        engineeringObjectives: input.engineeringObjectives,
        requirements: input.requirements,
        constraints: input.constraints,
        extensionChallenges: input.extensionChallenges,
        onshapeConcepts: input.onshapeConcepts,
        solutionExplanation: input.solutionExplanation,
        steps: input.steps,
        commonMistakes: input.commonMistakes,
        validationChecklist: input.validationChecklist,
        dimensions,
        evidence,
        revision: existing.revision + 1,
        adminEditedAt: new Date(),
      })
      .where(eq(t.project.slug, slug));
    await tx.delete(t.hint).where(eq(t.hint.projectSlug, slug));
    await tx.insert(t.hint).values(input.hints.map((body, i) => ({ projectSlug: slug, level: i + 1, kind: kinds[i]!, body })));
    await tx.delete(t.projectPrerequisite).where(eq(t.projectPrerequisite.projectSlug, slug));
    if (input.prerequisites.length) await tx.insert(t.projectPrerequisite).values(input.prerequisites.map((p) => ({ projectSlug: slug, prerequisiteSlug: p })));
    await tx.delete(t.projectSkill).where(eq(t.projectSkill.projectSlug, slug));
    await tx.insert(t.projectSkill).values(input.skills.map((s) => ({ projectSlug: slug, skillSlug: s.slug, role: s.role })));
  });
  invalidateContentCache();
  return getProjectAdmin(slug);
}

/** Errors a publish/unpublish of a project would introduce (compared with the current state). */
async function publishingErrors(slug: string, published: boolean) {
  const db = getDb();
  const curriculum = await loadCurriculumFromDb();
  const before = new Set(validateCurriculum(curriculum).errors.map((e) => `${e.where}|${e.message}`));
  let projects = curriculum.projects.filter((p) => p.slug !== slug);
  if (published) {
    const [row] = await db.select().from(t.project).where(eq(t.project.slug, slug)).limit(1);
    if (!row) throw Errors.notFound('Project');
    const order = await db.select({ slug: t.project.slug }).from(t.project).orderBy(asc(t.project.number));
    const position = new Map(order.map((o, i) => [o.slug, i]));
    const [ps, pre, links, hints] = await Promise.all([
      db.select().from(t.projectSkill).where(eq(t.projectSkill.projectSlug, slug)),
      db.select().from(t.projectPrerequisite).where(eq(t.projectPrerequisite.projectSlug, slug)),
      db.select().from(t.projectLink).where(eq(t.projectLink.projectSlug, slug)),
      db.select().from(t.hint).where(eq(t.hint.projectSlug, slug)),
    ]);
    // Unpublished references are kept here so the validator reports them.
    const candidate = toProjectSource(row, { skills: ps, prerequisites: pre, links, hints }, () => true);
    projects = [...projects, candidate].sort((a, b) => (position.get(a.slug) ?? 0) - (position.get(b.slug) ?? 0));
  }
  return validateCurriculum({ ...curriculum, projects }).errors.filter((e) => !before.has(`${e.where}|${e.message}`));
}

export async function setPublished(kind: 'project' | 'lesson' | 'skill' | 'quiz', slug: string, published: boolean) {
  const db = getDb();
  if (kind === 'project') {
    const introduced = await publishingErrors(slug, published);
    if (introduced.length) throw new ApiError(422, 'invalid_input', `${published ? 'Publishing' : 'Unpublishing'} this project would make the curriculum inconsistent.`, introduced);
  }
  const table = kind === 'project' ? t.project : kind === 'lesson' ? t.lesson : kind === 'skill' ? t.skill : t.quiz;
  const rows = await db.update(table).set({ published }).where(eq(table.slug, slug)).returning({ slug: table.slug });
  if (!rows[0]) throw Errors.notFound(kind);
  invalidateContentCache();
  return { slug, published };
}

export const lessonAdminSchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(400),
  estimatedMinutes: z.number().int().min(1).max(120),
  content: z.object({
    explanation: z.string().trim().min(10).max(4000),
    why: z.string().trim().min(10).max(2000),
    whenToUse: z.string().trim().min(10).max(2000),
    whenNotToUse: z.string().trim().min(10).max(2000),
    commonMistakes: z.array(z.string().trim().min(1).max(600)).min(1).max(10),
    miniExercise: z.string().trim().min(10).max(2000),
    guidedExample: z.array(z.string().trim().min(1).max(600)).min(2).max(15),
    advancedApplication: z.string().trim().min(10).max(2000),
    onshapeLocation: z.string().trim().min(3).max(400),
  }),
});

export async function listLessonsAdmin() {
  return getDb()
    .select({ slug: t.lesson.slug, title: t.lesson.title, moduleSlug: t.lesson.moduleSlug, published: t.lesson.published, adminEditedAt: t.lesson.adminEditedAt })
    .from(t.lesson)
    .orderBy(asc(t.lesson.sortOrder));
}

export async function getLessonAdmin(slug: string) {
  const [l] = await getDb().select().from(t.lesson).where(eq(t.lesson.slug, slug)).limit(1);
  if (!l) throw Errors.notFound('Lesson');
  return l;
}

export async function updateLessonAdmin(slug: string, input: z.infer<typeof lessonAdminSchema>) {
  const rows = await getDb()
    .update(t.lesson)
    .set({ title: input.title, summary: input.summary, estimatedMinutes: input.estimatedMinutes, content: input.content, adminEditedAt: new Date() })
    .where(eq(t.lesson.slug, slug))
    .returning();
  if (!rows[0]) throw Errors.notFound('Lesson');
  invalidateContentCache();
  return rows[0];
}

export const skillAdminSchema = z.object({ name: z.string().trim().min(2).max(120), summary: z.string().trim().min(10).max(400), tier: z.number().int().min(1).max(5) });

export async function listSkillsAdmin() {
  return getDb().select().from(t.skill).orderBy(asc(t.skill.sortOrder));
}

export async function updateSkillAdmin(slug: string, input: z.infer<typeof skillAdminSchema>) {
  const rows = await getDb().update(t.skill).set({ ...input, adminEditedAt: new Date() }).where(eq(t.skill.slug, slug)).returning();
  if (!rows[0]) throw Errors.notFound('Skill');
  invalidateContentCache();
  return rows[0];
}

export async function listQuestionsAdmin() {
  const db = getDb();
  const [quizzes, questions] = await Promise.all([db.select().from(t.quiz).orderBy(asc(t.quiz.level), asc(t.quiz.sortOrder)), db.select().from(t.quizQuestion).orderBy(asc(t.quizQuestion.sortOrder))]);
  return quizzes.map((q) => ({ ...q, questions: questions.filter((x) => x.quizSlug === q.slug) }));
}

export const questionAdminSchema = z
  .object({
    prompt: z.string().trim().min(10).max(1000),
    choices: z.array(z.string().trim().min(1).max(300)).min(3).max(6),
    answerIndex: z.number().int().min(0).max(5),
    explanation: z.string().trim().min(20).max(1500),
    skillSlug: z.string().min(1).max(80),
    difficulty: z.number().int().min(1).max(5),
  })
  .refine((q) => q.answerIndex < q.choices.length, { message: 'The answer must be one of the choices.', path: ['answerIndex'] })
  .refine((q) => new Set(q.choices).size === q.choices.length, { message: 'Choices must be unique.', path: ['choices'] });

export async function updateQuestionAdmin(id: string, input: z.infer<typeof questionAdminSchema>) {
  const db = getDb();
  const skill = await db.select({ slug: t.skill.slug }).from(t.skill).where(inArray(t.skill.slug, [input.skillSlug])).limit(1);
  if (!skill[0]) throw Errors.invalid('Unknown skill.');
  const rows = await db.update(t.quizQuestion).set({ ...input, adminEditedAt: new Date() }).where(eq(t.quizQuestion.id, id)).returning();
  if (!rows[0]) throw Errors.notFound('Question');
  return rows[0];
}

/* ───────────── levels, modules, quizzes, placement questions, achievements ───────────── */

export async function listLevelsAdmin() {
  const db = getDb();
  const [courses, modules] = await Promise.all([db.select().from(t.course).orderBy(asc(t.course.level)), db.select().from(t.courseModule).orderBy(asc(t.courseModule.sortOrder))]);
  return courses.map((c) => ({ ...c, modules: modules.filter((m) => m.courseSlug === c.slug) }));
}

export const courseAdminSchema = z.object({
  title: z.string().trim().min(3).max(80),
  subtitle: z.string().trim().min(3).max(200),
  description: z.string().trim().min(20).max(1200),
});

export async function updateCourseAdmin(slug: string, input: z.infer<typeof courseAdminSchema>) {
  const rows = await getDb().update(t.course).set({ ...input, adminEditedAt: new Date() }).where(eq(t.course.slug, slug)).returning();
  if (!rows[0]) throw Errors.notFound('Level');
  invalidateContentCache();
  return rows[0];
}

export const moduleAdminSchema = z.object({ title: z.string().trim().min(3).max(120), summary: z.string().trim().min(10).max(500) });

export async function updateModuleAdmin(slug: string, input: z.infer<typeof moduleAdminSchema>) {
  const rows = await getDb().update(t.courseModule).set({ ...input, adminEditedAt: new Date() }).where(eq(t.courseModule.slug, slug)).returning();
  if (!rows[0]) throw Errors.notFound('Module');
  invalidateContentCache();
  return rows[0];
}

export const quizAdminSchema = z.object({ title: z.string().trim().min(3).max(120), description: z.string().trim().min(10).max(600) });

export async function updateQuizAdmin(slug: string, input: z.infer<typeof quizAdminSchema>) {
  const rows = await getDb().update(t.quiz).set({ ...input, adminEditedAt: new Date() }).where(eq(t.quiz.slug, slug)).returning();
  if (!rows[0]) throw Errors.notFound('Quiz');
  invalidateContentCache();
  return rows[0];
}

export async function listPlacementAdmin() {
  const db = getDb();
  const [assessments, questions] = await Promise.all([db.select().from(t.assessment), db.select().from(t.assessmentQuestion).orderBy(asc(t.assessmentQuestion.level), asc(t.assessmentQuestion.sortOrder))]);
  return assessments.map((a) => ({ ...a, questions: questions.filter((q) => q.assessmentSlug === a.slug) }));
}

export const placementQuestionAdminSchema = z
  .object({
    prompt: z.string().trim().min(10).max(1000),
    choices: z.array(z.string().trim().min(1).max(300)).min(3).max(6),
    answerIndex: z.number().int().min(0).max(5),
    explanation: z.string().trim().min(20).max(1500),
    skillSlug: z.string().min(1).max(80),
    level: z.number().int().min(1).max(5),
  })
  .refine((q) => q.answerIndex < q.choices.length, { message: 'The answer must be one of the choices.', path: ['answerIndex'] })
  .refine((q) => new Set(q.choices).size === q.choices.length, { message: 'Choices must be unique.', path: ['choices'] });

export async function updatePlacementQuestionAdmin(id: string, input: z.infer<typeof placementQuestionAdminSchema>) {
  const db = getDb();
  const skill = await db.select({ slug: t.skill.slug }).from(t.skill).where(eq(t.skill.slug, input.skillSlug)).limit(1);
  if (!skill[0]) throw Errors.invalid('Unknown skill.');
  const rows = await db.update(t.assessmentQuestion).set({ ...input, adminEditedAt: new Date() }).where(eq(t.assessmentQuestion.id, id)).returning();
  if (!rows[0]) throw Errors.notFound('Question');
  return rows[0];
}

export async function listAchievementsAdmin() {
  return getDb().select().from(t.achievement).orderBy(asc(t.achievement.sortOrder));
}

export const achievementAdminSchema = z.object({ title: z.string().trim().min(3).max(80), description: z.string().trim().min(10).max(300) });

export async function updateAchievementAdmin(slug: string, input: z.infer<typeof achievementAdminSchema>) {
  const rows = await getDb().update(t.achievement).set({ ...input, adminEditedAt: new Date() }).where(eq(t.achievement.slug, slug)).returning();
  if (!rows[0]) throw Errors.notFound('Achievement');
  invalidateContentCache();
  return rows[0];
}
