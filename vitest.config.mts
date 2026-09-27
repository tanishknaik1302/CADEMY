import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': src,
      // `server-only` throws outside a React Server Components build; tests run in plain Node.
      'server-only': fileURLToPath(new URL('./tests/support/empty.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['e2e/**', 'node_modules/**', 'legacy/**'],
    // Integration tests boot PGlite (PostgreSQL in WebAssembly) and seed the full curriculum.
    testTimeout: 60_000,
    hookTimeout: 180_000,
    pool: 'forks',
  },
});
