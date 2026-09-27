import { route } from '@/server/api/http';
import { getAssessment, latestAssessmentAttempt } from '@/server/services/assessments';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }>({}, async ({ user, params }) => {
  const [assessment, latest] = await Promise.all([getAssessment(params.slug), latestAssessmentAttempt(user.id, params.slug)]);
  return { ...assessment, latest: latest ? { score: latest.score, total: latest.total, result: latest.result, completedAt: latest.completedAt.toISOString() } : null };
});
