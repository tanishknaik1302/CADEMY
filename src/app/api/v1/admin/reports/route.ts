import { route } from '@/server/api/http';
import { listReports } from '@/server/services/reports';

export const dynamic = 'force-dynamic';

export const GET = route({ auth: 'admin' }, async () => listReports());
