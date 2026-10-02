import { route } from '@/server/api/http';
import { skipOnboarding } from '@/server/services/profile';

export const dynamic = 'force-dynamic';

export const POST = route({}, async ({ user }) => skipOnboarding(user));
