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
});
