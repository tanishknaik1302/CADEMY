import './load-env';
import { mkdirSync } from 'node:fs';
import { createConnection, resolveDatabaseUrl } from '../src/server/db/client';
import { runMigrations } from '../src/server/db/migrate';

async function main() {
  const url = resolveDatabaseUrl();
  if (url.startsWith('pglite:') && url !== 'pglite:memory') mkdirSync(url.slice(7), { recursive: true });
  const conn = createConnection(url);
  const target = url.startsWith('pglite:') ? url : url.replace(/\/\/[^@]*@/, '//***@');
  console.log(`Applying migrations to ${target}`);
  await runMigrations(conn);
  await conn.close();
  console.log('Migrations applied.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
