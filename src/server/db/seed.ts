/**
 * Seeds curriculum content from src/curriculum into the database.
 *
 * - Idempotent: every row is upserted by its slug / id.
 * - Admin edits win: rows with admin_edited_at set keep their text unless `force`; their place
 *   in the structure (level, module, order) still follows the source.
 * - Removed content is unpublished, never deleted, so learner history stays intact.
 */
import { getTableColumns, inArray, isNull, notInArray, sql, type SQL } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import type { Curriculum } from '@/curriculum';
import type { Database } from './client';
import * as t from './schema';

function excluded<T extends PgTable>(table: T, keys: string[]): Record<string, SQL> {
  const cols = getTableColumns(table) as Record<string, { name: string }>;
  return Object.fromEntries(
    keys.map((k) => {
      const col = cols[k];
      if (!col) throw new Error(`Unknown column ${k}`);
      return [k, sql.raw(`excluded."${col.name}"`)];
    }),
  );
}

/** Module of the first project that introduces each skill (lessons live there). */
export function lessonModules(c: Curriculum): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of c.projects) for (const s of p.skills.introduces ?? []) if (!map.has(s)) map.set(s, p.module);
  return map;
}

export interface SeedSummary {
  categories: number;
  skills: number;
  lessons: number;
  courses: number;
  modules: number;
  projects: number;
  hints: number;
  quizzes: number;
  questions: number;
  assessments: number;
  achievements: number;
  skippedAdminEdited: number;
}

