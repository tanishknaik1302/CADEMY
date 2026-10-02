/**
 * Route-handler behaviour: authentication, same-origin checks, input validation
 * and the JSON envelope. The session lookup is replaced with a header so the
 * tests do not need Better Auth cookies; everything else runs for real.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestUser, setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

vi.mock('@/server/auth/session', () => ({
  getSessionFromHeaders: async (h: Headers) => {
    const id = h.get('x-test-user');
    return id ? { id, email: `${id}@example.test`, name: id } : null;
  },
}));

const ORIGIN = 'http://localhost:3000';

function call(path: string, init: { method?: string; user?: string; body?: unknown; rawBody?: string; origin?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (init.user) headers.set('x-test-user', init.user);
  if (init.origin !== undefined) headers.set('origin', init.origin);
  return new Request(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.rawBody ?? (init.body === undefined ? undefined : JSON.stringify(init.body)),
  });
}

const params = <P>(p: P) => ({ params: Promise.resolve(p) });

let conn: TestConnection;
beforeAll(async () => {
  conn = await setupTestDb();
  await createTestUser(conn, 'api-user');
  await createTestUser(conn, 'other-user');
});
afterAll(async () => {
  await teardownTestDb(conn);
});

describe('project progress API', () => {
  it('requires a session', async () => {
    const { GET } = await import('@/app/api/v1/projects/[slug]/progress/route');
    const res = await GET(call('/api/v1/projects/keychain-tag/progress'), params({ slug: 'keychain-tag' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: 'unauthorized' } });
  });

  it('wraps results in the success envelope', async () => {
    const { GET } = await import('@/app/api/v1/projects/[slug]/progress/route');
    const res = await GET(call('/api/v1/projects/keychain-tag/progress', { user: 'api-user' }), params({ slug: 'keychain-tag' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, data: { status: 'not_started' } });
  });

  it('rejects invalid JSON and invalid fields with details', async () => {
    const { PATCH } = await import('@/app/api/v1/projects/[slug]/progress/route');
    const bad = await PATCH(call('/api/v1/projects/keychain-tag/progress', { method: 'PATCH', user: 'api-user', rawBody: '{nope', origin: ORIGIN }), params({ slug: 'keychain-tag' }));
    expect(bad.status).toBe(400);
    const invalid = await PATCH(call('/api/v1/projects/keychain-tag/progress', { method: 'PATCH', user: 'api-user', body: { stepsDone: 'all' }, origin: ORIGIN }), params({ slug: 'keychain-tag' }));
    expect(invalid.status).toBe(400);
    const json = await invalid.json();
    expect(json.error.code).toBe('invalid_input');
    expect(json.error.details[0].path).toBe('stepsDone');
  });

  it('rejects cross-origin writes', async () => {
    const { PATCH } = await import('@/app/api/v1/projects/[slug]/progress/route');
    const res = await PATCH(call('/api/v1/projects/keychain-tag/progress', { method: 'PATCH', user: 'api-user', body: { stepsDone: [0] }, origin: 'https://evil.example' }), params({ slug: 'keychain-tag' }));
    expect(res.status).toBe(403);
  });
});

describe('personal projects API', () => {
  it('never exposes another user\'s project', async () => {
    const collection = await import('@/app/api/v1/personal-projects/route');
    const item = await import('@/app/api/v1/personal-projects/[id]/route');
    const created = await collection.POST(call('/api/v1/personal-projects', { method: 'POST', user: 'api-user', body: { name: 'Gearbox' }, origin: ORIGIN }), params({}));
    expect(created.status).toBe(200);
    const { data } = await created.json();

    const stolen = await item.GET(call(`/api/v1/personal-projects/${data.id}`, { user: 'other-user' }), params({ id: data.id }));
    expect(stolen.status).toBe(404);
    const edited = await item.PATCH(call(`/api/v1/personal-projects/${data.id}`, { method: 'PATCH', user: 'other-user', body: { name: 'Mine now' }, origin: ORIGIN }), params({ id: data.id }));
    expect(edited.status).toBe(404);
    const own = await item.GET(call(`/api/v1/personal-projects/${data.id}`, { user: 'api-user' }), params({ id: data.id }));
    expect((await own.json()).data.name).toBe('Gearbox');
  });
});

describe('admin API', () => {
  it('is forbidden to learners', async () => {
    const { GET } = await import('@/app/api/v1/admin/projects/route');
    const res = await GET(call('/api/v1/admin/projects', { user: 'api-user' }), params({}));
    expect(res.status).toBe(403);
  });

  it('lists accounts only for administrators, as JSON or CSV', async () => {
    const { GET } = await import('@/app/api/v1/admin/users/route');
    expect((await GET(call('/api/v1/admin/users', { user: 'api-user' }), params({}))).status).toBe(403);

    const before = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = 'other-user@example.test';
    try {
      const res = await GET(call('/api/v1/admin/users', { user: 'other-user' }), params({}));
      expect(res.status).toBe(200);
      const { data } = await res.json();
      expect(data.map((a: { email: string }) => a.email)).toEqual(expect.arrayContaining(['api-user@example.test', 'other-user@example.test']));

      const csv = await GET(call('/api/v1/admin/users?format=csv', { user: 'other-user' }), params({}));
      expect(csv.headers.get('content-type')).toContain('text/csv');
      expect((await csv.text()).split(/\r?\n/)[0]).toContain('"Email"');
    } finally {
      process.env.ADMIN_EMAILS = before;
    }
  });
});

describe('consent', () => {
  it('records acceptance of the current terms version only', async () => {
    const { POST } = await import('@/app/api/v1/me/consent/route');
    const { LEGAL_VERSION } = await import('@/lib/legal');
    const ok = await POST(call('/api/v1/me/consent', { method: 'POST', user: 'api-user', body: { version: LEGAL_VERSION }, origin: ORIGIN }), params({}));
    expect(ok.status).toBe(200);
    const old = await POST(call('/api/v1/me/consent', { method: 'POST', user: 'api-user', body: { version: '1999-01-01' }, origin: ORIGIN }), params({}));
    expect(old.status).toBe(400);
  });
});

describe('setup', () => {
  it('can be skipped', async () => {
    const { POST } = await import('@/app/api/v1/me/onboarding/skip/route');
    const res = await POST(call('/api/v1/me/onboarding/skip', { method: 'POST', user: 'api-user', origin: ORIGIN }), params({}));
    expect(res.status).toBe(200);
    expect((await res.json()).data.onboardedAt).toBeTruthy();
  });
});

describe('problem reports', () => {
  it('stores a learner\'s report and shows it only to them and the administrator', async () => {
    const mine = await import('@/app/api/v1/reports/route');
    const admin = await import('@/app/api/v1/admin/reports/route');
    const item = await import('@/app/api/v1/admin/reports/[id]/route');

    const short = await mine.POST(call('/api/v1/reports', { method: 'POST', user: 'api-user', body: { message: 'broken' }, origin: ORIGIN }), params({}));
    expect(short.status).toBe(400);

    const created = await mine.POST(
      call('/api/v1/reports', { method: 'POST', user: 'api-user', body: { page: '/learn', message: 'The level 2 card links to the wrong module.' }, origin: ORIGIN }),
      params({}),
    );
    expect(created.status).toBe(200);
    const { data } = await created.json();
    expect(data).toMatchObject({ page: '/learn', status: 'open' });

    const own = await (await mine.GET(call('/api/v1/reports', { user: 'api-user' }), params({}))).json();
    expect(own.data.map((r: { id: string }) => r.id)).toContain(data.id);
    const others = await (await mine.GET(call('/api/v1/reports', { user: 'other-user' }), params({}))).json();
    expect(others.data.map((r: { id: string }) => r.id)).not.toContain(data.id);

    expect((await admin.GET(call('/api/v1/admin/reports', { user: 'api-user' }), params({}))).status).toBe(403);
    const patchAs = (user: string, id: string, status: string) =>
      item.PATCH(call(`/api/v1/admin/reports/${id}`, { method: 'PATCH', user, body: { status }, origin: ORIGIN }), params({ id }));
    expect((await patchAs('api-user', data.id, 'resolved')).status).toBe(403);

    const before = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = 'other-user@example.test';
    try {
      const list = await (await admin.GET(call('/api/v1/admin/reports', { user: 'other-user' }), params({}))).json();
      expect(list.data.find((r: { id: string }) => r.id === data.id)).toMatchObject({ email: 'api-user@example.test', status: 'open' });

      const resolved = await patchAs('other-user', data.id, 'resolved');
      expect((await resolved.json()).data).toMatchObject({ status: 'resolved' });
      expect((await patchAs('other-user', data.id, 'deleted')).status).toBe(400);
      expect((await patchAs('other-user', 'not-a-uuid', 'resolved')).status).toBe(404);
    } finally {
      process.env.ADMIN_EMAILS = before;
    }
  });
});
