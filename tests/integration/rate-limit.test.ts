/**
 * The API rate limiter. Production talks to PostgreSQL through postgres.js, where Drizzle passes
 * timestamps through untouched, so the query must never carry a JavaScript Date as a raw value
 * (PGlite, used here, would accept one and hide the bug).
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { consumeRateLimit, rateLimitQuery } from '@/server/api/rate-limit';
import type { Database } from '@/server/db/client';
import * as schema from '@/server/db/schema';
import { setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

let conn: TestConnection;
beforeAll(async () => {
  conn = await setupTestDb();
});
afterAll(async () => {
  await teardownTestDb(conn);
});

describe('rate limiter', () => {
  it('sends no raw Date values to the production driver', () => {
    // never connects: only builds the SQL the way production would
    const client = postgres('postgres://user:pass@127.0.0.1:1/none', { max: 1 });
    const db = drizzle({ client, schema }) as unknown as Database;
    const { params } = rateLimitQuery(db, 'test:key', 60).toSQL();
    expect(params.some((p) => p instanceof Date)).toBe(false);
    void client.end({ timeout: 0 });
  });

  it('counts requests in a window and refuses past the limit', async () => {
    const key = `test:${Date.now()}`;
    expect(await consumeRateLimit(key, 2, 60)).toBe(true);
    expect(await consumeRateLimit(key, 2, 60)).toBe(true);
    expect(await consumeRateLimit(key, 2, 60)).toBe(false);
  });

  it('starts a new window once the old one has passed', async () => {
    const key = `test-window:${Date.now()}`;
    expect(await consumeRateLimit(key, 1, 60)).toBe(true);
    expect(await consumeRateLimit(key, 1, 60)).toBe(false);
    // a zero-second window: the stored window is already over, so the count restarts
    await new Promise((r) => setTimeout(r, 5));
    expect(await consumeRateLimit(key, 1, 0)).toBe(true);
  });
});
