import { route } from '@/server/api/http';
import { quizAdminSchema, updateQuizAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ slug: string }, typeof quizAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: quizAdminSchema }, async ({ params, body }) => updateQuizAdmin(params.slug, body));
