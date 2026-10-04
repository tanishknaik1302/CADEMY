import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildModel, cleanMeshBest } from './build';
import { jetModel } from './jet';

describe('jet model', () => {
  it('builds one closed solid of the expected size', () => {
    const g = buildModel(jetModel());
    const clean = cleanMeshBest(g);
    expect(clean.openEdges / clean.edgeCount, `${clean.openEdges} unmatched edges`).toBeLessThan(0.01);
    // three.js axes after the build: X along the fuselage, Y up, Z across the span
    const size = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute).getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(224, 0); // nose tip (112) to the tailplane tips (−112)
    expect(size.z).toBeCloseTo(148, 0); // wing tip to wing tip
    expect(size.y).toBeGreaterThan(40); // nacelle bottoms to fin tips
    expect(size.y).toBeLessThan(50);
  });
});
