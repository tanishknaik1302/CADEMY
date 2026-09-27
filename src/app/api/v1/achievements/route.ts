import { route } from '@/server/api/http';
import { listAchievements } from '@/server/services/achievements';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => listAchievements(user.id));
