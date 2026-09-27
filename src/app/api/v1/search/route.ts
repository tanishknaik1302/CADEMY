import { route } from '@/server/api/http';
import { search, searchQuerySchema } from '@/server/services/catalog';

export const dynamic = 'force-dynamic';

export const GET = route({ auth: 'optional', query: searchQuerySchema }, async ({ query }) => search(query));
