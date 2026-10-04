/**
 * Builds a ModelSpec (spec.ts) into one closed three.js mesh: extrudes and revolves become
 * solids, combined with real booleans (three-bvh-csg), then turned from Onshape's Z-up into
 * three.js's Y-up. Runs in the browser and in Node (the volume checks).
 */
import * as THREE from 'three';
import { ADDITION, Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import { FRONT, type FeatureSpec, type Loop, type ModelSpec, type SketchPlane } from './spec';

const CIRCLE_SEGMENTS = 96;
const REVOLVE_SEGMENTS = 96;

function loopPoints(l: Loop): THREE.Vector2[] {
  if ('circle' in l) {
    const [cx, cy, r] = l.circle;
    return Array.from({ length: CIRCLE_SEGMENTS }, (_, i) => {
      const a = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
      return new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a));
    });
  }
  const out: THREE.Vector2[] = [];
  for (let i = 0; i + 1 < l.pts.length; i += 2) out.push(new THREE.Vector2(l.pts[i]!, l.pts[i + 1]!));
  return out;
}

const planeMatrix = (p: SketchPlane, along: number) => {
  const u = new THREE.Vector3(...p.u);
  const v = new THREE.Vector3(...p.v);
  const n = new THREE.Vector3().crossVectors(u, v);
  return new THREE.Matrix4().makeBasis(u, v, n).setPosition(new THREE.Vector3(...p.origin).addScaledVector(n, along));
};

/** Positions and normals only, no index: what the boolean evaluator needs from every brush. */
function clean(g: THREE.BufferGeometry) {
  const flat = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(flat.attributes)) if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
  flat.clearGroups();
  return flat;
}

function featureGeometry(f: FeatureSpec): THREE.BufferGeometry {
  if (f.op === 'extrude') {
    const shape = new THREE.Shape(loopPoints(f.outer));
    for (const h of f.holes) shape.holes.push(new THREE.Path(loopPoints(h)));
    const depth = f.to - f.from;
    const g = new THREE.ExtrudeGeometry(shape, { depth: Math.abs(depth), bevelEnabled: false, curveSegments: 1 });
    if (depth < 0) g.translate(0, 0, depth);
    g.applyMatrix4(planeMatrix(f.plane, f.from));
    return clean(g);
  }
  // revolve: LatheGeometry spins (x, y) about its Y axis; the sketch plane maps that axis to its
  // v direction (on Front: Onshape's Z)
  const pts = loopPoints(f.profile);
  pts.push(pts[0]!.clone());
  const g = new THREE.LatheGeometry(pts, REVOLVE_SEGMENTS);
  g.applyMatrix4(planeMatrix(f.plane ?? FRONT, 0));
  return clean(g);
}

