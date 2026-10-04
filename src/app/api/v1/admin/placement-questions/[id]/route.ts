import { route } from '@/server/api/http';
import { placementQuestionAdminSchema, updatePlacementQuestionAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ id: string }, typeof placementQuestionAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: placementQuestionAdminSchema }, async ({ params, body }) =>
  updatePlacementQuestionAdmin(params.id, body),
);
