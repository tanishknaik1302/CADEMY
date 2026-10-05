import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as t from '@/server/db/schema';
import { getAuth, resetAuthForTests } from '@/server/auth/auth';
import { accountsCsv, accountsOverview, listAccounts } from '@/server/services/accounts';
import { recentActivity } from '@/server/services/activity';
import { getProfile, markTutorialOffered, skipOnboarding } from '@/server/services/profile';
import { createTestUser, setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

let conn: TestConnection;
beforeAll(async () => {
  conn = await setupTestDb();
  resetAuthForTests();
});
afterAll(async () => {
  resetAuthForTests();
  await teardownTestDb(conn);
});

describe('sign-in recording', () => {
  it('records the sign-up session and later sign-ins, outside the learner history', async () => {
    const auth = getAuth();
    const email = 'reader@example.test';
    const password = 'correct horse battery';
    const created = await auth.api.signUpEmail({ body: { email, password, name: 'Reader' } });
    await auth.api.signInEmail({ body: { email, password }, headers: new Headers({ 'user-agent': 'TestBrowser/1.0', 'x-forwarded-for': '203.0.113.7' }) });
    const sessions = await conn.db.select().from(t.session).where(eq(t.session.userId, created.user.id));
    expect(sessions.length).toBeGreaterThan(0);
    expect(sessions.every((x) => x.ipAddress === null && x.userAgent === null)).toBe(true);

    const account = (await listAccounts()).find((a) => a.email === email)!;
    expect(account.signIns).toBe(2);
    expect(account.lastSignInAt).not.toBeNull();
    expect(account.name).toBe('Reader');
    expect(await recentActivity(created.user.id)).toEqual([]);
  });

  it('lists accounts that never signed in after those that did', async () => {
    const quiet = await createTestUser(conn, 'never-signed-in');
    const rows = await listAccounts();
    expect(rows[rows.length - 1]!.id).toBe(quiet.id);
    expect(rows[rows.length - 1]!.lastSignInAt).toBeNull();
  });

  it('counts recent sign-ins relative to the given time', async () => {
    const soon = await accountsOverview(new Date());
    expect(soon.signedInLast7Days).toBe(1);
    const muchLater = await accountsOverview(new Date(Date.now() + 40 * 86_400_000));
    expect(muchLater.signedInLast30Days).toBe(0);
  });
});

describe('accounts CSV', () => {
  it('quotes cells and neutralises spreadsheet formulas', () => {
    const csv = accountsCsv([
      { id: '1', email: 'a@example.test', name: '=HYPERLINK("x")', joinedAt: '2026-01-01T00:00:00.000Z', lastSignInAt: null, signIns: 0, setupDone: false, projectsCompleted: 3, admin: false },
    ]);
    const [header, row] = csv.trim().split('\r\n');
    expect(header).toBe('"Email","Name","Joined","Last sign-in","Sign-ins","Setup done","Projects completed","Admin"');
    expect(row).toBe('"a@example.test","\'=HYPERLINK(""x"")","2026-01-01T00:00:00.000Z","","0","false","3","false"');
  });
});

describe('tutorial offer', () => {
  it('is recorded once per account', async () => {
    const u = await createTestUser(conn, 'tutorial-once');
    expect((await getProfile(u.id))?.tutorialOfferedAt).toBeNull();
    expect(await markTutorialOffered(u.id)).toBe(true);
    const first = (await getProfile(u.id))?.tutorialOfferedAt;
    expect(first).not.toBeNull();
    // a second sign-in, another device: already offered, and the first time is kept
    expect(await markTutorialOffered(u.id)).toBe(false);
    expect((await getProfile(u.id))?.tutorialOfferedAt?.getTime()).toBe(first?.getTime());
  });

  it('is offered only to the account it was recorded for', async () => {
    const a = await createTestUser(conn, 'tutorial-a');
    const b = await createTestUser(conn, 'tutorial-b');
    await markTutorialOffered(a.id);
    expect((await getProfile(b.id))?.tutorialOfferedAt).toBeNull();
  });
});

describe('skipping setup', () => {
  it('marks setup done and keeps the defaults', async () => {
    const u = await createTestUser(conn, 'skipper');
    expect((await getProfile(u.id))?.onboardedAt).toBeNull();
    const skipped = await skipOnboarding(u);
    expect(skipped.onboardedAt).not.toBeNull();
    expect(skipped.units).toBe('metric');
    expect(skipped.sessionMinutes).toBe(45);
    const again = await skipOnboarding(u);
    expect(again.onboardedAt?.getTime()).toBe(skipped.onboardedAt?.getTime());
  });
});
