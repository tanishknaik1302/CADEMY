import { route } from '@/server/api/http';
import { skillAdminSchema, updateSkillAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ slug: string }, typeof skillAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: skillAdminSchema }, async ({ params, body }) =>
  updateSkillAdmin(params.slug, body),
);
