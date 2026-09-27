/** Curriculum tree, skill tree and search, with the learner's status merged in. */
import { and, asc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { getContentIndex } from './content';
import { loadLearner } from './learner';

export async function getCurriculumTree(userId: string | null) {
  const idx = await getContentIndex();
  const learner = userId ? await loadLearner(userId) : null;
  const lessons = await getDb()
    .select({ slug: t.lesson.slug, title: t.lesson.title, moduleSlug: t.lesson.moduleSlug, minutes: t.lesson.estimatedMinutes })
    .from(t.lesson)
    .where(eq(t.lesson.published, true))
    .orderBy(asc(t.lesson.sortOrder));
  const lessonDone = new Set<string>();
  if (userId) {
    const rows = await getDb().select().from(t.userLessonProgress).where(eq(t.userLessonProgress.userId, userId));
    for (const r of rows) if (r.status === 'completed') lessonDone.add(r.lessonSlug);
  }
  const statusOf = (slug: string) => {
    if (!learner) return 'not_started' as const;
    if (learner.state.completed.has(slug)) return 'completed' as const;
    if (learner.state.inProgress.some((x) => x.slug === slug)) return 'in_progress' as const;
    return 'not_started' as const;
  };
  return idx.courses.map((c) => ({
    ...c,
    modules: idx.modules
      .filter((m) => m.courseSlug === c.slug)
      .map((m) => ({
        slug: m.slug,
        code: m.code,
        title: m.title,
        summary: m.summary,
        lessons: lessons.filter((l) => l.moduleSlug === m.slug).map((l) => ({ ...l, completed: lessonDone.has(l.slug) })),
        projects: idx.projects
          .filter((p) => p.moduleSlug === m.slug)
          .map((p) => ({
            slug: p.slug,
            code: p.code,
            number: p.number,
            title: p.title,
            difficulty: p.difficulty,
            minutes: p.minutes,
            type: p.type,
            independence: p.independence,
            status: statusOf(p.slug),
            introduces: p.skills.filter((s) => s.role === 'introduces').map((s) => idx.skills.get(s.slug)?.name ?? s.slug),
          })),
      })),
  }));
}

export async function getSkillTree(userId: string) {
  const learner = await loadLearner(userId);
  return learner.index.categories.map((c) => ({
    ...c,
    skills: learner.skills.filter((s) => s.category === c.slug),
  }));
}

export async function getSkillDetail(userId: string, slug: string) {
  const learner = await loadLearner(userId);
  const view = learner.skills.find((s) => s.slug === slug);
  if (!view) return null;
  const idx = learner.index;
  const [skillRow] = await getDb().select().from(t.skill).where(and(eq(t.skill.slug, slug), eq(t.skill.published, true))).limit(1);
  if (!skillRow) return null;
  const projects = idx.projects
    .filter((p) => p.skills.some((s) => s.slug === slug))
    .map((p) => ({ slug: p.slug, code: p.code, title: p.title, difficulty: p.difficulty, independence: p.independence, role: p.skills.find((s) => s.slug === slug)!.role, completed: learner.state.completed.has(p.slug) }));
  return { skill: { slug: skillRow.slug, name: skillRow.name, summary: skillRow.summary, tier: skillRow.tier, category: view.categoryName }, view, projects, introducedBy: idx.introducedBy.get(slug) ?? null };
}

export const searchQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  level: z.coerce.number().int().min(1).max(5).optional(),
  minDifficulty: z.coerce.number().int().min(1).max(10).optional(),
  maxDifficulty: z.coerce.number().int().min(1).max(10).optional(),
  maxMinutes: z.coerce.number().int().min(5).max(1000).optional(),
  type: z.enum(['part', 'assembly', 'sheet_metal', 'surface', 'drawing', 'debugging', 'design_intent', 'capstone']).optional(),
  skill: z.string().max(80).optional(),
  independence: z.enum(['tutorial', 'guided', 'partial', 'independent', 'challenge', 'capstone']).optional(),
});

export async function search(query: z.infer<typeof searchQuerySchema>) {
  const idx = await getContentIndex();
  const db = getDb();
  const q = query.q.trim();
  const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const textMatches = q
    ? await db
        .select({ slug: t.project.slug })
        .from(t.project)
        .where(
          and(
            eq(t.project.published, true),
            or(ilike(t.project.title, like), ilike(t.project.summary, like), ilike(t.project.brief, like), ilike(t.project.code, like), sql`${t.project.onshapeConcepts}::text ilike ${like}`),
          ),
        )
    : null;
  const matched = textMatches ? new Set(textMatches.map((r) => r.slug)) : null;
  const skillMatch = q ? new Set([...idx.skills.values()].filter((s) => s.name.toLowerCase().includes(q.toLowerCase())).map((s) => s.slug)) : null;

  const projects = idx.projects.filter((p) => {
    if (matched && !matched.has(p.slug) && !(skillMatch && p.skills.some((s) => skillMatch.has(s.slug)))) return false;
    if (query.level && p.level !== query.level) return false;
    if (query.minDifficulty && p.difficulty < query.minDifficulty) return false;
    if (query.maxDifficulty && p.difficulty > query.maxDifficulty) return false;
    if (query.maxMinutes && p.minutes > query.maxMinutes) return false;
    if (query.type && p.type !== query.type) return false;
    if (query.independence && p.independence !== query.independence) return false;
    if (query.skill && !p.skills.some((s) => s.slug === query.skill)) return false;
    return true;
  });

  const lessons = q
    ? await db
        .select({ slug: t.lesson.slug, title: t.lesson.title, summary: t.lesson.summary })
        .from(t.lesson)
        .where(and(eq(t.lesson.published, true), or(ilike(t.lesson.title, like), ilike(t.lesson.summary, like), sql`${t.lesson.content}::text ilike ${like}`)))
        .limit(20)
    : [];
  const skills = q ? [...idx.skills.values()].filter((s) => s.name.toLowerCase().includes(q.toLowerCase()) || s.summary.toLowerCase().includes(q.toLowerCase())).slice(0, 20) : [];
  const categories = q ? idx.categories.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : [];

  return {
    projects: projects.slice(0, 60).map((p) => ({ slug: p.slug, code: p.code, title: p.title, level: p.level, difficulty: p.difficulty, minutes: p.minutes, type: p.type, independence: p.independence })),
    projectTotal: projects.length,
    lessons,
    skills: skills.map((s) => ({ slug: s.slug, name: s.name, category: s.categoryName, summary: s.summary })),
    categories,
  };
}
