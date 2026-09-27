/**
 * Integration-test database: an in-memory PGlite instance, migrated and seeded
 * with the real curriculum, installed as the process-wide connection.
 */
import { curriculum } from '@/curriculum';
import { createConnection, setConnectionForTests } from '@/server/db/client';
import { runMigrations } from '@/server/db/migrate';
import * as t from '@/server/db/schema';
import { seedCurriculum } from '@/server/db/seed';
import { invalidateContentCache } from '@/server/services/content';
import { ensureProfile } from '@/server/services/profile';

export type TestConnection = ReturnType<typeof createConnection>;

export async function setupTestDb(): Promise<TestConnection> {
  const conn = createConnection('pglite:memory');
  await runMigrations(conn);
  await seedCurriculum(conn.db, curriculum);
  setConnectionForTests(conn);
  invalidateContentCache();
  return conn;
}

export async function teardownTestDb(conn: TestConnection) {
  setConnectionForTests(undefined);
  invalidateContentCache();
  await conn.close();
}

/** Creates an auth user row plus the learner profile the app creates on first visit. */
export async function createTestUser(conn: TestConnection, id: string) {
  const user = { id, name: `Test ${id}`, email: `${id}@example.test` };
  await conn.db.insert(t.user).values(user);
  await ensureProfile(user);
  return user;
}
