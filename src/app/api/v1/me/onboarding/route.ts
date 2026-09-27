import { route } from '@/server/api/http';
import { completeOnboarding, onboardingSchema } from '@/server/services/profile';

export const dynamic = 'force-dynamic';

export const POST = route({ body: onboardingSchema }, async ({ user, body }) => completeOnboarding(user, body));
