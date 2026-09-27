/**
 * User data is private: every service looks records up by the signed-in user's
 * id, so another user's ids behave exactly like ids that do not exist.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getNote, listNotes, saveNote } from '@/server/services/notes';
import {
  addImage,
  createPersonalProject,
  deletePersonalProject,
  getMedia,
  getPersonalProject,
  listPersonalProjects,
  personalProjectSchema,
  updatePersonalProject,
} from '@/server/services/portfolio';
import { createTestUser, setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);

let conn: TestConnection;
let alice: { id: string };
let bob: { id: string };

beforeAll(async () => {
  conn = await setupTestDb();
  alice = await createTestUser(conn, 'alice');
  bob = await createTestUser(conn, 'bob');
});
afterAll(async () => {
  await teardownTestDb(conn);
});

describe('personal projects', () => {
  it('are invisible and immutable to other users', async () => {
    const mine = await createPersonalProject(alice.id, personalProjectSchema.parse({ name: 'Bracket', description: 'For the shelf.' }));
    await expect(getPersonalProject(bob.id, mine.id)).rejects.toMatchObject({ status: 404 });
    await expect(updatePersonalProject(bob.id, mine.id, { name: 'Hijacked' })).rejects.toMatchObject({ status: 404 });
    await expect(deletePersonalProject(bob.id, mine.id)).rejects.toMatchObject({ status: 404 });
    expect(await listPersonalProjects(bob.id)).toHaveLength(0);
    expect((await getPersonalProject(alice.id, mine.id)).name).toBe('Bracket');
  });

  it('keep fields a PATCH does not mention', async () => {
    const mine = await createPersonalProject(alice.id, personalProjectSchema.parse({ name: 'Hinge', description: 'Keep me.', status: 'planned' }));
    const patched = await updatePersonalProject(alice.id, mine.id, { status: 'done' });
    expect(patched.status).toBe('done');
    expect(patched.description).toBe('Keep me.');
  });

  it('treat malformed ids as not found', async () => {
    await expect(getPersonalProject(alice.id, 'not-a-uuid')).rejects.toMatchObject({ status: 404 });
  });
});

describe('uploaded images', () => {
  it('are validated by content and served only to their owner', async () => {
    const mine = await createPersonalProject(alice.id, personalProjectSchema.parse({ name: 'Clamp' }));
    await expect(addImage(alice.id, mine.id, { bytes: new TextEncoder().encode('<svg onload=alert(1)>'), caption: '' })).rejects.toMatchObject({ status: 400 });
    await expect(addImage(bob.id, mine.id, { bytes: PNG, caption: '' })).rejects.toMatchObject({ status: 404 });

    const withImage = await addImage(alice.id, mine.id, { bytes: PNG, caption: 'Front view' });
    const mediaId = withImage.images[0]!.mediaId;
    expect((await getMedia(alice.id, mediaId)).mimeType).toBe('image/png');
    await expect(getMedia(bob.id, mediaId)).rejects.toMatchObject({ status: 404 });
  });
});

describe('notes', () => {
  it('are stored per user and only on published content', async () => {
    await saveNote(alice.id, { targetType: 'project', targetSlug: 'keychain-tag', body: 'Remember the fillet.' });
    expect((await getNote(alice.id, 'project', 'keychain-tag'))?.body).toBe('Remember the fillet.');
    expect(await getNote(bob.id, 'project', 'keychain-tag')).toBeNull();
    expect(await listNotes(bob.id)).toHaveLength(0);
    await expect(saveNote(bob.id, { targetType: 'project', targetSlug: 'no-such-project', body: 'x' })).rejects.toMatchObject({ status: 404 });
  });

  it('are removed when saved empty', async () => {
    await saveNote(alice.id, { targetType: 'skill', targetSlug: 'extrude', body: 'Temp.' });
    expect(await saveNote(alice.id, { targetType: 'skill', targetSlug: 'extrude', body: '   ' })).toBeNull();
    expect(await getNote(alice.id, 'skill', 'extrude')).toBeNull();
  });
});