/** One closed mesh for the whole model, in three.js axes (Y up), millimetres. */
export function buildModel(spec: ModelSpec): THREE.BufferGeometry {
  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal'];
  evaluator.useGroups = false;
  let result: Brush | null = null;
  for (const f of spec.features) {
    const brush = new Brush(featureGeometry(f));
    brush.updateMatrixWorld();
    if (!result) {
      if (f.mode === 'remove') continue; // nothing to cut from yet
      result = brush;
      continue;
    }
    result = evaluator.evaluate(result, brush, f.mode === 'remove' ? SUBTRACTION : ADDITION);
  }
  const g = result ? result.geometry.clone() : new THREE.BufferGeometry();
  // Onshape Z up → three.js Y up
  g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/* ───────────────────────────── clean-up and edges ───────────────────────────── */

export interface CleanMesh {
  /** Indexed triangles: welded points, no slivers, no T-junctions. */
  positions: Float32Array;
  index: Uint32Array;
  /** Crease lines (pairs of points) between faces that meet at more than the threshold angle. */
  edges: Float32Array;
  /** Triangle edges not shared by exactly two triangles; 0 for a closed solid. */
  openEdges: number;
  /** All triangle edges, for comparison. */
  edgeCount: number;
}

/**
 * The clean-up with the tolerances that leave the fewest unmatched edges: how far apart a
 * boolean leaves copies of a point varies from model to model.
 */
export function cleanMeshBest(g: THREE.BufferGeometry, creaseDeg = 22): CleanMesh {
  let best: CleanMesh | null = null;
  for (const tol of [
    { weld: 3e-4, tee: 1e-4 },
    { weld: 1e-4, tee: 1e-4 },
    { weld: 5e-4, tee: 1e-4 },
    { weld: 3e-4, tee: 2e-4 },
  ]) {
    const m = cleanMesh(g, creaseDeg, tol);
    if (!best || m.openEdges < best.openEdges) best = m;
    if (m.openEdges === 0) break;
  }
  return best!;
}

/**
 * Boolean results carry sliver triangles and T-junctions (a corner of one triangle lying on an
 * edge of its neighbour). Those break shading and edge finding, so: weld points, split
 * triangles at T-junctions, drop zero-area triangles, then find the creases.
 */
export function cleanMesh(g: THREE.BufferGeometry, creaseDeg = 22, tol: { weld?: number; tee?: number; sliver?: number } = {}): CleanMesh {
  const pos = g.getAttribute('position');
  const src = g.getIndex();
  const count = src ? src.count : pos.count;
  // booleans leave copies of a point a few tenths of a micron apart; real features are never
  // smaller than a tenth of a millimetre
  const EPS = tol.weld ?? 3e-4;
  const TEE = tol.tee ?? 1e-4;
  const SLIVER = tol.sliver ?? 1e-9;

  // weld: points closer than EPS become one (neighbouring cells are checked too, so two points
  // either side of a cell boundary still merge). Only the neighbours within EPS can hold a
  // match, so only those are read, in the same order as a full 3 × 3 × 3 sweep.
  const points: number[] = [];
  const weldGrid = new Map<string, number[]>();
  const cellOf = (v: number) => Math.floor(v / (EPS * 4));
  const pointIndex = (i: number) => {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const cx = cellOf(x);
    const cy = cellOf(y);
    const cz = cellOf(z);
    const x1 = cellOf(x + EPS);
    const y1 = cellOf(y + EPS);
    const z1 = cellOf(z + EPS);
    for (let gx = cellOf(x - EPS); gx <= x1; gx++)
      for (let gy = cellOf(y - EPS); gy <= y1; gy++)
        for (let gz = cellOf(z - EPS); gz <= z1; gz++) {
          const list = weldGrid.get(`${gx},${gy},${gz}`);
          if (list)
            for (const id of list)
              if (Math.abs(points[id * 3]! - x) < EPS && Math.abs(points[id * 3 + 1]! - y) < EPS && Math.abs(points[id * 3 + 2]! - z) < EPS) return id;
        }
    const id = points.length / 3;
    points.push(x, y, z);
    const k = `${cx},${cy},${cz}`;
    const list = weldGrid.get(k);
    if (list) list.push(id);
    else weldGrid.set(k, [id]);
    return id;
  };
  let tris: number[] = [];
  for (let i = 0; i < count; i += 3) {
    const a = pointIndex(src ? src.getX(i) : i);
    const b = pointIndex(src ? src.getX(i + 1) : i + 1);
    const c = pointIndex(src ? src.getX(i + 2) : i + 2);
    if (a !== b && b !== c && a !== c) tris.push(a, b, c);
  }
  const P = (i: number) => new THREE.Vector3(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);

  // T-junctions: a point lying inside a triangle edge splits that triangle
  const cell = 2; // mm grid for finding points near an edge
  // cells are numbered from the model's lowest corner, so a key is a plain number
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < points.length; i += 3) {
    minX = Math.min(minX, points[i]!);
    minY = Math.min(minY, points[i + 1]!);
    minZ = Math.min(minZ, points[i + 2]!);
    maxX = Math.max(maxX, points[i]!);
    maxY = Math.max(maxY, points[i + 1]!);
  }
  const ox = Math.floor(minX / cell) - 2;
  const oy = Math.floor(minY / cell) - 2;
  const oz = Math.floor(minZ / cell) - 2;
  const nx = Math.floor(maxX / cell) - ox + 3;
  const ny = Math.floor(maxY / cell) - oy + 3;
  const cellKey = (x: number, y: number, z: number) => x - ox + nx * (y - oy + ny * (z - oz));
  const grid = new Map<number, number[]>();
  for (let i = 0; i < points.length / 3; i++) {
    const k = cellKey(Math.floor(points[i * 3]! / cell), Math.floor(points[i * 3 + 1]! / cell), Math.floor(points[i * 3 + 2]! / cell));
    const list = grid.get(k);
    if (list) list.push(i);
    else grid.set(k, [i]);
  }
  /**
   * Every point in the grid cells near the segment a–b, each once. Short or axis-aligned
   * segments read their padded bounding box of cells; long slanted ones a strip along them:
   * samples at most half a cell apart, each with the cells within half a sample step (plus the
   * padding) of it. Both include every point within the T-junction tolerance of the segment,
   * which is all the caller keeps.
   */
  const PAD = 1e-3;
  const visited = new Set<number>();
  const pointsNear = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    const out: number[] = [];
    const lx = Math.floor((Math.min(ax, bx) - PAD) / cell);
    const ly = Math.floor((Math.min(ay, by) - PAD) / cell);
    const lz = Math.floor((Math.min(az, bz) - PAD) / cell);
    const hx = Math.floor((Math.max(ax, bx) + PAD) / cell);
    const hy = Math.floor((Math.max(ay, by) + PAD) / cell);
    const hz = Math.floor((Math.max(az, bz) + PAD) / cell);
    const step = cell / 2;
    const samples = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / step) + 1;
    if ((hx - lx + 1) * (hy - ly + 1) * (hz - lz + 1) <= samples * 8) {
      for (let x = lx; x <= hx; x++)
        for (let y = ly; y <= hy; y++)
          for (let z = lz; z <= hz; z++) {
            const list = grid.get(cellKey(x, y, z));
            if (list) for (const i of list) out.push(i);
          }
      return out;
    }
    visited.clear();
    const reach = step / 2 + PAD;
    for (let s = 0; s < samples; s++) {
      const u = s / (samples - 1);
      const sx = ax + (bx - ax) * u;
      const sy = ay + (by - ay) * u;
      const sz = az + (bz - az) * u;
      const x1 = Math.floor((sx + reach) / cell);
      const y1 = Math.floor((sy + reach) / cell);
      const z1 = Math.floor((sz + reach) / cell);
      for (let x = Math.floor((sx - reach) / cell); x <= x1; x++)
        for (let y = Math.floor((sy - reach) / cell); y <= y1; y++)
          for (let z = Math.floor((sz - reach) / cell); z <= z1; z++) {
            const k = cellKey(x, y, z);
            if (visited.has(k)) continue;
            visited.add(k);
            const list = grid.get(k);
            if (list) for (const i of list) out.push(i);
          }
    }
    return out;
  };
  /**
   * Points lying inside the segment a–b, ordered from a to b. Points never move or appear
   * while triangles are split, so each directed edge is worked out once and remembered.
   */
  const nPoints = points.length / 3;
  const edgeCache = new Map<number, number[]>();
  const onEdge = (ia: number, ib: number): number[] => {
    const key = ia * nPoints + ib;
    const hit = edgeCache.get(key);
    if (hit) return hit;
    const ax = points[ia * 3]!;
    const ay = points[ia * 3 + 1]!;
    const az = points[ia * 3 + 2]!;
    const bx = points[ib * 3]!;
    const by = points[ib * 3 + 1]!;
    const bz = points[ib * 3 + 2]!;
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const len2 = abx * abx + aby * aby + abz * abz;
    let result: number[] = [];
    if (len2 >= 1e-12) {
      const found: [number, number][] = [];
      for (const i of pointsNear(ax, ay, az, bx, by, bz)) {
        if (i === ia || i === ib) continue;
        const px = points[i * 3]!;
        const py = points[i * 3 + 1]!;
        const pz = points[i * 3 + 2]!;
        const t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / len2;
        if (t <= 1e-6 || t >= 1 - 1e-6) continue;
        const dx = ax + abx * t - px;
        const dy = ay + aby * t - py;
        const dz = az + abz * t - pz;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < TEE) found.push([t, i]);
      }
      result = found.sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    }
    edgeCache.set(key, result);
    return result;
  };
  // split each triangle along one edge at all the points on it (a fan to the opposite corner);
  // new edges rarely carry points, so a few passes finish the job
  for (let guard = 0; guard < 12; guard++) {
    const next: number[] = [];
    let split = false;
    for (let i = 0; i < tris.length; i += 3) {
      const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
      let done = false;
      for (let e = 0; e < 3 && !done; e++) {
        const a = t[e]!;
        const b = t[(e + 1) % 3]!;
        const c = t[(e + 2) % 3]!;
        const inner = onEdge(a, b);
        if (inner.length) {
          const chain = [a, ...inner, b];
          for (let k = 0; k + 1 < chain.length; k++) next.push(chain[k]!, chain[k + 1]!, c);
          done = true;
          split = true;
        }
      }
      if (!done) next.push(...t);
    }
    tris = next;
    if (!split) break;
  }

  // drop slivers (zero area)
  const kept: number[] = [];
  const normals: THREE.Vector3[] = [];
  for (let i = 0; i < tris.length; i += 3) {
    const a = P(tris[i]!);
    const n = P(tris[i + 1]!).sub(a).cross(P(tris[i + 2]!).sub(a));
    const area2 = n.length();
    if (area2 < SLIVER) continue;
    kept.push(tris[i]!, tris[i + 1]!, tris[i + 2]!);
    normals.push(n.divideScalar(area2));
  }

  // creases: edges whose two faces meet at more than the threshold angle
  const edgeFaces = new Map<number, number[]>();
  for (let f = 0; f < kept.length / 3; f++)
    for (let e = 0; e < 3; e++) {
      const a = kept[f * 3 + e]!;
      const b = kept[f * 3 + ((e + 1) % 3)]!;
      const k = a < b ? a * nPoints + b : b * nPoints + a;
      const list = edgeFaces.get(k);
      if (list) list.push(f);
      else edgeFaces.set(k, [f]);
    }
  const cosLimit = Math.cos(THREE.MathUtils.degToRad(creaseDeg));
  const edges: number[] = [];
  let openEdges = 0;
  for (const [k, faces] of edgeFaces) {
    if (faces.length !== 2) {
      openEdges++;
      continue;
    }
    if (normals[faces[0]!]!.dot(normals[faces[1]!]!) < cosLimit) {
      const a = Math.floor(k / nPoints);
      const b = k - a * nPoints;
      edges.push(...P(a).toArray(), ...P(b).toArray());
    }
  }
  return { positions: new Float32Array(points), index: new Uint32Array(kept), edges: new Float32Array(edges), openEdges, edgeCount: edgeFaces.size };
}

/** Volume of a closed triangle mesh (mm³), from signed tetrahedra. */
export function volumeOf(g: THREE.BufferGeometry): number {
  const pos = g.getAttribute('position');
  const index = g.getIndex();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  let v = 0;
  const count = index ? index.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const ia = index ? index.getX(i) : i;
    const ib = index ? index.getX(i + 1) : i + 1;
    const ic = index ? index.getX(i + 2) : i + 2;
    a.fromBufferAttribute(pos, ia);
    b.fromBufferAttribute(pos, ib);
    c.fromBufferAttribute(pos, ic);
    v += a.dot(b.clone().cross(c)) / 6;
  }
  return Math.abs(v);
}
