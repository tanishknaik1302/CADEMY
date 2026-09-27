import { route } from '@/server/api/http';
import { dailyPractice } from '@/server/services/recommendations';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => dailyPractice(user.id));
