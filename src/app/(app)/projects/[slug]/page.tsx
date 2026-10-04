import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BookmarkButton } from '@/components/learning/BookmarkButton';
import { MODEL_VIEW_MAX_DIFFICULTY, modelFor } from '@/curriculum/models';
import type { DrawingItem } from '@/curriculum/types';
import { proseToText } from '@/lib/prose-text';
import { requireUser } from '@/server/auth/session';
import { isBookmarked } from '@/server/services/bookmarks';
import { getContentIndex, getProjectDetail } from '@/server/services/content';
import { loadLearner } from '@/server/services/learner';
import { getNote } from '@/server/services/notes';
import { ensureProfile } from '@/server/services/profile';
import { getProjectProgress } from '@/server/services/progress';
import { ProjectWorkspace } from './ProjectWorkspace';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getProjectDetail(slug);
  if (!detail) return { title: 'Project not found' };
  return { title: `${detail.record.code} ${detail.record.title}`, description: proseToText(detail.record.summary, { dims: detail.record.dimensions }) };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/projects/${slug}`);
  const detail = await getProjectDetail(slug);
  if (!detail) notFound();
  const [profile, progress, note, bookmarked, index, learner] = await Promise.all([
    ensureProfile(user),
    getProjectProgress(user.id, slug),
    getNote(user.id, 'project', slug),
    isBookmarked(user.id, 'project', slug),
    getContentIndex(),
    loadLearner(user.id),
  ]);
  const p = detail.record;
  const skillNames = Object.fromEntries([...index.skills.values()].map((sk) => [sk.slug, sk.name]));
  const ordered = index.projects;
  const pos = ordered.findIndex((x) => x.slug === slug);
  const prev = pos > 0 ? ordered[pos - 1] : undefined;
  const next = pos >= 0 && pos < ordered.length - 1 ? ordered[pos + 1] : undefined;

  // the 3D model sits beside the drawing on the easier projects; later, the drawing stands alone
  const model = p.difficulty <= MODEL_VIEW_MAX_DIFFICULTY ? modelFor(slug, p.dimensions) : null;
  const drawing = p.drawing ? { views: p.drawing.views.map((v) => ({ name: v.name, items: v.items as DrawingItem[] })), notes: p.drawing.notes } : null;

  return (
    <ProjectWorkspace
      project={{
        slug,
        code: p.code,
        title: p.title,
        level: detail.course.level,
        moduleCode: detail.module.code,
        moduleTitle: detail.module.title,
        moduleSlug: detail.module.slug,
        type: p.projectType,
        difficulty: p.difficulty,
        minutes: p.estimatedMinutes,
        parts: p.partsCount,
        revision: p.revision,
        summary: p.summary,
        brief: p.brief,
        independence: p.independence,
        learningObjectives: p.learningObjectives,
        engineeringObjectives: p.engineeringObjectives,
        onshapeConcepts: p.onshapeConcepts,
        requirements: p.requirements,
        constraints: p.constraints,
        dimensions: p.dimensions,
        steps: p.steps,
        commonMistakes: p.commonMistakes,
        checklist: p.validationChecklist,
        evidence: p.evidence,
        extensions: p.extensionChallenges,
        skills: detail.skills,
        prerequisites: detail.prerequisites.map((x) => ({ ...x, completed: learner.state.completed.has(x.slug) })),
        related: detail.related,
      }}
      drawing={drawing}
      model={model}
      initialProgress={progress}
      note={note?.body ?? ''}
      units={profile.units}
      skillNames={skillNames}
      prev={prev ? { slug: prev.slug, code: prev.code, title: prev.title } : null}
      next={next ? { slug: next.slug, code: next.code, title: next.title } : null}
      bookmark={<BookmarkButton key="bookmark" targetType="project" targetSlug={slug} initial={bookmarked} size="sm" />}
    />
  );
}
