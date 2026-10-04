import { route } from '@/server/api/http';
import { achievementAdminSchema, updateAchievementAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const PUT = route<{ slug: string }, typeof achievementAdminSchema._output, undefined, 'admin'>({ auth: 'admin', body: achievementAdminSchema }, async ({ params, body }) =>
  updateAchievementAdmin(params.slug, body),
);
