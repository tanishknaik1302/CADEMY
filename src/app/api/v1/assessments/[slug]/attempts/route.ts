import { route } from '@/server/api/http';
import { answersSchema, submitAssessment } from '@/server/services/assessments';

export const dynamic = 'force-dynamic';

export const POST = route<{ slug: string }, typeof answersSchema._output>(
  { body: answersSchema, limit: { name: 'assessment', max: 20, windowSeconds: 3600 } },
  async ({ user, params, body }) => submitAssessment(user.id, params.slug, body.answers),
);
