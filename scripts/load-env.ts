/** Load .env / .env.local for CLI scripts (Next.js does this itself for the app). */
import { existsSync } from 'node:fs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) {
    try {
      process.loadEnvFile(file);
    } catch (error) {
      console.warn(`Could not read ${file}:`, error);
    }
  }
}
