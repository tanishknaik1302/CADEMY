/**
 * Database connection.
 *
 * DATABASE_URL selects the driver:
 *   postgres://… or postgresql://…   → hosted PostgreSQL (Neon, Supabase, RDS…) via postgres.js
 *   pglite:<directory>               → PGlite, a WebAssembly build of PostgreSQL, persisted to a folder
 *   pglite:memory                    → PGlite in memory (tests)
 * When DATABASE_URL is unset, development defaults to pglite:.data/pglite.
 * Production refuses to start without an explicit DATABASE_URL.
 *
 * The connection is created lazily on first use so that importing this module
 * (e.g. during `next build`) never opens a database.
 */
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import postgres from 'postgres';
import * as schema from './schema';
import { DIRECT_VARS, POOLED_VARS, describeDatabaseVars, findDatabaseUrl } from './url';

export type Schema = typeof schema;
export type Database = PgDatabase<PgQueryResultHKT, Schema>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

type Connection = { db: Database; kind: 'postgres' | 'pglite'; close: () => Promise<void> };

const globalForDb = globalThis as unknown as { __academyDb?: Connection };

export function resolveDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  // DATABASE_URL first; hosts' own names (POSTGRES_URL…) and then direct addresses as fallbacks
  const found = findDatabaseUrl(env, [...POOLED_VARS, ...DIRECT_VARS]);
  if (found) return found.url;
  if (env.NODE_ENV === 'production') {
    throw new Error(`No PostgreSQL connection string found. Set DATABASE_URL (see .env.example and docs/DEPLOYMENT.md).\n${describeDatabaseVars(env)}`);
  }
  return 'pglite:.data/pglite';
}

export function createConnection(url: string): Connection {
  if (url.startsWith('pglite:')) {
    const target = url.slice('pglite:'.length);
    const client = target === 'memory' || target === '' ? new PGlite() : new PGlite(target);
    const db = drizzlePglite({ client, schema }) as unknown as Database;
    return { db, kind: 'pglite', close: () => client.close() };
  }
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    const client = postgres(url, {
      // Serverless functions should hold very few connections; use a pooled URL in production.
      max: Number(process.env.DATABASE_POOL_MAX ?? (process.env.VERCEL ? 1 : 10)),
      // Transaction-mode poolers (PgBouncer, Neon pooler, Supabase pooler) do not support prepared statements.
      prepare: process.env.DATABASE_PREPARE === 'true',
    });
    const db = drizzlePostgres({ client, schema }) as unknown as Database;
    return { db, kind: 'postgres', close: () => client.end({ timeout: 5 }) };
  }
  throw new Error('DATABASE_URL must start with postgres://, postgresql:// or pglite:');
}

export function getConnection(): Connection {
  if (!globalForDb.__academyDb) globalForDb.__academyDb = createConnection(resolveDatabaseUrl());
  return globalForDb.__academyDb;
}

export function getDb(): Database {
  return getConnection().db;
}

/** Replace the process-wide connection (used by integration tests). */
export function setConnectionForTests(connection: Connection | undefined) {
  globalForDb.__academyDb = connection;
}
