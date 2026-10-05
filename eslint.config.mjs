import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // eslint-plugin-react's "detect" calls context.getFilename(), which ESLint 10 removed.
    settings: { react: { version: '19.3' } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  globalIgnores([
    '.next/**',
    'node_modules/**',
    'legacy/**',
    'drizzle/**',
    '.data/**',
    'playwright-report/**',
    'test-results/**',
    'coverage/**',
    // local scratch scripts, not part of the app (excluded from git in .git/info/exclude)
    '.local-tests/**',
    'next-env.d.ts',
  ]),
]);
