/**
 * Prebuilt part meshes. Building a part (booleans, clean-up, normals) takes from a few
 * milliseconds to over a second, and several times longer on a slow phone or laptop. So the
 * build (scripts/build-meshes.ts) builds every course part and the jet ahead of time and saves
 * each finished mesh under public/models/, named by a hash of the part's features. A browser
 * downloads that file instead of building the part. The mesh is the same one the browser would
 * have built: same code, same numbers. A part whose features differ from the prebuilt one (an
 * admin edited a size) has a different name, so it is never shown with an old mesh: it is
 * built in the browser as before.
 *
 * File layout (little-endian): "CDM1", then the counts of position, normal and edge floats
 * (uint32 each), the size in mm (3 × float32), then the three float32 arrays. Stored gzipped.
 */
import type { ModelSpec } from './spec';

/** A finished part mesh, as the worker or the prebuilt file hands it over. */
export interface PartMesh {
  /** Triangles (not indexed), already centred. */
  positions: Float32Array;
  normals: Float32Array;
  /** Crease lines as point pairs, centred the same way. */
  edges: Float32Array;
  /** Size in mm before centring: x, y, z. */
  size: [number, number, number];
}

const MAGIC = 0x314d4443; // "CDM1"
const HEADER = 4 * 4 + 3 * 4;

/** 64-bit string hash (two 32-bit halves), the same in Node and every browser. */
function hash64(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/** The prebuilt file name for a part: a hash of its features (the note does not change the shape). */
export function meshKey(spec: ModelSpec): string {
  return hash64(JSON.stringify(spec.features));
}

export function encodeMesh(m: PartMesh): Uint8Array {
  const bytes = HEADER + (m.positions.length + m.normals.length + m.edges.length) * 4;
  const buf = new ArrayBuffer(bytes);
  const view = new DataView(buf);
  view.setUint32(0, MAGIC, true);
  view.setUint32(4, m.positions.length, true);
  view.setUint32(8, m.normals.length, true);
  view.setUint32(12, m.edges.length, true);
  m.size.forEach((v, i) => view.setFloat32(16 + i * 4, v, true));
  let at = HEADER;
  for (const arr of [m.positions, m.normals, m.edges]) {
    for (let i = 0; i < arr.length; i++, at += 4) view.setFloat32(at, arr[i]!, true);
  }
  return new Uint8Array(buf);
}

/** Reads a mesh written by encodeMesh; throws on anything else. */
export function decodeMesh(buf: ArrayBuffer): PartMesh {
  const view = new DataView(buf);
  if (buf.byteLength < HEADER || view.getUint32(0, true) !== MAGIC) throw new Error('not a prebuilt mesh');
  const counts = [view.getUint32(4, true), view.getUint32(8, true), view.getUint32(12, true)] as const;
  if (buf.byteLength !== HEADER + (counts[0] + counts[1] + counts[2]) * 4) throw new Error('prebuilt mesh has the wrong length');
  const size: [number, number, number] = [view.getFloat32(16, true), view.getFloat32(20, true), view.getFloat32(24, true)];
  let at = HEADER;
  const read = (n: number) => {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++, at += 4) out[i] = view.getFloat32(at, true);
    return out;
  };
  const positions = read(counts[0]);
  const normals = read(counts[1]);
  const edges = read(counts[2]);
  return { positions, normals, edges, size };
}

/* ───────────────────────────── in the browser ───────────────────────────── */

let manifest: Promise<Set<string>> | null = null;

/** The keys that have a prebuilt file (empty when there are none, or they cannot be read). */
function prebuiltKeys(): Promise<Set<string>> {
  if (!manifest) {
    manifest = fetch('/models/index.json')
      .then((r) => (r.ok ? (r.json() as Promise<{ meshes?: unknown }>) : { meshes: [] }))
      .then((j) => new Set(Array.isArray(j.meshes) ? j.meshes.filter((k): k is string => typeof k === 'string') : []))
      .catch(() => new Set<string>());
  }
  return manifest;
}

const downloads = new Map<string, Promise<PartMesh | null>>();

/**
 * The prebuilt mesh for a part, or null when there is none (or the browser cannot unpack it):
 * the caller then builds the part itself. Downloaded once per page session, so it is safe to
 * call early, to start the download sooner.
 */
export function fetchPrebuiltMesh(spec: ModelSpec): Promise<PartMesh | null> {
  if (typeof window === 'undefined' || typeof DecompressionStream === 'undefined') return Promise.resolve(null);
  const key = meshKey(spec);
  let p = downloads.get(key);
  if (!p) {
    p = download(key);
    downloads.set(key, p);
  }
  return p;
}

async function download(key: string): Promise<PartMesh | null> {
  try {
    if (!(await prebuiltKeys()).has(key)) return null;
    const res = await fetch(`/models/${key}.bin`);
    if (!res.ok || !res.body) return null;
    const unpacked = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return decodeMesh(unpacked);
  } catch {
    return null;
  }
}
