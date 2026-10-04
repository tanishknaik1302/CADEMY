/**
 * 3D models of project parts, described the way they are modelled in Onshape: sketch
 * profiles on planes, extruded or revolved, adding or removing material. Coordinates are
 * Onshape's: millimetres, Z up; Top is the XY plane, Front the XZ plane (its normal points
 * to −Y, towards the viewer) and Right the YZ plane.
 *
 * Specs are plain JSON, built on the server from a project's dimension table
 * (src/curriculum/models) and drawn in the browser (build.ts). Each one is checked against
 * the volume the project itself expects (src/curriculum/models/models.test.ts).
 */

export type Vec3 = [number, number, number];

/** A sketch plane: its origin and its two in-plane axes. The normal is u × v. */
export interface SketchPlane {
  origin: Vec3;
  u: Vec3;
  v: Vec3;
}

export const TOP: SketchPlane = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] };
export const FRONT: SketchPlane = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] };
export const RIGHT: SketchPlane = { origin: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1] };

/** A closed loop in sketch coordinates: points [x0, y0, x1, y1, …] or an exact circle. */
export type Loop = { pts: number[] } | { circle: [number, number, number] };

export type Mode = 'add' | 'remove';

export type FeatureSpec =
  /** Region = outer loop minus holes, extruded along the plane normal from `from` to `to` (mm). */
  | { op: 'extrude'; mode: Mode; plane: SketchPlane; outer: Loop; holes: Loop[]; from: number; to: number }
  /**
   * Closed profile (x = radius ≥ 0, y = distance along the axis), revolved a full turn. The
   * profile is sketched on `plane` (default Front) and turns about that plane's v axis through
   * its origin: on Front, that is Z.
   */
  | { op: 'revolve'; mode: Mode; profile: Loop; plane?: SketchPlane };

export interface ModelSpec {
  features: FeatureSpec[];
  /** Shown under the model, e.g. "Shown before the edge fillets". */
  note?: string;
}

/* ───────────────────────────── authoring helpers ───────────────────────────── */

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Arc segments: about one every 3.75°, never fewer than 4. */
const segs = (sweepRad: number) => Math.max(4, Math.ceil((Math.abs(sweepRad) / (2 * Math.PI)) * 96));

/** Draws a closed outline from lines and arcs. Points are rounded to 0.001 mm. */
export class Outline {
  private pts: number[] = [];
  private x = 0;
  private y = 0;

  constructor(x: number, y: number) {
    this.move(x, y);
  }

  private move(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.pts.push(r3(x), r3(y));
  }

  /** Straight line to (x, y). */
  to(x: number, y: number) {
    this.move(x, y);
    return this;
  }

  /** Line by (dx, dy). */
  by(dx: number, dy: number) {
    return this.to(this.x + dx, this.y + dy);
  }

