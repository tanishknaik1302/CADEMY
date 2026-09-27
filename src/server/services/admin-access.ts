import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import { profile } from '../db/schema';

/** Emails listed in ADMIN_EMAILS (comma-separated) are curriculum administrators. */
export function adminEmails(env: NodeJS.ProcessEnv = process.env): Set<string> {
  return new Set(
    (env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export async function isAdminUser(user: { id: string; email: string }): Promise<boolean> {
  if (adminEmails().has(user.email.toLowerCase())) return true;
  const rows = await getDb().select({ role: profile.role }).from(profile).where(eq(profile.userId, user.id)).limit(1);
  return rows[0]?.role === 'admin';
}
