/**
 * Accounts overview for the site administrator: who has an account and when they
 * last signed in. Routes and pages that call this must be admin-only.
 *
 * Sign-ins are recorded as 'signed_in' activity by the session hook in
 * src/server/auth/auth.ts. Sessions alone are not a history: signing out deletes
 * them. For accounts from before sign-ins were recorded, the newest surviving
 * session stands in as the last sign-in.
 */
import { count, eq, max } from 'drizzle-orm';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { adminEmails } from './admin-access';

export interface AccountRow {
  id: string;
  email: string;
  name: string;
  joinedAt: string;
  lastSignInAt: string | null;
  signIns: number;
  setupDone: boolean;
  projectsCompleted: number;
  admin: boolean;
}

export async function listAccounts(): Promise<AccountRow[]> {
  const db = getDb();
  const [users, profiles, signIns, sessions, completions] = await Promise.all([
    db.select({ id: t.user.id, email: t.user.email, name: t.user.name, createdAt: t.user.createdAt }).from(t.user),
    db.select({ userId: t.profile.userId, onboardedAt: t.profile.onboardedAt, role: t.profile.role }).from(t.profile),
    db
      .select({ userId: t.activity.userId, n: count(), last: max(t.activity.createdAt) })
      .from(t.activity)
      .where(eq(t.activity.type, 'signed_in'))
      .groupBy(t.activity.userId),
    db.select({ userId: t.session.userId, last: max(t.session.createdAt) }).from(t.session).groupBy(t.session.userId),
    db.select({ userId: t.projectCompletion.userId, n: count() }).from(t.projectCompletion).groupBy(t.projectCompletion.userId),
  ]);

  const byUser = <T extends { userId: string }>(rows: T[]) => new Map(rows.map((r) => [r.userId, r]));
  const profileOf = byUser(profiles);
  const signInsOf = byUser(signIns);
  const sessionOf = byUser(sessions);
  const completedOf = byUser(completions);
  const admins = adminEmails();
  const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

  const rows = users.map((u): AccountRow => {
    const p = profileOf.get(u.id);
    const s = signInsOf.get(u.id);
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      joinedAt: new Date(u.createdAt).toISOString(),
      lastSignInAt: iso(s?.last) ?? iso(sessionOf.get(u.id)?.last),
      signIns: Number(s?.n ?? 0),
      setupDone: Boolean(p?.onboardedAt),
      projectsCompleted: Number(completedOf.get(u.id)?.n ?? 0),
      admin: admins.has(u.email.toLowerCase()) || p?.role === 'admin',
    };
  });

  // Most recent sign-in first; accounts that never signed in last, newest first.
  return rows.sort((a, b) => {
    if (a.lastSignInAt && b.lastSignInAt) return b.lastSignInAt.localeCompare(a.lastSignInAt);
    if (a.lastSignInAt) return -1;
    if (b.lastSignInAt) return 1;
    return b.joinedAt.localeCompare(a.joinedAt);
  });
}

const DAY = 86_400_000;

/** The accounts list plus recent-activity counts, measured from `now`. */
export async function accountsOverview(now = new Date()) {
  const rows = await listAccounts();
  const age = (iso: string | null) => (iso ? now.getTime() - Date.parse(iso) : Number.POSITIVE_INFINITY);
  return {
    asOf: now.toISOString(),
    rows: rows.map((r) => ({ ...r, signedInLast30Days: age(r.lastSignInAt) <= 30 * DAY })),
    signedInLast7Days: rows.filter((r) => age(r.lastSignInAt) <= 7 * DAY).length,
    signedInLast30Days: rows.filter((r) => age(r.lastSignInAt) <= 30 * DAY).length,
  };
}

const csvCell = (v: string | number | boolean | null) => {
  const s = v === null ? '' : String(v);
  // Quote everything; neutralise spreadsheet formulas in user-controlled text.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function accountsCsv(rows: AccountRow[]): string {
  const header = ['Email', 'Name', 'Joined', 'Last sign-in', 'Sign-ins', 'Setup done', 'Projects completed', 'Admin'];
  const lines = rows.map((r) => [r.email, r.name, r.joinedAt, r.lastSignInAt, r.signIns, r.setupDone, r.projectsCompleted, r.admin].map(csvCell).join(','));
  return [header.map(csvCell).join(','), ...lines].join('\r\n') + '\r\n';
}
