/**
 * Curriculum reads. Published content only (admins see drafts through the admin
 * service). A small in-process cache keeps the engine metadata hot; admin edits
 * call invalidateContentCache().
 */
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { ProjectMeta, SkillMeta } from '../engine/recommend';
import type { SkillRole } from '../engine/mastery';
import { getDb } from '../db/client';
import * as t from '../db/schema';

export interface ContentIndex {
  projects: ProjectMeta[];
  projectsBySlug: Map<string, ProjectMeta>;
  skills: Map<string, SkillMeta & { category: string; categoryName: string; summary: string; sortOrder: number }>;
  categories: { slug: string; name: string; description: string }[];
  modules: { slug: string; code: string; title: string; summary: string; courseSlug: string; level: number; order: number }[];
  courses: { slug: string; level: number; title: string; subtitle: string; description: string }[];
  /** Skill → project that introduces it first. */
  introducedBy: Map<string, string>;
  /** Skill → level at which it is introduced. */
  skillLevels: Map<string, number>;
  finalProjectSlug: string | null;
  loadedAt: number;
}

const TTL_MS = 60_000;
const globalCache = globalThis as unknown as { __academyContent?: ContentIndex };

export function invalidateContentCache() {
  globalCache.__academyContent = undefined;
}

export async function getContentIndex(): Promise<ContentIndex> {
  const cached = globalCache.__academyContent;
  if (cached && Date.now() - cached.loadedAt < TTL_MS) return cached;
  const db = getDb();
  const [projectRows, skillRows, categoryRows, moduleRows, courseRows, psRows, preRows] = await Promise.all([
    db
      .select({
        slug: t.project.slug,
        number: t.project.number,
        code: t.project.code,
        title: t.project.title,
        level: t.project.level,
        difficulty: t.project.difficulty,
        minutes: t.project.estimatedMinutes,
        moduleSlug: t.project.moduleSlug,
        type: t.project.projectType,
        independence: t.project.independence,
      })
      .from(t.project)
      .where(eq(t.project.published, true))
      .orderBy(asc(t.project.number)),
    db.select().from(t.skill).where(eq(t.skill.published, true)).orderBy(asc(t.skill.sortOrder)),
    db.select().from(t.skillCategory).orderBy(asc(t.skillCategory.sortOrder)),
    db
      .select({ slug: t.courseModule.slug, code: t.courseModule.code, title: t.courseModule.title, summary: t.courseModule.summary, courseSlug: t.courseModule.courseSlug, order: t.courseModule.sortOrder, level: t.course.level })
      .from(t.courseModule)
      .innerJoin(t.course, eq(t.course.slug, t.courseModule.courseSlug))
      .where(and(eq(t.courseModule.published, true), eq(t.course.published, true)))
      .orderBy(asc(t.courseModule.sortOrder)),
    db.select().from(t.course).where(eq(t.course.published, true)).orderBy(asc(t.course.level)),
    db.select().from(t.projectSkill),
    db.select().from(t.projectPrerequisite),
  ]);

  const categoryName = new Map(categoryRows.map((c) => [c.slug, c.name]));
  const skills = new Map(
    skillRows.map((s) => [s.slug, { slug: s.slug, name: s.name, tier: s.tier, category: s.categorySlug, categoryName: categoryName.get(s.categorySlug) ?? s.categorySlug, summary: s.summary, sortOrder: s.sortOrder }]),
  );
  const published = new Set(projectRows.map((p) => p.slug));
  const projects: ProjectMeta[] = projectRows.map((p) => ({
    ...p,
    prerequisites: preRows.filter((r) => r.projectSlug === p.slug && published.has(r.prerequisiteSlug)).map((r) => r.prerequisiteSlug),
    skills: psRows.filter((r) => r.projectSlug === p.slug && skills.has(r.skillSlug)).map((r) => ({ slug: r.skillSlug, role: r.role as SkillRole })),
  }));
  const introducedBy = new Map<string, string>();
  const skillLevels = new Map<string, number>();
  for (const p of projects) {
    for (const s of p.skills) {
      if (s.role === 'introduces' && !introducedBy.has(s.slug)) {
        introducedBy.set(s.slug, p.slug);
        skillLevels.set(s.slug, p.level);
      }
    }
  }
  const final = [...projects].reverse().find((p) => p.moduleSlug === 'final-project');
  const index: ContentIndex = {
    projects,
    projectsBySlug: new Map(projects.map((p) => [p.slug, p])),
    skills,
    categories: categoryRows.map((c) => ({ slug: c.slug, name: c.name, description: c.description })),
    modules: moduleRows,
    courses: courseRows.map((c) => ({ slug: c.slug, level: c.level, title: c.title, subtitle: c.subtitle, description: c.description })),
    introducedBy,
    skillLevels,
    finalProjectSlug: final?.slug ?? null,
    loadedAt: Date.now(),
  };
  globalCache.__academyContent = index;
  return index;
}

