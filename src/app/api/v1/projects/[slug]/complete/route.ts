import { route } from '@/server/api/http';
import { completeProject, completeSchema } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

export const POST = route<{ slug: string }, typeof completeSchema._output>(
  { body: completeSchema, limit: { name: 'complete', max: 60, windowSeconds: 3600 } },
  async ({ user, params, body }) => completeProject(user.id, params.slug, body),
);
