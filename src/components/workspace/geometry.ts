import * as THREE from 'three';

/*
 * Geometry for the workspace parts, built the way a CAD model is: a 2D profile extruded.
 * Coordinates: the scene is three.js (Y up). A profile drawn in X/Y as if sketched on
 * Onshape's Top plane is laid flat with `flat()`, so Onshape X → three X, Onshape Y →
 * three −Z and the extrude direction (Onshape +Z) → three +Y. Units are millimetres.
 */

const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);

const extrude = (shape: THREE.Shape, depth: number, curveSegments = 48) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });

function circle(r: number, cx = 0, cy = 0, hole = false) {
  const p = hole ? new THREE.Path() : new THREE.Shape();
  p.absarc(cx, cy, r, 0, Math.PI * 2, hole);
  return p;
}

/** P-001 Keychain Tag: a len × wid rectangle from the origin with a hole, as the project specifies. */
export const TAG = { len: 50, wid: 20, hole: 5, hx: 6, hy: 10 } as const;

export function tagProfile(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(TAG.len, 0);
  s.lineTo(TAG.len, TAG.wid);
  s.lineTo(0, TAG.wid);
  s.closePath();
  s.holes.push(circle(TAG.hole / 2, TAG.hx, TAG.hy, true) as THREE.Path);
  return s;
}

export function tagGeometry(thickness: number) {
  return flat(extrude(tagProfile(), thickness, 40));
}

/** The sketch region of the tag (rectangle minus hole), flat on the Top plane. */
export function tagRegionGeometry() {
  return flat(new THREE.ShapeGeometry(tagProfile(), 40));
}

/** Learn: a staircase of five steps, one per curriculum level, rising away from the viewer. */
export const STAIRS = { steps: 5, run: 10, rise: 6, width: 36 } as const;

export function stairsGeometry() {
  const { steps, run, rise, width } = STAIRS;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  for (let i = 0; i < steps; i++) {
    s.lineTo(i * run, (i + 1) * rise);
    s.lineTo((i + 1) * run, (i + 1) * rise);
  }
  s.lineTo(steps * run, 0);
  s.closePath();
  // the profile is the side view (depth, height); extrude it across the width, then turn it
  // so depth runs away from the viewer (−Z) and width along X
  return extrude(s, width).rotateY(Math.PI / 2);
}

/** Practice: a flange (disc with a bore and a six-hole bolt circle) and its hub. */
export const FLANGE = { r: 30, t: 6, bore: 8, holes: 6, holeR: 3, pcd: 21, hubR: 14, hubH: 10 } as const;

export function flangeDiscGeometry() {
  const { r, t, bore, holes, holeR, pcd } = FLANGE;
  const s = circle(r) as THREE.Shape;
  s.holes.push(circle(bore, 0, 0, true) as THREE.Path);
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * Math.PI * 2 + Math.PI / 6;
    s.holes.push(circle(holeR, Math.cos(a) * pcd, Math.sin(a) * pcd, true) as THREE.Path);
  }
  return flat(extrude(s, t, 64));
}

export function flangeHubGeometry() {
  const { t, bore, hubR, hubH } = FLANGE;
  const s = circle(hubR) as THREE.Shape;
  s.holes.push(circle(bore, 0, 0, true) as THREE.Path);
  return flat(extrude(s, hubH, 64)).translate(0, t, 0);
}

/** Progress: a base plate with one bar per level; bar height follows the share completed. */
export const BARS = { count: 5, w: 8, gap: 4, base: 4, min: 3, max: 36, margin: 4, depth: 8 } as const;

export const barsBaseWidth = BARS.margin * 2 + BARS.count * BARS.w + (BARS.count - 1) * BARS.gap;
export const barsBaseDepth = BARS.depth + BARS.margin * 2;

export function barX(i: number) {
  return BARS.margin + i * (BARS.w + BARS.gap) + BARS.w / 2;
}

/** My work: a drawing sheet (landscape, ISO A proportions) leaning on a foot. */
export const SHEET = { w: 56, h: 40, t: 1.4, tilt: (16 * Math.PI) / 180 } as const;

/**
 * The lines printed on the sheet, as segment pairs in sheet coordinates (x right, y up,
 * origin at the sheet centre): a border, a title block, and two views of a plate with a hole.
 */
export function sheetLines(): number[] {
  const { w, h } = SHEET;
  const seg: number[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number) => seg.push(x1, y1, 0, x2, y2, 0);
  const rect = (x: number, y: number, rw: number, rh: number) => {
    line(x, y, x + rw, y);
    line(x + rw, y, x + rw, y + rh);
    line(x + rw, y + rh, x, y + rh);
    line(x, y + rh, x, y);
  };
  const ring = (cx: number, cy: number, r: number, n = 28) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      line(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    }
  };
  const m = 2.2;
  rect(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m);
  // title block, bottom right
  rect(w / 2 - m - 18, -h / 2 + m, 18, 7);
  line(w / 2 - m - 18, -h / 2 + m + 3.5, w / 2 - m, -h / 2 + m + 3.5);
  // top view of a plate with a hole, and the front view under it
  rect(-19, 1, 24, 11);
  ring(-14, 6.5, 2.2);
  rect(-19, -7, 24, 3);
  return seg;
}
