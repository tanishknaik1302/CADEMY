import { route } from '@/server/api/http';
import { listLessons } from '@/server/services/content';

export const dynamic = 'force-dynamic';

export const GET = route({ auth: 'optional' }, async () => listLessons());
