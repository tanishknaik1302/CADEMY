/**
 * Everything heavy about turning a model spec into a drawable part, in one function that runs
 * in a Web Worker (mesh.worker.ts), or on the main thread where workers are unavailable:
 * booleans, mesh clean-up, normals smoothed across curved faces but sharp at creases, and
 * centring on X and Z with the part standing on Y = 0.
 */
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildModel, cleanMeshBest } from '@/lib/model3d/build';
import type { ModelSpec } from '@/lib/model3d/spec';

export interface PartMesh {
  /** Triangles (not indexed), already centred. */
  positions: Float32Array;
  normals: Float32Array;
  /** Crease lines as point pairs, centred the same way. */
  edges: Float32Array;
  /** Size in mm before centring: x, y, z. */
  size: [number, number, number];
}

export function buildPartMesh(spec: ModelSpec): PartMesh {
  const clean = cleanMeshBest(buildModel(spec));
  const indexed = new THREE.BufferGeometry();
  indexed.setAttribute('position', new THREE.BufferAttribute(clean.positions, 3));
  indexed.setIndex(new THREE.BufferAttribute(clean.index, 1));
  // smooth across curved faces, sharp at creases
  const geometry = toCreasedNormals(indexed, THREE.MathUtils.degToRad(22));
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!.clone();
  const shift = new THREE.Vector3(-box.getCenter(new THREE.Vector3()).x, -box.min.y, -box.getCenter(new THREE.Vector3()).z);
  geometry.translate(shift.x, shift.y, shift.z);
  const edges = clean.edges.slice();
  for (let i = 0; i < edges.length; i += 3) {
    edges[i]! += shift.x;
    edges[i + 1]! += shift.y;
    edges[i + 2]! += shift.z;
  }
  const size = box.getSize(new THREE.Vector3());
  return {
    positions: geometry.getAttribute('position').array as Float32Array,
    normals: geometry.getAttribute('normal').array as Float32Array,
    edges,
    size: [size.x, size.y, size.z],
  };
}
