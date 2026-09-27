import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState } from '@/components/ui';
import { ApiError } from '@/server/api/http';
import { requireUser } from '@/server/auth/session';
import { getAssessment, latestAssessmentAttempt } from '@/server/services/assessments';
import { getContentIndex } from '@/server/services/content';
import { PlacementRunner } from './PlacementRunner';

export const metadata: Metadata = { title: 'Placement test' };

const PLACEMENT_SLUG = 'placement';

export default async function PlacementPage() {
  const user = await requireUser('/placement');
  let assessment: Awaited<ReturnType<typeof getAssessment>> | null = null;
  try {
    assessment = await getAssessment(PLACEMENT_SLUG);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  const [previous, index] = await Promise.all([latestAssessmentAttempt(user.id, PLACEMENT_SLUG), getContentIndex()]);

  const names = {
    skills: Object.fromEntries([...index.skills.values()].map((sk) => [sk.slug, sk.name])),
    projects: Object.fromEntries(index.projects.map((p) => [p.slug, `${p.code} ${p.title}`])),
    modules: Object.fromEntries(index.modules.map((m) => [m.slug, `${m.code} ${m.title}`])),
    moduleHref: Object.fromEntries(index.modules.map((m) => [m.slug, `/learn/${m.courseSlug}/${m.slug}`])),
    levels: Object.fromEntries(index.courses.map((c) => [String(c.level), c.title])),
  };

  return (
    <>
      <PageHeader
        eyebrow={<span>Placement</span>}
        title="Placement test"
        lede="Questions from all five levels, easiest first. A level counts as known at 75 % correct, and placement stops at the first level below that. It never places you beyond level 4: the level 5 capstones assume the whole curriculum."
      />
      <PageBody narrow>
        {assessment ? (
          <PlacementRunner
            questions={assessment.questions.map((q) => ({ id: q.id, prompt: q.prompt, choices: q.choices }))}
            previous={previous ? { ...previous.result, score: previous.score, total: previous.total, completedAt: previous.completedAt.toISOString() } : null}
            names={names}
          />
        ) : (
          <EmptyState title="The placement test is not published">Seed the curriculum (npm run db:seed) to load it.</EmptyState>
        )}
      </PageBody>
    </>
  );
}
