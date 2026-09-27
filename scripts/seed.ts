import './load-env';
import { curriculum } from '../src/curriculum';
import { validateCurriculum } from '../src/curriculum/validate';
import { createConnection, resolveDatabaseUrl } from '../src/server/db/client';
import { seedCurriculum } from '../src/server/db/seed';

async function main() {
  const force = process.argv.includes('--force');
  const skipValidation = process.argv.includes('--skip-validation');

  if (!skipValidation) {
    const { errors } = validateCurriculum(curriculum);
    if (errors.length) {
      console.error(`Curriculum has ${errors.length} error(s); refusing to seed. Run "npm run validate:curriculum" for details.`);
      process.exit(1);
    }
  }

  const conn = createConnection(resolveDatabaseUrl());
  const summary = await seedCurriculum(conn.db, curriculum, { force });
  await conn.close();
  console.log('Seeded curriculum:', summary);
  if (summary.skippedAdminEdited) console.log(`${summary.skippedAdminEdited} admin-edited project(s) kept their curated content (use --force to overwrite).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
