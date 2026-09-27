/** Geometry helpers used to build drawings and compute derived values (all mm / degrees). */

export const PI = Math.PI;
export const rad = (deg: number) => (deg * PI) / 180;
export const deg = (r: number) => (r * 180) / PI;
export const cosd = (d: number) => Math.cos(rad(d));
export const sind = (d: number) => Math.sin(rad(d));
export const tand = (d: number) => Math.tan(rad(d));
export const range = <T = number>(n: number, f: (i: number) => T = (i) => i as T): T[] =>
  Array.from({ length: n }, (_, i) => f(i));

/** Flat [x, y, x, y …] points along an arc from a0 to a1 degrees (either direction). */
export function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, n = 48): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n);
    out.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  return out;
}

/** Area of a closed polygon given as a flat point list (shoelace formula). */
export function polyArea(f: number[]): number {
  let s = 0;
  const n = f.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    s += f[2 * i]! * f[2 * j + 1]! - f[2 * j]! * f[2 * i + 1]!;
  }
  return Math.abs(s) / 2;
}

/**
 * Volume of a closed half-profile (x = radius ≥ 0, y = axial) revolved 360° about
 * the y axis, by Pappus' theorem: V = 2π · ∬ x dA.
 */
export function revolvedVolume(f: number[]): number {
  let m = 0;
  const n = f.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = f[2 * i]!,
      y0 = f[2 * i + 1]!,
      x1 = f[2 * j]!,
      y1 = f[2 * j + 1]!;
    const c = x0 * y1 - x1 * y0;
    m += (x0 + x1) * c;
  }
  return Math.abs((2 * PI * m) / 6);
}

/** Mirror a flat point list across the y axis, reversed so it can close a silhouette. */
export function mirrorX(f: number[]): number[] {
  const out: number[] = [];
  for (let i = f.length - 2; i >= 0; i -= 2) out.push(-f[i]!, f[i + 1]!);
  return out;
}

/** Offset a simple polygon by d (positive = outward for counter-clockwise polygons), mitred corners. */
export function offsetPolygon(f: number[], d: number): number[] {
  const n = f.length / 2;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n;
    const b = (i + 1) % n;
    const e1 = [f[2 * i]! - f[2 * a]!, f[2 * i + 1]! - f[2 * a + 1]!] as const;
    const e2 = [f[2 * b]! - f[2 * i]!, f[2 * b + 1]! - f[2 * i + 1]!] as const;
    const l1 = Math.hypot(e1[0], e1[1]);
    const l2 = Math.hypot(e2[0], e2[1]);
    const n1 = [e1[1] / l1, -e1[0] / l1];
    const n2 = [e2[1] / l2, -e2[0] / l2];
    const p = [f[2 * a]! + d * n1[0]!, f[2 * a + 1]! + d * n1[1]!];
    const q = [f[2 * i]! + d * n2[0]!, f[2 * i + 1]! + d * n2[1]!];
    const den = e1[0] * e2[1] - e1[1] * e2[0];
    const s = ((q[0]! - p[0]!) * e2[1] - (q[1]! - p[1]!) * e2[0]) / den;
    out.push(p[0]! + s * e1[0], p[1]! + s * e1[1]);
  }
  return out;
}

/** Area removed from a rectangle corner by a fillet of radius r. */
export const cornerLoss = (r: number) => r * r * (1 - PI / 4);

/** Area of an obround slot with centre distance c and width w. */
export const slotArea = (c: number, w: number) => c * w + PI * (w / 2) ** 2;

/** Regular hexagon area from across-flats size s. */
export const hexArea = (s: number) => (Math.sqrt(3) / 2) * s * s;

/** Circle area from diameter. */
export const circleArea = (dia: number) => (PI * dia * dia) / 4;

/** Area of an annulus from outer and inner diameters. */
export const annulusArea = (D: number, d: number) => (PI * (D * D - d * d)) / 4;

/** Area of a rectangle L × W with four corner radii r. */
export const rrArea = (L: number, W: number, r: number) => L * W - 4 * cornerLoss(r);

/** Volume of a conical frustum with end radii R and r and height h. */
export const frustumVolume = (R: number, r: number, h: number) => (PI * h * (R * R + R * r + r * r)) / 3;

/** Length of a helix of the given radius and pitch over n turns. */
export const helixLength = (radius: number, pitch: number, turns: number) => turns * Math.hypot(2 * PI * radius, pitch);

/** Volume removed by a 45° chamfer of leg c on the outside end edge of a cylinder of radius R (Pappus). */
export const outerChamferVolume = (R: number, c: number) => PI * c * c * (R - c / 3);

/** Volume removed by a 45° chamfer of leg c on the edge of a bore of radius r (Pappus). */
export const innerChamferVolume = (r: number, c: number) => PI * c * c * (r + c / 3);

/** Composite Simpson integration of f over [a, b] with n (even) intervals. */
export function simpson(f: (x: number) => number, a: number, b: number, n = 2000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (s * h) / 3;
}

/** Pitch diameter of a spur gear (metric module). */
export const pitchDiameter = (module: number, teeth: number) => module * teeth;

/** Round to n decimals for display-independent comparisons. */
export const roundTo = (v: number, n: number) => Math.round(v * 10 ** n) / 10 ** n;
