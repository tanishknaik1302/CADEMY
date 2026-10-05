import { sql } from 'drizzle-orm';
import { getDb, type Database } from '../db/client';
import { apiRateLimit } from '../db/schema';

/**
 * The upsert behind the limiter. Times inside raw `sql` are passed as ISO text with an explicit
 * cast: the postgres.js driver (production) is set up by Drizzle to pass timestamps through
 * untouched, so a JavaScript Date there fails at query time, while PGlite (local) accepts it.
 */
export function rateLimitQuery(db: Database, key: string, windowSeconds: number, now = new Date()) {
  const nowIso = now.toISOString();
  const cutoffIso = new Date(now.getTime() - windowSeconds * 1000).toISOString();
  return db
    .insert(apiRateLimit)
    .values({ key, count: 1, windowStart: now })
    .onConflictDoUpdate({
      target: apiRateLimit.key,
      set: {
        count: sql`case when ${apiRateLimit.windowStart} < ${cutoffIso}::timestamptz then 1 else ${apiRateLimit.count} + 1 end`,
        windowStart: sql`case when ${apiRateLimit.windowStart} < ${cutoffIso}::timestamptz then ${nowIso}::timestamptz else ${apiRateLimit.windowStart} end`,
      },
    })
    .returning({ count: apiRateLimit.count });
}

/**
 * Fixed-window counter stored in PostgreSQL so limits hold across serverless
 * instances. Returns false when the caller is over the limit.
 */
export async function consumeRateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const rows = await rateLimitQuery(getDb(), key, windowSeconds);
  return (rows[0]?.count ?? 1) <= max;
}
