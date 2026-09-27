import { sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { apiRateLimit } from '../db/schema';

/**
 * Fixed-window counter stored in PostgreSQL so limits hold across serverless
 * instances. Returns false when the caller is over the limit.
 */
export async function consumeRateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowSeconds * 1000);
  const rows = await getDb()
    .insert(apiRateLimit)
    .values({ key, count: 1, windowStart: now })
    .onConflictDoUpdate({
      target: apiRateLimit.key,
      set: {
        count: sql`case when ${apiRateLimit.windowStart} < ${cutoff} then 1 else ${apiRateLimit.count} + 1 end`,
        windowStart: sql`case when ${apiRateLimit.windowStart} < ${cutoff} then ${now} else ${apiRateLimit.windowStart} end`,
      },
    })
    .returning({ count: apiRateLimit.count });
  return (rows[0]?.count ?? 1) <= max;
}
