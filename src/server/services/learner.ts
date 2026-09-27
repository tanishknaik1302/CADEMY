/**
 * Assembles the learner model used by the engines: completions, in-progress
 * work, per-skill stats and states, placement and time preferences.
 */
import { desc, eq } from 'drizzle-orm';
import { emptyStats, isDueForReview, isWeak, skillState, type SkillState, type SkillStats } from '../engine/mastery';
import { prerequisitesMet, type LearnerSkill, type LearnerState } from '../engine/recommend';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { getContentIndex, type ContentIndex } from './content';

export interface SkillView {
  slug: string;
  name: string;
  category: string;
  categoryName: string;
  tier: number;
  state: SkillState;
  available: boolean;
  evidence: number;
  practiceCount: number;
  independentCount: number;
  bestDifficulty: number;
  struggle: number;
  weak: boolean;
  due: boolean;
  lastPracticedAt: Date | null;
  nextReviewAt: Date | null;
  updatedAt: Date | null;
}

export interface Learner {
  index: ContentIndex;
  profile: typeof t.profile.$inferSelect | null;
  state: LearnerState;
  skills: SkillView[];
  progress: (typeof t.userProjectProgress.$inferSelect)[];
  completions: (typeof t.projectCompletion.$inferSelect)[];
}

export function statsFromRow(row: typeof t.userSkill.$inferSelect | undefined): SkillStats {
  if (!row) return emptyStats();
  return {
    evidence: row.evidence,
    practiceCount: row.practiceCount,
    independentCount: row.independentCount,
    bestDifficulty: row.bestDifficulty,
    struggle: row.struggle,
    lastPerformance: row.lastPerformance,
    intervalDays: row.intervalDays,
    lastPracticedAt: row.lastPracticedAt,
    nextReviewAt: row.nextReviewAt,
  };
}

export async function loadLearner(userId: string, now = new Date()): Promise<Learner> {
  const index = await getContentIndex();
  const db = getDb();
  const [profiles, progress, skillRows, lessonRows, completions] = await Promise.all([
    db.select().from(t.profile).where(eq(t.profile.userId, userId)).limit(1),
    db.select().from(t.userProjectProgress).where(eq(t.userProjectProgress.userId, userId)),
    db.select().from(t.userSkill).where(eq(t.userSkill.userId, userId)),
    db.select().from(t.userLessonProgress).where(eq(t.userLessonProgress.userId, userId)),
    db.select().from(t.projectCompletion).where(eq(t.projectCompletion.userId, userId)).orderBy(desc(t.projectCompletion.completedAt)),
  ]);
  const profile = profiles[0] ?? null;

  const completed = new Set(progress.filter((p) => p.status === 'completed' || p.timesCompleted > 0).map((p) => p.projectSlug));
  const inProgress = progress
    .filter((p) => p.status === 'in_progress')
    .sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime())
    .map((p) => ({ slug: p.projectSlug, lastActivityAt: p.lastActivityAt }));

  const touchedProjects = new Set(progress.filter((p) => p.status !== 'not_started' || p.timesCompleted > 0).map((p) => p.projectSlug));
  const exposedSkills = new Set<string>(lessonRows.map((l) => l.lessonSlug));
  for (const slug of touchedProjects) for (const s of index.projectsBySlug.get(slug)?.skills ?? []) exposedSkills.add(s.slug);

  const rowBySkill = new Map(skillRows.map((r) => [r.skillSlug, r]));
  const baseState: LearnerState = {
    completed,
    inProgress,
    skills: new Map(),
    placementLevel: profile?.placementLevel ?? null,
    sessionMinutes: profile?.sessionMinutes ?? 45,
    recentDifficulties: completions.map((c) => index.projectsBySlug.get(c.projectSlug)?.difficulty ?? 1),
  };

  const skills: SkillView[] = [];
  for (const [slug, meta] of index.skills) {
    const row = rowBySkill.get(slug);
    const stats = statsFromRow(row);
    const intro = index.introducedBy.get(slug);
    const introProject = intro ? index.projectsBySlug.get(intro) : undefined;
    const available = Boolean(introProject && (completed.has(introProject.slug) || prerequisitesMet(introProject, baseState, index.projectsBySlug)));
    const state = skillState(stats, { exposed: exposedSkills.has(slug) });
    const learnerSkill: LearnerSkill = { ...stats, state };
    baseState.skills.set(slug, learnerSkill);
    skills.push({
      slug,
      name: meta.name,
      category: meta.category,
      categoryName: meta.categoryName,
      tier: meta.tier,
      state,
      available,
      evidence: stats.evidence,
      practiceCount: stats.practiceCount,
      independentCount: stats.independentCount,
      bestDifficulty: stats.bestDifficulty,
      struggle: stats.struggle,
      weak: isWeak(stats),
      due: isDueForReview(stats, now),
      lastPracticedAt: stats.lastPracticedAt,
      nextReviewAt: stats.nextReviewAt,
      updatedAt: row?.updatedAt ?? null,
    });
  }

  return { index, profile, state: baseState, skills, progress, completions };
}
