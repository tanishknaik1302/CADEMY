import { route } from '@/server/api/http';
import { authFeatures } from '@/server/auth/auth';
import { isAdminUser } from '@/server/services/admin-access';
import { ensureProfile, profileUpdateSchema, updateProfile } from '@/server/services/profile';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => {
  const profile = await ensureProfile(user);
  return { user: { id: user.id, email: user.email, name: user.name }, profile, isAdmin: await isAdminUser(user), features: { passwordReset: authFeatures.passwordReset() } };
});

export const PATCH = route({ body: profileUpdateSchema }, async ({ user, body }) => {
  return updateProfile(user, body);
});
