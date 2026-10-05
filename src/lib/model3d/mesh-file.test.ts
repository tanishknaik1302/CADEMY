import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextDpr } from '@/components/model3d/AdaptiveResolution';
import { jetModel } from './jet';
import { decodeMesh, encodeMesh, meshKey, type PartMesh } from './mesh-file';

const mesh = (): PartMesh => ({
  positions: Float32Array.from({ length: 27 }, (_, i) => i * 1.25 - 7.1),
  normals: Float32Array.from({ length: 27 }, (_, i) => Math.sin(i)),
  edges: Float32Array.from({ length: 12 }, (_, i) => -i / 3),
  size: [12.5, 3, 40.25],
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('prebuilt mesh files', () => {
  it('read back exactly what was written', () => {
    const m = mesh();
    const back = decodeMesh(encodeMesh(m).buffer as ArrayBuffer);
    expect(back.positions).toEqual(m.positions);
    expect(back.normals).toEqual(m.normals);
    expect(back.edges).toEqual(m.edges);
    expect(back.size).toEqual(m.size);
  });

  it('refuses anything that is not a mesh file', () => {
    expect(() => decodeMesh(new ArrayBuffer(10))).toThrow();
    const bytes = encodeMesh(mesh());
    expect(() => decodeMesh(bytes.buffer.slice(0, bytes.length - 4) as ArrayBuffer)).toThrow('wrong length');
  });

  it('name a part by its features: the same part gets the same name, a changed size a new one', () => {
    const a = jetModel();
    const b = jetModel();
    expect(meshKey(a)).toMatch(/^[0-9a-f]{16}$/);
    expect(meshKey(a)).toBe(meshKey(b));
    expect(meshKey({ ...a, note: 'a different note' })).toBe(meshKey(a));
    const changed = structuredClone(a);
    (changed.features[0] as unknown as { depth?: number; angle?: number }).depth = 999;
    (changed.features[0] as unknown as { angle?: number }).angle = 123;
    expect(meshKey(changed)).not.toBe(meshKey(a));
  });

  it('are downloaded and unpacked in the browser, once', async () => {
    const spec = jetModel();
    const m = mesh();
    const fetch = vi.fn(async (url: string) =>
      url === '/models/index.json' ? new Response(JSON.stringify({ meshes: [meshKey(spec)] })) : new Response(gzipSync(encodeMesh(m))),
    );
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', fetch);
    const { fetchPrebuiltMesh } = await import('./mesh-file');
    const got = await fetchPrebuiltMesh(spec);
    expect(got?.positions).toEqual(m.positions);
    expect(await fetchPrebuiltMesh(jetModel())).toBe(got);
    expect(fetch.mock.calls.map((c) => c[0])).toEqual(['/models/index.json', `/models/${meshKey(spec)}.bin`]);
  });

  it('fall back to building when a part has no file, or the files cannot be read', async () => {
    const fetch = vi.fn(async (url: string) => (url === '/models/index.json' ? new Response(JSON.stringify({ meshes: ['0000000000000000'] })) : new Response('', { status: 404 })));
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', fetch);
    let mod = await import('./mesh-file');
    expect(await mod.fetchPrebuiltMesh(jetModel())).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1); // no download for a part that has no file

    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('missing', { status: 404 })));
    mod = await import('./mesh-file');
    expect(await mod.fetchPrebuiltMesh(jetModel())).toBeNull();

    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    mod = await import('./mesh-file');
    expect(await mod.fetchPrebuiltMesh(jetModel())).toBeNull();
  });
});

describe('adaptive resolution', () => {
  const frames = (seconds: number) => Array.from({ length: 45 }, () => seconds);
  it('leaves a view alone while frames keep up, or at 30 Hz', () => {
    expect(nextDpr(1.5, frames(1 / 60))).toBeNull();
    expect(nextDpr(1.5, frames(1 / 30))).toBeNull();
  });
  it('steps down on slow frames, never below 1×', () => {
    expect(nextDpr(1.5, frames(1 / 12))).toBe(1.25);
    expect(nextDpr(1.25, frames(1 / 12))).toBe(1);
    expect(nextDpr(1, frames(1 / 5))).toBeNull();
  });
  it('ignores a few slow frames among quick ones', () => {
    const mixed = [...frames(1 / 60).slice(0, 35), ...frames(0.2).slice(0, 10)];
    expect(nextDpr(1.75, mixed)).toBeNull();
  });
});
