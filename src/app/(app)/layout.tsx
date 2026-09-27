import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { requireUser } from '@/server/auth/session';
import { isAdminUser } from '@/server/services/admin-access';
import { ensureProfile } from '@/server/services/profile';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [profile, admin] = await Promise.all([ensureProfile(user), isAdminUser(user)]);
  return (
    <AppShell userName={profile.displayName} isAdmin={admin}>
      {children}
    </AppShell>
  );
}
