import { route } from '@/server/api/http';
import { questionAdminSchema, updateQuestionAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ id: string }, typeof questionAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: questionAdminSchema }, async ({ params, body }) =>
  updateQuestionAdmin(params.id, body),
);
