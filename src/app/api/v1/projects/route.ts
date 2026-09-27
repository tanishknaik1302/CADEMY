import { route } from '@/server/api/http';
import { search, searchQuerySchema } from '@/server/services/catalog';

export const dynamic = 'force-dynamic';

/** Project catalog with filters (level, difficulty, time, type, skill, independence, text). */
export const GET = route({ auth: 'optional', query: searchQuerySchema }, async ({ query }) => {
  const result = await search(query);
  return { projects: result.projects, total: result.projectTotal };
});
