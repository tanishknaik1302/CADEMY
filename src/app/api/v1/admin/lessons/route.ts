import { route } from '@/server/api/http';
import { listLessonsAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const GET = route({ auth: 'admin' }, async () => listLessonsAdmin());
