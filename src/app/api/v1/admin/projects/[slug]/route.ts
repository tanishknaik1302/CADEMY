import { route } from '@/server/api/http';
import { getProjectAdmin, projectAdminSchema, updateProjectAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }, undefined, undefined, 'admin'>({ auth: 'admin' }, async ({ params }) => getProjectAdmin(params.slug));

export const PUT = route<{ slug: string }, typeof projectAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: projectAdminSchema }, async ({ params, body }) =>
  updateProjectAdmin(params.slug, body),
);
