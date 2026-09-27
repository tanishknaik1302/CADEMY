import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getConnection } from '@/server/db/client';

export const dynamic = 'force-dynamic';

/** Deployment check: confirms the app can reach its database. Reveals no configuration details. */
export async function GET() {
  try {
    const conn = getConnection();
    await conn.db.execute(sql`select 1`);
    return NextResponse.json({ ok: true, data: { status: 'ok', database: 'reachable' } });
  } catch {
    return NextResponse.json({ ok: false, error: { code: 'unavailable', message: 'Database unreachable.' } }, { status: 503 });
  }
}
