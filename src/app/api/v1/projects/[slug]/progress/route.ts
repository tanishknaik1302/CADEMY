import { route } from '@/server/api/http';
import { getProjectProgress, progressPatchSchema, updateProjectProgress } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }>({}, async ({ user, params }) => getProjectProgress(user.id, params.slug));

export const PATCH = route<{ slug: string }, typeof progressPatchSchema._output>({ body: progressPatchSchema }, async ({ user, params, body }) =>
  updateProjectProgress(user.id, params.slug, body),
);
