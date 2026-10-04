/**
 * Runs before `next build` on Vercel (the `vercel-build` script): applies any new database
 * migrations, so a release never runs against tables that are missing its columns.
 * Production deployments only: a preview of another branch must not change the live database.
 * Prefers a direct (unpooled) address, then the app's own; see src/server/db/url.ts for the
 * variable names accepted. Content is not re-seeded here; `npm run db:setup` still does that.
 */
import { createConnection } from '../src/server/db/client';
import { runMigrations } from '../src/server/db/migrate';
import { DIRECT_VARS, POOLED_VARS, describeDatabaseVars, findDatabaseUrl } from '../src/server/db/url';

async function main() {
  if (process.env.VERCEL_ENV !== 'production') {
    console.log(`Skipping migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? 'unset'}; only production deployments migrate).`);
    return;
  }
  const found = findDatabaseUrl(process.env, [...DIRECT_VARS, ...POOLED_VARS]);
  if (!found || found.url.startsWith('pglite:')) {
    throw new Error(
      `no PostgreSQL connection string is available to the build.\nDatabase variables seen by the build:\n${describeDatabaseVars(process.env)}\n` +
        'In Vercel → Settings → Environment Variables, make sure DATABASE_URL (a postgres:// address, no quotes) is set for the Production environment.',
    );
  }
  const conn = createConnection(found.url);
  console.log(`Applying migrations using ${found.name}…`);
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