export async function seedCurriculum(db: Database, c: Curriculum, opts: { force?: boolean } = {}): Promise<SeedSummary> {
  const force = Boolean(opts.force);
  const fallbackModule = c.modules[0]!.slug;
  const lessonModule = lessonModules(c);

  return db.transaction(async (tx) => {
    await tx
      .insert(t.skillCategory)
      .values(c.categories.map((x, i) => ({ slug: x.slug, name: x.name, description: x.description, sortOrder: i })))
      .onConflictDoUpdate({ target: t.skillCategory.slug, set: excluded(t.skillCategory, ['name', 'description', 'sortOrder']) });

    await tx
      .insert(t.skill)
      .values(c.skills.map((s, i) => ({ slug: s.slug, categorySlug: s.category, name: s.name, summary: s.summary, tier: s.tier, sortOrder: i, published: true })))
      .onConflictDoUpdate({
        target: t.skill.slug,
        set: excluded(t.skill, ['categorySlug', 'name', 'summary', 'tier', 'sortOrder']),
        ...(force ? {} : { setWhere: isNull(t.skill.adminEditedAt) }),
      });

    // Levels and modules: text edited in the admin area is kept; structure always follows the source.
    const courseRows = c.courses.map((co) => ({ slug: co.slug, level: co.level, title: co.title, subtitle: co.subtitle, description: co.description }));
    await tx
      .insert(t.course)
      .values(courseRows)
      .onConflictDoUpdate({ target: t.course.slug, set: excluded(t.course, ['level', 'title', 'subtitle', 'description']), ...(force ? {} : { setWhere: isNull(t.course.adminEditedAt) }) });
    if (!force) await tx.insert(t.course).values(courseRows).onConflictDoUpdate({ target: t.course.slug, set: excluded(t.course, ['level']) });

    const moduleRows = c.modules.map((m, i) => ({ slug: m.slug, courseSlug: m.course, code: m.code, title: m.title, summary: m.summary, sortOrder: i }));
    await tx
      .insert(t.courseModule)
      .values(moduleRows)
      .onConflictDoUpdate({
        target: t.courseModule.slug,
        set: excluded(t.courseModule, ['courseSlug', 'code', 'title', 'summary', 'sortOrder']),
        ...(force ? {} : { setWhere: isNull(t.courseModule.adminEditedAt) }),
      });
    if (!force) await tx.insert(t.courseModule).values(moduleRows).onConflictDoUpdate({ target: t.courseModule.slug, set: excluded(t.courseModule, ['courseSlug', 'code', 'sortOrder']) });

    await tx
      .insert(t.lesson)
      .values(
        c.skills.map((s, i) => {
          const { minutes, ...content } = s.lesson;
          return {
            slug: s.slug,
            moduleSlug: lessonModule.get(s.slug) ?? fallbackModule,
            skillSlug: s.slug,
            title: s.name,
            summary: s.summary,
            content,
            estimatedMinutes: minutes,
            sortOrder: i,
          };
        }),
      )
      .onConflictDoUpdate({
        target: t.lesson.slug,
        set: excluded(t.lesson, ['moduleSlug', 'skillSlug', 'title', 'summary', 'content', 'estimatedMinutes', 'sortOrder']),
        ...(force ? {} : { setWhere: isNull(t.lesson.adminEditedAt) }),
      });

    const editedRows = force ? [] : await tx.select({ slug: t.project.slug }).from(t.project).where(sql`${t.project.adminEditedAt} is not null`);
    const edited = new Set(editedRows.map((r) => r.slug));

    const projectRows = c.projects.map((p) => ({
      slug: p.slug,
      number: p.number,
      code: p.code,
      moduleSlug: p.module,
      title: p.title,
      summary: p.summary,
      brief: p.brief,
      level: p.level,
      difficulty: p.difficulty,
      estimatedMinutes: p.minutes,
      projectType: p.type,
      independence: p.independence,
      partsCount: p.parts ?? 1,
      learningObjectives: p.learningObjectives,
      engineeringObjectives: p.engineeringObjectives,
      onshapeConcepts: p.onshapeConcepts,
      requirements: p.requirements,
      dimensions: p.dimensions,
      constraints: p.constraints,
      steps: p.steps,
      commonMistakes: p.commonMistakes,
      validationChecklist: p.checklist,
      evidence: p.evidence,
      extensionChallenges: p.extensions,
      solutionExplanation: p.solution,
      drawing: p.drawing ?? null,
    }));

    // Numbers are unique; shift existing numbers out of the way before re-numbering.
    await tx.update(t.project).set({
      number: sql`case when ${t.project.number} >= 100000 then ${t.project.number} else ${t.project.number} + 100000 end`,
      code: sql`case when ${t.project.code} like 'TMP-%' then ${t.project.code} else 'TMP-' || ${t.project.code} end`,
    });

    const editedProjectRows = projectRows.filter((r) => edited.has(r.slug));
    const managedProjectRows = projectRows.filter((r) => !edited.has(r.slug));
    if (editedProjectRows.length) {
      // Admin-curated content stays; only the sequence number/code follow the source order.
      await tx
        .insert(t.project)
        .values(editedProjectRows)
        .onConflictDoUpdate({ target: t.project.slug, set: excluded(t.project, ['number', 'code']) });
    }
    if (managedProjectRows.length) await tx
      .insert(t.project)
      .values(managedProjectRows)
      .onConflictDoUpdate({
        target: t.project.slug,
        set: excluded(t.project, [
          'number',
          'code',
          'moduleSlug',
          'title',
          'summary',
          'brief',
          'level',
          'difficulty',
          'estimatedMinutes',
          'projectType',
          'independence',
          'partsCount',
          'learningObjectives',
          'engineeringObjectives',
          'onshapeConcepts',
          'requirements',
          'dimensions',
          'constraints',
          'steps',
          'commonMistakes',
          'validationChecklist',
          'evidence',
          'extensionChallenges',
          'solutionExplanation',
          'drawing',
        ]),
      });
    const sourceSlugs = c.projects.map((p) => p.slug);
    if (sourceSlugs.length) {
      await tx.update(t.project).set({ published: false }).where(notInArray(t.project.slug, sourceSlugs));
    }

    const managed = c.projects.filter((p) => !edited.has(p.slug));
    const managedSlugs = managed.map((p) => p.slug);
    if (managedSlugs.length) {
      await tx.delete(t.projectSkill).where(inArray(t.projectSkill.projectSlug, managedSlugs));
      await tx.delete(t.projectPrerequisite).where(inArray(t.projectPrerequisite.projectSlug, managedSlugs));
      await tx.delete(t.projectLink).where(inArray(t.projectLink.projectSlug, managedSlugs));
      await tx.delete(t.hint).where(inArray(t.hint.projectSlug, managedSlugs));

      const skillRows = managed.flatMap((p) => [
        ...(p.skills.introduces ?? []).map((s) => ({ projectSlug: p.slug, skillSlug: s, role: 'introduces' as const })),
        ...(p.skills.practices ?? []).map((s) => ({ projectSlug: p.slug, skillSlug: s, role: 'practices' as const })),
        ...(p.skills.applies ?? []).map((s) => ({ projectSlug: p.slug, skillSlug: s, role: 'applies' as const })),
      ]);
      if (skillRows.length) await tx.insert(t.projectSkill).values(skillRows);

      const known = new Set(sourceSlugs);
      const prereqRows = managed.flatMap((p) => p.prerequisites.filter((x) => known.has(x)).map((pre) => ({ projectSlug: p.slug, prerequisiteSlug: pre })));
      if (prereqRows.length) await tx.insert(t.projectPrerequisite).values(prereqRows);

      const linkRows = managed.flatMap((p) => p.related.filter((x) => known.has(x) && x !== p.slug).map((r, i) => ({ projectSlug: p.slug, relatedSlug: r, sortOrder: i })));
      if (linkRows.length) await tx.insert(t.projectLink).values(linkRows);

      const kinds = ['conceptual', 'strategy', 'feature', 'specific'] as const;
      const hintRows = managed.flatMap((p) => p.hints.map((body, i) => ({ projectSlug: p.slug, level: i + 1, kind: kinds[i]!, body })));
      if (hintRows.length) await tx.insert(t.hint).values(hintRows);
    }

    if (c.quizzes.length) {
      const quizRows = c.quizzes.map((q, i) => ({ slug: q.slug, title: q.title, description: q.description, level: q.level, sortOrder: i }));
      await tx
        .insert(t.quiz)
        .values(quizRows)
        .onConflictDoUpdate({ target: t.quiz.slug, set: excluded(t.quiz, ['title', 'description', 'level', 'sortOrder']), ...(force ? {} : { setWhere: isNull(t.quiz.adminEditedAt) }) });
      if (!force) await tx.insert(t.quiz).values(quizRows).onConflictDoUpdate({ target: t.quiz.slug, set: excluded(t.quiz, ['level', 'sortOrder']) });
      const qRows = c.quizzes.flatMap((q) =>
        q.questions.map((x, i) => ({
          id: x.id,
          quizSlug: q.slug,
          skillSlug: x.skill,
          prompt: x.prompt,
          choices: x.choices,
          answerIndex: x.answer,
          explanation: x.explanation,
          difficulty: x.difficulty,
          sortOrder: i,
        })),
      );
      await tx
        .insert(t.quizQuestion)
        .values(qRows)
        .onConflictDoUpdate({
          target: t.quizQuestion.id,
          set: excluded(t.quizQuestion, ['quizSlug', 'skillSlug', 'prompt', 'choices', 'answerIndex', 'explanation', 'difficulty', 'sortOrder']),
          ...(force ? {} : { setWhere: isNull(t.quizQuestion.adminEditedAt) }),
        });
    }

    if (c.assessments.length) {
      await tx
        .insert(t.assessment)
        .values(c.assessments.map((a) => ({ slug: a.slug, kind: a.kind, title: a.title, description: a.description, level: a.level })))
        .onConflictDoUpdate({ target: t.assessment.slug, set: excluded(t.assessment, ['kind', 'title', 'description', 'level']) });
      const aRows = c.assessments.flatMap((a) =>
        a.questions.map((x, i) => ({
          id: x.id,
          assessmentSlug: a.slug,
          skillSlug: x.skill,
          level: x.level,
          prompt: x.prompt,
          choices: x.choices,
          answerIndex: x.answer,
          explanation: x.explanation,
          sortOrder: i,
        })),
      );
      await tx
        .insert(t.assessmentQuestion)
        .values(aRows)
        .onConflictDoUpdate({
          target: t.assessmentQuestion.id,
          set: excluded(t.assessmentQuestion, ['assessmentSlug', 'skillSlug', 'level', 'prompt', 'choices', 'answerIndex', 'explanation', 'sortOrder']),
          ...(force ? {} : { setWhere: isNull(t.assessmentQuestion.adminEditedAt) }),
        });
      if (!force) await tx.insert(t.assessmentQuestion).values(aRows).onConflictDoUpdate({ target: t.assessmentQuestion.id, set: excluded(t.assessmentQuestion, ['assessmentSlug', 'sortOrder']) });
    }

    if (c.achievements.length) {
      const achievementRows = c.achievements.map((a, i) => ({ slug: a.slug, title: a.title, description: a.description, sortOrder: i }));
      await tx
        .insert(t.achievement)
        .values(achievementRows)
        .onConflictDoUpdate({ target: t.achievement.slug, set: excluded(t.achievement, ['title', 'description', 'sortOrder']), ...(force ? {} : { setWhere: isNull(t.achievement.adminEditedAt) }) });
      if (!force) await tx.insert(t.achievement).values(achievementRows).onConflictDoUpdate({ target: t.achievement.slug, set: excluded(t.achievement, ['sortOrder']) });
    }

    const questionCount = c.quizzes.reduce((n, q) => n + q.questions.length, 0);
    return {
      categories: c.categories.length,
      skills: c.skills.length,
      lessons: c.skills.length,
      courses: c.courses.length,
      modules: c.modules.length,
      projects: c.projects.length,
      hints: managed.length * 4,
      quizzes: c.quizzes.length,
      questions: questionCount,
      assessments: c.assessments.length,
      achievements: c.achievements.length,
      skippedAdminEdited: edited.size,
    };
  });
}
