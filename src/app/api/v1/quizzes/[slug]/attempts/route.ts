import { route } from '@/server/api/http';
import { answersSchema, submitQuiz } from '@/server/services/assessments';

export const dynamic = 'force-dynamic';

export const POST = route<{ slug: string }, typeof answersSchema._output>(
  { body: answersSchema, limit: { name: 'quiz', max: 60, windowSeconds: 3600 } },
  async ({ user, params, body }) => submitQuiz(user.id, params.slug, body.answers),
);
