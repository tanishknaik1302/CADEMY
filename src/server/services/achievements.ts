import { asc, eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { evaluateAchievements, type CompletionFact } from '../engine/achievements';
import { logActivity } from './activity';
import { getContentIndex } from './content';

async function completionFacts(userId: string): Promise<CompletionFact[]> {
  const index = await getContentIndex();
  const rows = await getDb().select().from(t.projectCompletion).where(eq(t.projectCompletion.userId, userId));
  const records = await getDb().select({ slug: t.project.slug, parts: t.project.partsCount }).from(t.project);
  const parts = new Map(records.map((r) => [r.slug, r.parts]));
  return rows
    .map((r) => {
      const p = index.projectsBySlug.get(r.projectSlug);
      if (!p) return null;
      return {
        slug: p.slug,
        type: p.type,
        independence: p.independence,
        level: p.level,
        difficulty: p.difficulty,
        parts: parts.get(p.slug) ?? 1,
        skills: p.skills.map((s) => s.slug),
        solutionViewed: r.solutionViewed,
        performance: r.performance,
      };
    })
    .filter((x): x is CompletionFact => x !== null);
}

/** Awards any newly earned achievements and returns them. */
export async function awardAchievements(userId: string) {
  const index = await getContentIndex();
  const db = getDb();
  const [all, have] = await Promise.all([db.select().from(t.achievement), db.select().from(t.userAchievement).where(eq(t.userAchievement.userId, userId))]);
  const owned = new Set(have.map((h) => h.achievementSlug));
  const projectsByLevel = new Map<number, string[]>();
  for (const p of index.projects) projectsByLevel.set(p.level, [...(projectsByLevel.get(p.level) ?? []), p.slug]);
  const earned = evaluateAchievements({ completions: await completionFacts(userId), projectsByLevel, finalProjectSlug: index.finalProjectSlug ?? '' }, all.map((a) => a.slug)).filter((s) => !owned.has(s));
  if (!earned.length) return [];
  await db.insert(t.userAchievement).values(earned.map((achievementSlug) => ({ userId, achievementSlug }))).onConflictDoNothing();
  for (const slug of earned) await logActivity(userId, 'achievement_earned', { type: 'achievement', slug });
  return all.filter((a) => earned.includes(a.slug)).map((a) => ({ slug: a.slug, title: a.title, description: a.description }));
}

export async function listAchievements(userId: string) {
  const db = getDb();
  const [all, have] = await Promise.all([db.select().from(t.achievement).orderBy(asc(t.achievement.sortOrder)), db.select().from(t.userAchievement).where(eq(t.userAchievement.userId, userId))]);
  const earnedAt = new Map(have.map((h) => [h.achievementSlug, h.earnedAt]));
  return all.map((a) => ({ slug: a.slug, title: a.title, description: a.description, earnedAt: earnedAt.get(a.slug)?.toISOString() ?? null }));
}
