import { route } from '@/server/api/http';
import { listProjectsAdmin } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

export const GET = route({ auth: 'admin' }, async () => listProjectsAdmin());
