import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { requireUser } from '@/server/auth/session';
import { isAdminUser } from '@/server/services/admin-access';
import { AdminNav } from './AdminNav';

/** Admin pages are invisible to everyone else: a non-admin gets a plain 404. The API enforces the same rule. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser('/admin');
  if (!(await isAdminUser(user))) notFound();
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
