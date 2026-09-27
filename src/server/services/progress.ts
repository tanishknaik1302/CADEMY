/**
 * Project and lesson progress: attempts, checklists, evidence, hints, completion.
 * Every function takes the authenticated user's id; nothing trusts client ids.
 */
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { checkEvidence } from '@/lib/evidence';
import { isOnshapeDocumentUrl } from '@/lib/onshape-url';
import { ApiError, Errors } from '../api/http';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { applyPractice, completionPerformance, INDEPENDENT_THRESHOLD, skillState, type SkillState } from '../engine/mastery';
import { completionCheck, nextAction, percentComplete } from '../engine/progress';
import { logActivity } from './activity';
import { awardAchievements } from './achievements';
import { getContentIndex, getHints, getProjectRecord, type ProjectRecord } from './content';
import { statsFromRow } from './learner';
import { refreshRecommendation } from './recommendations';

export type ProgressRow = typeof t.userProjectProgress.$inferSelect;

async function requireProject(slug: string): Promise<ProjectRecord> {
  const p = await getProjectRecord(slug);
  if (!p) throw Errors.notFound('Project');
  return p;
}

async function getProgressRow(userId: string, slug: string): Promise<ProgressRow | null> {
  const rows = await getDb()
    .select()
    .from(t.userProjectProgress)
    .where(and(eq(t.userProjectProgress.userId, userId), eq(t.userProjectProgress.projectSlug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

async function getAttempt(id: string | null) {
  if (!id) return null;
  const rows = await getDb().select().from(t.projectAttempt).where(eq(t.projectAttempt.id, id)).limit(1);
  return rows[0] ?? null;
}

export interface ProjectProgressView {
  status: 'not_started' | 'in_progress' | 'completed';
  stepsDone: number[];
  checklistDone: string[];
  evidence: Record<string, string>;
  onshapeUrl: string | null;
  hintLevel: number;
  solutionViewed: boolean;
  timesCompleted: number;
  startedAt: string | null;
  completedAt: string | null;
  percent: number;
  nextAction: string | null;
  hints: { level: number; kind: string; body: string }[];
  solution: string | null;
}

export async function getProjectProgress(userId: string, slug: string): Promise<ProjectProgressView> {
  const project = await requireProject(slug);
  const row = await getProgressRow(userId, slug);
  const attempt = await getAttempt(row?.currentAttemptId ?? null);
  const hintLevel = attempt ? (attempt.solutionViewed ? 5 : attempt.hintsUsed) : 0;
  const snapshot = { stepsDone: row?.stepsDone ?? [], checklistDone: row?.checklistDone ?? [], evidence: row?.evidence ?? {} };
  const solutionUnlocked = hintLevel >= 5 || (row?.timesCompleted ?? 0) > 0;
  return {
    status: row?.status ?? 'not_started',
    stepsDone: snapshot.stepsDone,
    checklistDone: snapshot.checklistDone,
    evidence: snapshot.evidence,
    onshapeUrl: row?.onshapeUrl ?? null,
    hintLevel: Math.min(4, hintLevel),
    solutionViewed: attempt?.solutionViewed ?? false,
    timesCompleted: row?.timesCompleted ?? 0,
    startedAt: row?.startedAt?.toISOString() ?? null,
    completedAt: row?.completedAt?.toISOString() ?? null,
    percent: percentComplete(project.steps, project.validationChecklist, snapshot),
    nextAction: nextAction(project.steps, project.validationChecklist, snapshot),
    hints: await getHints(slug, Math.min(4, hintLevel)),
    solution: solutionUnlocked ? project.solutionExplanation : null,
  };
}

/** Starts (or resumes) the current attempt. Idempotent. */
export async function startProject(userId: string, slug: string): Promise<ProjectProgressView> {
  await requireProject(slug);
  const db = getDb();
  const row = await getProgressRow(userId, slug);
  if (row?.status === 'in_progress' && row.currentAttemptId) return getProjectProgress(userId, slug);

  await db.transaction(async (tx) => {
    const [attempt] = await tx.insert(t.projectAttempt).values({ userId, projectSlug: slug }).returning();
    const now = new Date();
    if (row) {
      await tx
        .update(t.userProjectProgress)
        .set({ status: 'in_progress', currentAttemptId: attempt!.id, stepsDone: [], checklistDone: [], evidence: {}, startedAt: now, lastActivityAt: now })
        .where(and(eq(t.userProjectProgress.userId, userId), eq(t.userProjectProgress.projectSlug, slug)));
    } else {
      await tx.insert(t.userProjectProgress).values({ userId, projectSlug: slug, status: 'in_progress', currentAttemptId: attempt!.id, startedAt: now, lastActivityAt: now });
    }
    await logActivity(userId, row && row.timesCompleted > 0 ? 'project_restarted' : 'project_started', { type: 'project', slug }, {}, tx);
  });
  return getProjectProgress(userId, slug);
}

export const progressPatchSchema = z
  .object({
    stepsDone: z.array(z.number().int().min(0).max(200)).max(200),
    checklistDone: z.array(z.string().min(1).max(20)).max(100),
    evidence: z.record(z.string().min(1).max(40), z.string().max(300)),
    onshapeUrl: z.union([z.string().trim().max(500), z.null()]),
  })
  .partial();

export async function updateProjectProgress(userId: string, slug: string, patch: z.infer<typeof progressPatchSchema>): Promise<ProjectProgressView> {
  const project = await requireProject(slug);
  let row = await getProgressRow(userId, slug);
  if (!row || row.status !== 'in_progress') {
    await startProject(userId, slug);
    row = await getProgressRow(userId, slug);
  }
  const set: Partial<typeof t.userProjectProgress.$inferInsert> = { lastActivityAt: new Date() };
  if (patch.stepsDone) {
    const invalid = patch.stepsDone.filter((i) => i >= project.steps.length);
    if (invalid.length) throw Errors.invalid('Unknown step.');
    set.stepsDone = [...new Set(patch.stepsDone)].sort((a, b) => a - b);
  }
  if (patch.checklistDone) {
    const ids = new Set(project.validationChecklist.map((c) => c.id));
    if (patch.checklistDone.some((id) => !ids.has(id))) throw Errors.invalid('Unknown checklist item.');
    set.checklistDone = [...new Set(patch.checklistDone)];
  }
  if (patch.evidence) {
    const ids = new Set(project.evidence.map((e) => e.id));
    if (Object.keys(patch.evidence).some((id) => !ids.has(id))) throw Errors.invalid('Unknown evidence field.');
    set.evidence = { ...(row?.evidence ?? {}), ...patch.evidence };
  }
  if (patch.onshapeUrl !== undefined) {
    const url = patch.onshapeUrl?.trim() || null;
    if (url && !isOnshapeDocumentUrl(url)) throw Errors.invalid('That does not look like an Onshape document link (https://cad.onshape.com/documents/…).');
    set.onshapeUrl = url;
  }
  await getDb()
    .update(t.userProjectProgress)
    .set(set)
    .where(and(eq(t.userProjectProgress.userId, userId), eq(t.userProjectProgress.projectSlug, slug)));
  return getProjectProgress(userId, slug);
}

/** Reveals hints strictly in order (1–4), then the solution (5). */
export async function revealHint(userId: string, slug: string, level: number): Promise<ProjectProgressView> {
  if (!Number.isInteger(level) || level < 1 || level > 5) throw Errors.invalid('Hint level must be 1–5.');
  await requireProject(slug);
  let row = await getProgressRow(userId, slug);
  if (!row || row.status !== 'in_progress' || !row.currentAttemptId) {
    await startProject(userId, slug);
    row = await getProgressRow(userId, slug);
  }
  const attempt = await getAttempt(row!.currentAttemptId);
  if (!attempt) throw new ApiError(409, 'conflict', 'No active attempt for this project.');
  const current = attempt.solutionViewed ? 5 : attempt.hintsUsed;
  if (level <= current) return getProjectProgress(userId, slug);
  if (level !== current + 1) throw Errors.invalid('Hints are revealed one at a time, in order.');

  await getDb().transaction(async (tx) => {
    await tx.insert(t.userHint).values({ userId, projectSlug: slug, attemptId: attempt.id, level }).onConflictDoNothing();
    await tx
      .update(t.projectAttempt)
      .set(level === 5 ? { solutionViewed: true } : { hintsUsed: level })
      .where(eq(t.projectAttempt.id, attempt.id));
    await tx.update(t.userProjectProgress).set({ lastActivityAt: new Date() }).where(and(eq(t.userProjectProgress.userId, userId), eq(t.userProjectProgress.projectSlug, slug)));
    await logActivity(userId, level === 5 ? 'solution_viewed' : 'hint_revealed', { type: 'project', slug }, { level }, tx);
  });
  return getProjectProgress(userId, slug);
}

export const completeSchema = z.object({ confidence: z.number().int().min(1).max(5) });

export interface CompletionSummary {
  project: { slug: string; code: string; title: string };
  performance: number;
  independent: boolean;
  hintsUsed: number;
  solutionViewed: boolean;
  skills: { slug: string; name: string; role: string; before: SkillState; after: SkillState; evidenceGained: number }[];
  achievements: { slug: string; title: string; description: string }[];
  next: { slug: string; code: string; title: string; reason: string } | null;
  extensions: string[];
  learningObjectives: string[];
}

export async function completeProject(userId: string, slug: string, input: z.infer<typeof completeSchema>): Promise<CompletionSummary> {
  const project = await requireProject(slug);
  const row = await getProgressRow(userId, slug);
  if (!row || row.status !== 'in_progress' || !row.currentAttemptId) throw new ApiError(409, 'conflict', 'Start the project before completing it.');
  const attempt = await getAttempt(row.currentAttemptId);
  if (!attempt) throw new ApiError(409, 'conflict', 'No active attempt for this project.');

  const check = completionCheck(project.validationChecklist, project.evidence, { stepsDone: row.stepsDone, checklistDone: row.checklistDone, evidence: row.evidence });
  if (!check.ready) {
    throw new ApiError(422, 'invalid_input', 'Some deliverables or measurements are not done yet.', { missingDeliverables: check.missingDeliverables, evidenceProblems: check.evidenceProblems });
  }

  const performance = completionPerformance({
    hintLevel: attempt.hintsUsed,
    solutionViewed: attempt.solutionViewed,
    confidence: input.confidence,
    optionalEvidenceSkipped: check.optionalEvidenceSkipped,
  });
  const independent = performance >= INDEPENDENT_THRESHOLD && !attempt.solutionViewed;
  const index = await getContentIndex();
  const meta = index.projectsBySlug.get(slug);
  const now = new Date();
  const skillChanges: CompletionSummary['skills'] = [];

  await getDb().transaction(async (tx) => {
    await tx.insert(t.projectCompletion).values({
      userId,
      projectSlug: slug,
      attemptId: attempt.id,
      hintsUsed: attempt.hintsUsed,
      solutionViewed: attempt.solutionViewed,
      independent,
      confidence: input.confidence,
      performance,
      evidence: row.evidence,
      onshapeUrl: row.onshapeUrl,
    });
    await tx.update(t.projectAttempt).set({ outcome: 'completed', endedAt: now }).where(eq(t.projectAttempt.id, attempt.id));
    await tx
      .update(t.userProjectProgress)
      .set({ status: 'completed', completedAt: now, lastActivityAt: now, currentAttemptId: null, timesCompleted: sql`${t.userProjectProgress.timesCompleted} + 1` })
      .where(and(eq(t.userProjectProgress.userId, userId), eq(t.userProjectProgress.projectSlug, slug)));

    const existing = await tx.select().from(t.userSkill).where(eq(t.userSkill.userId, userId));
    const bySkill = new Map(existing.map((r) => [r.skillSlug, r]));
    for (const s of meta?.skills ?? []) {
      const before = statsFromRow(bySkill.get(s.slug));
      const beforeState = skillState(before, { exposed: true });
      const after = applyPractice(before, { role: s.role, difficulty: project.difficulty, performance, repeatIndex: row.timesCompleted, solutionViewed: attempt.solutionViewed, now });
      const afterState = skillState(after, { exposed: true });
      await tx
        .insert(t.userSkill)
        .values({ userId, skillSlug: s.slug, state: afterState, ...after })
        .onConflictDoUpdate({ target: [t.userSkill.userId, t.userSkill.skillSlug], set: { state: afterState, ...after } });
      skillChanges.push({ slug: s.slug, name: index.skills.get(s.slug)?.name ?? s.slug, role: s.role, before: beforeState, after: afterState, evidenceGained: Number((after.evidence - before.evidence).toFixed(3)) });
    }
    await logActivity(userId, 'project_completed', { type: 'project', slug }, { performance, independent, hintsUsed: attempt.hintsUsed, solutionViewed: attempt.solutionViewed }, tx);
  });

  const earned = await awardAchievements(userId);
  const next = await refreshRecommendation(userId);
  return {
    project: { slug, code: project.code, title: project.title },
    performance,
    independent,
    hintsUsed: attempt.hintsUsed,
    solutionViewed: attempt.solutionViewed,
    skills: skillChanges,
    achievements: earned,
    next: next ? { slug: next.project.slug, code: next.project.code, title: next.project.title, reason: next.reason } : null,
    extensions: project.extensionChallenges,
    learningObjectives: project.learningObjectives,
  };
}

/** Starts a fresh attempt on a completed (or in-progress) project. */
export async function restartProject(userId: string, slug: string): Promise<ProjectProgressView> {
  await requireProject(slug);
  const row = await getProgressRow(userId, slug);
  if (row?.status === 'in_progress' && row.currentAttemptId) {
    await getDb().update(t.projectAttempt).set({ outcome: 'abandoned', endedAt: new Date() }).where(eq(t.projectAttempt.id, row.currentAttemptId));
    await getDb()
      .update(t.userProjectProgress)
      .set({ status: row.timesCompleted > 0 ? 'completed' : 'not_started', currentAttemptId: null })
      .where(and(eq(t.userProjectProgress.userId, userId), eq(t.userProjectProgress.projectSlug, slug)));
  }
  const refreshed = await getProgressRow(userId, slug);
  if (refreshed && refreshed.status === 'in_progress') return getProjectProgress(userId, slug);
  return startProject(userId, slug);
}

/* ─────────────────────────── lessons ─────────────────────────── */

export async function setLessonStatus(userId: string, lessonSlug: string, status: 'started' | 'completed') {
  const rows = await getDb().select({ slug: t.lesson.slug }).from(t.lesson).where(and(eq(t.lesson.slug, lessonSlug), eq(t.lesson.published, true))).limit(1);
  if (!rows[0]) throw Errors.notFound('Lesson');
  const existing = await getDb()
    .select()
    .from(t.userLessonProgress)
    .where(and(eq(t.userLessonProgress.userId, userId), eq(t.userLessonProgress.lessonSlug, lessonSlug)))
    .limit(1);
  const prev = existing[0];
  if (prev?.status === 'completed' && status === 'started') return prev;
  const now = new Date();
  const [saved] = await getDb()
    .insert(t.userLessonProgress)
    .values({ userId, lessonSlug, status, completedAt: status === 'completed' ? now : null })
    .onConflictDoUpdate({
      target: [t.userLessonProgress.userId, t.userLessonProgress.lessonSlug],
      set: { status, completedAt: status === 'completed' ? now : null },
    })
    .returning();
  if (!prev || prev.status !== status) await logActivity(userId, status === 'completed' ? 'lesson_completed' : 'lesson_started', { type: 'lesson', slug: lessonSlug });
  return saved;
}

export async function getLessonStatus(userId: string, lessonSlug: string) {
  const rows = await getDb()
    .select()
    .from(t.userLessonProgress)
    .where(and(eq(t.userLessonProgress.userId, userId), eq(t.userLessonProgress.lessonSlug, lessonSlug)))
    .limit(1);
  return rows[0]?.status ?? null;
}

/** Evidence feedback without saving (client-side preview uses the same function). */
export function previewEvidence(project: ProjectRecord, id: string, raw: string) {
  const spec = project.evidence.find((e) => e.id === id);
  if (!spec) throw Errors.invalid('Unknown evidence field.');
  return checkEvidence(spec, raw);
}
