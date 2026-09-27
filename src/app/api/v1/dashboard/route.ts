import { route } from '@/server/api/http';
import { getDashboard } from '@/server/services/dashboard';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => getDashboard(user.id));