  /** Arc about (cx, cy) from the current point to the angle `toDeg` (radius from the current point). */
  arcTo(cx: number, cy: number, toDeg: number, ccw = true) {
    const r = Math.hypot(this.x - cx, this.y - cy);
    const a0 = Math.atan2(this.y - cy, this.x - cx);
    let a1 = (toDeg * Math.PI) / 180;
    // the sweep goes the chosen way round, never more than a full turn
    if (ccw) {
      while (a1 <= a0 + 1e-9) a1 += 2 * Math.PI;
      while (a1 - a0 > 2 * Math.PI + 1e-9) a1 -= 2 * Math.PI;
    } else {
      while (a1 >= a0 - 1e-9) a1 -= 2 * Math.PI;
      while (a0 - a1 > 2 * Math.PI + 1e-9) a1 += 2 * Math.PI;
    }
    const n = segs(a1 - a0);
    for (let i = 1; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      this.move(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    return this;
  }

  loop(): Loop {
    // drop a repeated closing point
    const p = this.pts;
    if (p.length >= 4 && Math.abs(p[0]! - p[p.length - 2]!) < 1e-6 && Math.abs(p[1]! - p[p.length - 1]!) < 1e-6) p.splice(-2, 2);
    return { pts: [...p] };
  }
}

export const circle = (cx: number, cy: number, r: number): Loop => ({ circle: [r3(cx), r3(cy), r3(r)] });

export const rect = (x: number, y: number, w: number, h: number): Loop => new Outline(x, y).by(w, 0).by(0, h).by(-w, 0).loop();

/** Rectangle with all four corners rounded to radius r. */
export function roundedRect(x: number, y: number, w: number, h: number, r: number): Loop {
  if (r <= 0) return rect(x, y, w, h);
  return new Outline(x + r, y)
    .to(x + w - r, y)
    .arcTo(x + w - r, y + r, 0)
    .to(x + w, y + h - r)
    .arcTo(x + w - r, y + h - r, 90)
    .to(x + r, y + h)
    .arcTo(x + r, y + h - r, 180)
    .to(x, y + r)
    .arcTo(x + r, y + r, 270)
    .loop();
}

/** Straight slot (stadium) between two centre points, radius r. */
export function slot(x1: number, y1: number, x2: number, y2: number, r: number): Loop {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a) * r;
  const ny = Math.cos(a) * r;
  const deg = (a * 180) / Math.PI;
  return new Outline(x1 - nx, y1 - ny)
    .to(x2 - nx, y2 - ny)
    .arcTo(x2, y2, deg + 90)
    .to(x1 + nx, y1 + ny)
    .arcTo(x1, y1, deg + 270)
    .loop();
}

/** Regular polygon with circumradius R; the first corner at `rotDeg`. */
export function polygon(n: number, cx: number, cy: number, R: number, rotDeg = 0): Loop {
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((rotDeg + (360 * i) / n) * Math.PI) / 180;
    pts.push(r3(cx + R * Math.cos(a)), r3(cy + R * Math.sin(a)));
  }
  return { pts };
}

/** Ellipse with semi-axes rx (along x) and ry (along y). */
export function ellipse(cx: number, cy: number, rx: number, ry: number): Loop {
  const pts: number[] = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    pts.push(r3(cx + rx * Math.cos(a)), r3(cy + ry * Math.sin(a)));
  }
  return { pts };
}

/** Polygon from corner points [x0, y0, x1, y1, …]. */
export const poly = (pts: number[]): Loop => ({ pts: pts.map(r3) });

/** A plane parallel to `p`, moved `d` mm along its normal. */
export function offsetPlane(p: SketchPlane, d: number): SketchPlane {
  const [ux, uy, uz] = p.u;
  const [vx, vy, vz] = p.v;
  const n: Vec3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  return { ...p, origin: [p.origin[0] + n[0] * d, p.origin[1] + n[1] * d, p.origin[2] + n[2] * d] };
}

export const extrude = (plane: SketchPlane, outer: Loop, holes: Loop[], from: number, to: number, mode: Mode = 'add'): FeatureSpec => ({
  op: 'extrude',
  mode,
  plane,
  outer,
  holes,
  from: r3(from),
  to: r3(to),
});

/** Extrude Remove, through `from`…`to` along the plane normal. */
export const cut = (plane: SketchPlane, outer: Loop, from: number, to: number): FeatureSpec => extrude(plane, outer, [], from, to, 'remove');

export const revolve = (profile: Loop, mode: Mode = 'add', plane?: SketchPlane): FeatureSpec => (plane ? { op: 'revolve', mode, profile, plane } : { op: 'revolve', mode, profile });

/**
 * A sketch plane for revolving about any axis: the axis passes through `origin` along `axis`,
 * and the profile's radius is measured along `radial` (both unit vectors, at right angles).
 */
export const axisPlane = (origin: Vec3, axis: Vec3, radial: Vec3): SketchPlane => ({ origin, u: radial, v: axis });
