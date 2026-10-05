import { expect, test } from '@playwright/test';

test('the landing page names the curriculum and offers sign-up', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Learning Computer-Aided Design');
  await expect(page.getByText('A mechanical CAD curriculum for Onshape')).toBeVisible();
  await expect(page.getByRole('link', { name: /create a free account/i }).first()).toBeVisible();
});

test('the public curriculum lists every level', async ({ page }) => {
  await page.goto('/curriculum');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('150 projects in teaching order');
  for (const level of ['Foundations', 'Intermediate', 'Advanced', 'Engineering CAD', 'Master / Capstone']) {
    await expect(page.getByText(level, { exact: false }).first()).toBeVisible();
  }
});

test('signed-out visitors are sent to sign in, then back', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard/);
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
});

test('the API refuses unauthenticated requests with a JSON error', async ({ request }) => {
  const res = await request.get('/api/v1/dashboard');
  expect(res.status()).toBe(401);
  expect(await res.json()).toMatchObject({ ok: false, error: { code: 'unauthorized' } });
});

test('the health check reports a reachable database', async ({ request }) => {
  const res = await request.get('/api/v1/health');
  expect(res.ok()).toBe(true);
  expect(await res.json()).toMatchObject({ ok: true, data: { status: 'ok' } });
});
