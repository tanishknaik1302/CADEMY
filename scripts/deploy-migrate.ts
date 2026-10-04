/**
 * Runs before `next build` on Vercel (the `vercel-build` script): applies any new database
 * migrations, so a release never runs against tables that are missing its columns.
 * Production deployments only: a preview of another branch must not change the live database.
 * Uses Neon's direct connection (DATABASE_URL_UNPOOLED, set by the Vercel Neon integration) when
 * present, otherwise DATABASE_URL. Content is not re-seeded here; `npm run db:setup` still does that.
 */
import { createConnection } from '../src/server/db/client';
import { runMigrations } from '../src/server/db/migrate';

async function main() {
  if (process.env.VERCEL_ENV !== 'production') {
    console.log(`Skipping migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? 'unset'}; only production deployments migrate).`);
    return;
  }
  const url = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '').trim();
  if (!url.startsWith('postgres://') && !url.startsWith('postgresql://')) {
    throw new Error('DATABASE_URL is not a PostgreSQL connection string, so migrations cannot be applied.');
  }
  const conn = createConnection(url);
  console.log(`Applying migrations (${process.env.DATABASE_URL_UNPOOLED ? 'direct' : 'pooled'} connection)…`);
  try {
    await runMigrations(conn);
  } finally {
    await conn.close();
  }
  console.log('Migrations applied.');
}

main().catch((error) => {
  // fail the deployment rather than publish code the database does not match
  console.error('Migration failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
