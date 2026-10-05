'use client';

/**
 * Shared pieces for showing parts in 3D: getting each model's mesh once (downloaded ready-made
 * when the build made one, see lib/model3d/mesh-file.ts; otherwise built in Web Workers, so
 * pages stay responsive while parts are built), centring, and the CAD look (flat-shaded solid
 * with crisp edge lines) used by the project viewer, the floating stages and the jet.
 */
import { useEffect, useReducer } from 'react';
import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { fetchPrebuiltMesh, type PartMesh } from '@/lib/model3d/mesh-file';
import type { ModelSpec } from '@/lib/model3d/spec';

/** A built part: its mesh (centred on X and Z, standing on Y = 0), edge lines and size in mm. */
export interface Part {
  geometry: THREE.BufferGeometry;
  edges: Float32Array;
  size: THREE.Vector3;
}


const keys = new WeakMap<ModelSpec, string>();
/** A stable key for a spec (its features), worked out once per spec object. */
export function specKey(spec: ModelSpec) {
  let k = keys.get(spec);
  if (k === undefined) {
    k = JSON.stringify(spec.features);
    keys.set(spec, k);
  }
  return k;
}

const parts = new Map<string, Part>();
const pending = new Map<string, Promise<Part>>();

/** The finished mesh as a three.js geometry (bounds only are left to compute here). */
function fromMesh(m: PartMesh): Part {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return { geometry, edges: m.edges, size: new THREE.Vector3(...m.size) };
}

/* ───────────── a small pool of workers, one job each at a time ───────────── */

type Job = { id: number; spec: ModelSpec; resolve: (m: PartMesh) => void; reject: (e: Error) => void };
const queue: Job[] = [];
const workers: { worker: Worker; job: Job | null }[] = [];
let workersFailed = false;
let nextId = 1;

function poolSize() {
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  return Math.max(1, Math.min(4, cores - 1));
}

function startWorker() {
  const worker = new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module' });
  const slot: { worker: Worker; job: Job | null } = { worker, job: null };
  worker.onmessage = (e: MessageEvent<{ id: number; error?: string; mesh?: PartMesh }>) => {
    const job = slot.job;
    slot.job = null;
    if (job && job.id === e.data.id) {
      if (e.data.error || !e.data.mesh) job.reject(new Error(e.data.error ?? 'no mesh'));
      else job.resolve(e.data.mesh);
    }
    pump();
  };
  worker.onerror = () => {
    // a worker that cannot start (or crashes) hands its job back and the pool shrinks
    const job = slot.job;
    slot.job = null;
    worker.terminate();
    workers.splice(workers.indexOf(slot), 1);
    if (!workers.length) workersFailed = true;
    if (job) queue.unshift(job);
    pump();
  };
  workers.push(slot);
}

function pump() {
  if (!queue.length) return;
  if (workersFailed || typeof Worker === 'undefined') {
    // no workers: build on the main thread, one part per task so the page can still paint. The
    // building code is loaded only here, so pages that never need it do not download it.
    const job = queue.shift()!;
    import('./mesh-build')
      .then(
        ({ buildPartMesh }) =>
          new Promise<PartMesh>((resolve, reject) =>
            setTimeout(() => {
              try {
                resolve(buildPartMesh(job.spec));
              } catch (error) {
                reject(error);
              }
            }, 0),
          ),
      )
      .then(job.resolve, (error: unknown) => job.reject(error instanceof Error ? error : new Error(String(error))))
      .finally(pump);
    return;
  }
  // start workers only as there is work for them (a page with one part needs one), up to the pool size
  const busy = workers.filter((w) => w.job).length;
  const want = Math.min(poolSize(), busy + queue.length);
  try {
    while (workers.length < want) startWorker();
  } catch {
    if (!workers.length) {
      workersFailed = true;
      pump();
      return;
    }
  }
  for (const slot of workers) {
    if (slot.job || !queue.length) continue;
    const job = queue.shift()!;
    slot.job = job;
    slot.worker.postMessage({ id: job.id, spec: job.spec });
  }
}

function buildMesh(spec: ModelSpec): Promise<PartMesh> {
  return new Promise((resolve, reject) => {
    queue.push({ id: nextId++, spec, resolve, reject });
    pump();
  });
}

/** The part, built once per page session and shared by every view that shows it. */
export function loadPart(spec: ModelSpec): Promise<Part> {
  const key = specKey(spec);
  const done = parts.get(key);
  if (done) return Promise.resolve(done);
  let p = pending.get(key);
  if (!p) {
    p = fetchPrebuiltMesh(spec).then((m) => m ?? buildMesh(spec)).then((m) => {
      const part = fromMesh(m);
      parts.set(key, part);
      pending.delete(key);
      return part;
    });
    p.catch(() => pending.delete(key));
    pending.set(key, p);
  }
  return p;
}

/** The given parts once they are all built (null until then); starts building them. */
export function useParts(specs: ModelSpec[]): Part[] | null {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const key = specs.map(specKey).join('|');
  useEffect(() => {
    if (specs.every((sp) => parts.has(specKey(sp)))) return;
    let alive = true;
    Promise.all(specs.map(loadPart)).then(
      () => alive && rerender(),
      (error) => console.error('[model3d]', error),
    );
    return () => {
      alive = false;
    };
    // the key stands for the specs' contents
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const ready = specs.map((sp) => parts.get(specKey(sp)));
  return ready.every((p) => p !== undefined) ? (ready as Part[]) : null;
}

/** Fat edge lines (fixed pixel width) for a part, as a ready three.js object. */
export function edgeLines(edges: Float32Array, color: string, widthPx: number, resolution: THREE.Vector2) {
  const g = new LineSegmentsGeometry().setPositions(edges);
  const m = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: widthPx, resolution, polygonOffset: true });
  return new LineSegments2(g, m);
}

/** Frees an edge-lines object made by edgeLines. */
export function disposeLines(lines: LineSegments2) {
  lines.geometry.dispose();
  (lines.material as THREE.Material).dispose();
}

/** One body material per colour, shared by every part drawn in it (never disposed: there are only a few). */
const sharedBodies = new Map<string, THREE.MeshStandardMaterial>();
export function sharedBodyMaterial(color: string) {
  let m = sharedBodies.get(color);
  if (!m) {
    m = bodyMaterial(color);
    sharedBodies.set(color, m);
  }
  return m;
}

/** Matte material for the part body; polygon offset keeps the edge lines crisp on top. */
export function bodyMaterial(color: string) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, flatShading: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
}
