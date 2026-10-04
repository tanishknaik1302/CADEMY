import { route } from '@/server/api/http';
import { courseAdminSchema, updateCourseAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ slug: string }, typeof courseAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: courseAdminSchema }, async ({ params, body }) => updateCourseAdmin(params.slug, body));
