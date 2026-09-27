import { defineConfig } from 'drizzle-kit';

// Migrations are generated from src/server/db/schema.ts and committed in ./drizzle.
// They are applied with `npm run db:migrate`, which works against both a hosted
// PostgreSQL database (DATABASE_URL=postgres://...) and the local PGlite database.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  strict: true,
  verbose: true,
});
