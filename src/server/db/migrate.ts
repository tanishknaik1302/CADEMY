import path from 'node:path';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { migrate as migratePostgres } from 'drizzle-orm/postgres-js/migrator';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Database } from './client';

export const MIGRATIONS_FOLDER = path.join(process.cwd(), 'drizzle');

export async function runMigrations(conn: { db: Database; kind: 'postgres' | 'pglite' }, folder = MIGRATIONS_FOLDER) {
  if (conn.kind === 'pglite') {
    await migratePglite(conn.db as unknown as PgliteDatabase, { migrationsFolder: folder });
  } else {
    await migratePostgres(conn.db as unknown as PostgresJsDatabase, { migrationsFolder: folder });
  }
}
