import { route } from '@/server/api/http';
import { loadLearner } from '@/server/services/learner';
import { practicePlans, refreshRecommendation, reviewList } from '@/server/services/recommendations';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => {
  const learner = await loadLearner(user.id);
  const next = await refreshRecommendation(user.id, learner);
  return {
    next: next ? { slug: next.project.slug, code: next.project.code, title: next.project.title, reason: next.reason, factors: next.factors } : null,
    practice: practicePlans(learner),
    review: reviewList(learner),
  };
});
