/**
 * The jet from the CADEMY logo as a 3D model, for the sign-in and sign-up pages: a twin-engine
 * fighter with a long nose, bubble canopy, swept wings with clipped tips, twin fins and swept
 * tailplanes. Built from the same features as the course parts (revolves and extrudes joined by
 * booleans), so it has the same CAD look. A stylised shape, not a scale model of a real aircraft.
 *
 * Onshape axes: X along the fuselage (nose at +X), Y across the span, Z up. Millimetres.
 */
import { FRONT, TOP, axisPlane, extrude, offsetPlane, poly, revolve, type ModelSpec } from './spec';

/** A planform given for the right side (y ≥ 0), mirrored to the left, as one closed outline. */
function mirrored(half: [number, number][]): number[] {
  const right = half.flatMap(([x, y]) => [x, y]);
  const left = [...half].reverse().flatMap(([x, y]) => [x, -y]);
  return [...right, ...left];
}

/**
 * A revolve profile (radius, position pairs) turned anticlockwise, as revolves need: the other
 * way round, the solid comes out inside out.
 */
function profile(pts: number[]) {
  let area = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i + 2) % pts.length;
    area += pts[i]! * pts[j + 1]! - pts[j]! * pts[i + 1]!;
  }
  if (area >= 0) return poly(pts);
  const out: number[] = [];
  for (let i = pts.length - 2; i >= 0; i -= 2) out.push(pts[i]!, pts[i + 1]!);
  return poly(out);
}

/** A half-ellipse profile for a revolve: radius r, from a0 to a1 along the axis. */
function bubble(a0: number, a1: number, r: number, n = 14): number[] {
  const pts: number[] = [];
  const mid = (a0 + a1) / 2;
  const half = (a1 - a0) / 2;
  for (let i = 0; i <= n; i++) {
    const a = a1 - ((a1 - a0) * i) / n;
    const t = (a - mid) / half;
    pts.push(r * Math.sqrt(Math.max(0, 1 - t * t)), a);
  }
  return pts;
}

const X: [number, number, number] = [1, 0, 0];
const UP: [number, number, number] = [0, 0, 1];

export function jetModel(): ModelSpec {
  // fuselage: a revolve along X, from the nose tip to the tail cone (radius, position)
  const fuselage = revolve(
    profile([0, 112, 2.2, 104, 4.6, 92, 7, 78, 9, 60, 10, 40, 10, -60, 8.5, -88, 5, -104, 0, -106]),
    'add',
    axisPlane([0, 0, 0], X, UP),
  );
  // canopy: a bubble on an axis above the fuselage, partly sunk into it
  const canopy = revolve(profile(bubble(38, 74, 4.6)), 'add', axisPlane([0, 0, 7.2], X, UP));
  // engine nacelles: either side and a little below the centre line, open intakes and nozzles
  const nacelle = (y: number) => [
    revolve(profile([0, 34, 7.5, 34, 7.5, -100, 6.4, -110, 0, -110]), 'add', axisPlane([0, y, -3], X, UP)),
    revolve(profile([0, 35, 5.6, 35, 5.6, 24, 0, 24]), 'remove', axisPlane([0, y, -3], X, UP)),
    revolve(profile([0, -104, 4.8, -104, 4.8, -111, 0, -111]), 'remove', axisPlane([0, y, -3], X, UP)),
  ];
  // wings with the leading-edge extensions blending into the nose, clipped tips
  const wing = extrude(
    TOP,
    poly(
      mirrored([
        [64, 7],
        [34, 17],
        [10, 26],
        [-36, 74],
        [-54, 74],
        [-58, 30],
        [-70, 18],
        [-70, 7],
      ]),
    ),
    [],
    -1.3,
    1.3,
  );
  // tailplanes: swept, a little below the wing
  const tailplane = extrude(
    TOP,
    poly(
      mirrored([
        [-80, 14],
        [-101, 46],
        [-112, 46],
        [-111, 14],
      ]),
    ),
    [],
    -2.6,
    -0.8,
  );
  // twin fins above the nacelles: planform on a plane parallel to Front, 1.8 mm thick
  const fin = (y: number) => extrude(offsetPlane(FRONT, -y), poly([-58, 3, -90, 35, -103, 35, -101, 3]), [], -0.9, 0.9);

  return {
    features: [fuselage, ...nacelle(14), ...nacelle(-14), wing, tailplane, fin(15), fin(-15), canopy],
  };
}
