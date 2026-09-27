import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests against a running dev server (started automatically, or reused if
 * one is already on the port). By default they drive the Microsoft Edge that
 * ships with Windows, so no browser download is needed. Elsewhere, set
 * PLAYWRIGHT_CHANNEL=chromium and run `npx playwright install chromium` once.
 */
const PORT = Number(process.env.E2E_PORT ?? 3000);
const channel = process.env.PLAYWRIGHT_CHANNEL ?? 'msedge';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'list' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: channel,
      use: { ...devices['Desktop Chrome'], ...(channel === 'chromium' ? {} : { channel }) },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: `http://localhost:${PORT}/api/v1/health`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