export type ProjectRecord = typeof t.project.$inferSelect;

export async function getProjectRecord(slug: string, opts: { includeUnpublished?: boolean } = {}): Promise<ProjectRecord | null> {
  const rows = await getDb()
    .select()
    .from(t.project)
    .where(opts.includeUnpublished ? eq(t.project.slug, slug) : and(eq(t.project.slug, slug), eq(t.project.published, true)))
    .limit(1);
  return rows[0] ?? null;
}

export interface ProjectDetail {
  record: Omit<ProjectRecord, 'solutionExplanation'>;
  module: { slug: string; code: string; title: string };
  course: { slug: string; level: number; title: string };
  skills: { slug: string; name: string; role: SkillRole; category: string }[];
  prerequisites: { slug: string; code: string; title: string }[];
  related: { slug: string; code: string; title: string; difficulty: number }[];
}

export async function getProjectDetail(slug: string): Promise<ProjectDetail | null> {
  const record = await getProjectRecord(slug);
  if (!record) return null;
  const idx = await getContentIndex();
  const db = getDb();
  const [mod] = await db
    .select({ slug: t.courseModule.slug, code: t.courseModule.code, title: t.courseModule.title, courseSlug: t.course.slug, level: t.course.level, courseTitle: t.course.title })
    .from(t.courseModule)
    .innerJoin(t.course, eq(t.course.slug, t.courseModule.courseSlug))
    .where(eq(t.courseModule.slug, record.moduleSlug))
    .limit(1);
  const links = await db.select().from(t.projectLink).where(eq(t.projectLink.projectSlug, slug)).orderBy(asc(t.projectLink.sortOrder));
  const meta = idx.projectsBySlug.get(slug);
  const { solutionExplanation: _hidden, ...rest } = record;
  return {
    record: rest,
    module: { slug: mod?.slug ?? record.moduleSlug, code: mod?.code ?? '', title: mod?.title ?? '' },
    course: { slug: mod?.courseSlug ?? '', level: mod?.level ?? record.level, title: mod?.courseTitle ?? '' },
    skills: (meta?.skills ?? []).map((s) => ({ slug: s.slug, name: idx.skills.get(s.slug)?.name ?? s.slug, role: s.role, category: idx.skills.get(s.slug)?.category ?? '' })),
    prerequisites: (meta?.prerequisites ?? []).map((p) => idx.projectsBySlug.get(p)).filter(Boolean).map((p) => ({ slug: p!.slug, code: p!.code, title: p!.title })),
    related: links
      .map((l) => idx.projectsBySlug.get(l.relatedSlug))
      .filter(Boolean)
      .map((p) => ({ slug: p!.slug, code: p!.code, title: p!.title, difficulty: p!.difficulty })),
  };
}

export async function getHints(slug: string, upToLevel: number) {
  if (upToLevel <= 0) return [];
  const rows = await getDb().select().from(t.hint).where(eq(t.hint.projectSlug, slug)).orderBy(asc(t.hint.level));
  return rows.filter((h) => h.level <= upToLevel).map((h) => ({ level: h.level, kind: h.kind, body: h.body }));
}

export async function getLesson(slug: string) {
  const rows = await getDb()
    .select({ lesson: t.lesson, moduleCode: t.courseModule.code, moduleTitle: t.courseModule.title, skillName: t.skill.name, categorySlug: t.skill.categorySlug })
    .from(t.lesson)
    .innerJoin(t.courseModule, eq(t.courseModule.slug, t.lesson.moduleSlug))
    .innerJoin(t.skill, eq(t.skill.slug, t.lesson.skillSlug))
    .where(and(eq(t.lesson.slug, slug), eq(t.lesson.published, true)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listLessons() {
  return getDb()
    .select({ slug: t.lesson.slug, title: t.lesson.title, summary: t.lesson.summary, moduleSlug: t.lesson.moduleSlug, skillSlug: t.lesson.skillSlug, estimatedMinutes: t.lesson.estimatedMinutes })
    .from(t.lesson)
    .where(eq(t.lesson.published, true))
    .orderBy(asc(t.lesson.sortOrder));
}

/** Projects exercising a skill, grouped by role, in curriculum order. */
export async function projectsForSkill(skillSlug: string) {
  const idx = await getContentIndex();
  return idx.projects
    .filter((p) => p.skills.some((s) => s.slug === skillSlug))
    .map((p) => ({ slug: p.slug, code: p.code, title: p.title, difficulty: p.difficulty, level: p.level, independence: p.independence, role: p.skills.find((s) => s.slug === skillSlug)!.role }));
}

export async function projectsBySlugs(slugs: string[]) {
  if (!slugs.length) return [];
  return getDb().select({ slug: t.project.slug, code: t.project.code, title: t.project.title, difficulty: t.project.difficulty }).from(t.project).where(inArray(t.project.slug, slugs));
}
