import { route } from '@/server/api/http';
import { getLessonAdmin, lessonAdminSchema, updateLessonAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }, undefined, undefined, 'admin'>({ auth: 'admin' }, async ({ params }) => getLessonAdmin(params.slug));

export const PUT = route<{ slug: string }, typeof lessonAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: lessonAdminSchema }, async ({ params, body }) =>
  updateLessonAdmin(params.slug, body),
);
