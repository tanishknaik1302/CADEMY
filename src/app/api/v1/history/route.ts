import { route } from '@/server/api/http';
import { getHistory } from '@/server/services/history';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => getHistory(user.id));
