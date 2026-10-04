import { route } from '@/server/api/http';
import { moduleAdminSchema, updateModuleAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ slug: string }, typeof moduleAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: moduleAdminSchema }, async ({ params, body }) => updateModuleAdmin(params.slug, body));
