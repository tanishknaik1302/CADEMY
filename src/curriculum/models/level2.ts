/** Level 2 part models. Coordinates and planes as in Onshape (lib/model3d/spec.ts). */
import { FRONT, Outline, RIGHT, TOP, circle, cut, extrude, offsetPlane, poly, polygon, rect, revolve, roundedRect, slot } from '@/lib/model3d/spec';
import type { ModelBuilder } from './index';

export const level2Models: Record<string, ModelBuilder> = {
  /* P-031: rounded box, hollowed above the floor, with the divider standing short of the rim */
  'parametric-box': (d) => {
    const [L, W, H, t, cr] = [d('L'), d('W'), d('H'), d('t'), d('cr')];
    const [iL, iW, x] = [L - 2 * t, W - 2 * t, -L / 2 + d('divx')];
    // the divider reaches 1 mm into the walls and floor it joins, so no faces coincide
    return {
      features: [
        extrude(TOP, roundedRect(-L / 2, -W / 2, L, W, cr), [], 0, H),
        cut(TOP, roundedRect(-iL / 2, -iW / 2, iL, iW, cr - t), t, H + 1),
        extrude(TOP, rect(x - t / 2, -iW / 2 - 1, t, iW + 2), [], t - 1, H - d('drop')),
      ],
    };
  },

  /* P-032: bar on Front with the round-bottomed slots cut down from the top edge */
  'cable-comb': (d) => {
    const [len, h, r, depth] = [d('len'), d('h'), d('sw') / 2, d('sd')];
    const features = [extrude(FRONT, rect(0, 0, len, h), [], 0, d('tb'))];
    for (let i = 0; i < d('n'); i++) {
      const x = d('edge') + i * d('pitch');
      features.push(cut(FRONT, slot(x, h - depth + r, x, h + r + 1, r), -1, d('tb') + 1));
    }
    return { features };
  },

  /* P-033: the M6 configuration */
  'washer-family': (d) => ({
    features: [extrude(TOP, circle(0, 0, d('m6d2') / 2), [circle(0, 0, d('m6d1') / 2)], 0, d('m6h'))],
    note: 'Configuration M6',
  }),

  /* P-034: hexagon bar (flats on X), before the hole */
  'standoff-config': (d) => ({
    features: [extrude(TOP, polygon(6, 0, 0, d('af') / Math.sqrt(3), 30), [], 0, d('len'))],
    note: 'Shown before the hole',
  }),

  /* P-035: base block after the thickness change, with the pocket cut from its top face */
  'choose-the-parent': (d) => ({
    features: [extrude(TOP, rect(0, 0, d('bl'), d('bw')), [], 0, d('bt2')), cut(TOP, rect(d('px'), d('py'), d('pl'), d('pw')), d('bt2') - d('pd'), d('bt2') + 1)],
  }),

  /* P-036: size 10, without the set screw */
  'shaft-collar-family': (d) => ({
    features: [extrude(FRONT, circle(0, 0, d('D10') / 2), [circle(0, 0, d('d10') / 2)], -d('w10') / 2, d('w10') / 2)],
    note: 'Size 10, without the set screw',
  }),

  /* P-037: L profile on Front, the gusset rib on the mid plane, two holes in each leg */
  'ribbed-bracket': (d) => {
    const [A, B, t, W, c, r] = [d('A'), d('B'), d('t'), d('W'), d('c'), d('hd') / 2];
    // the rib's straight edges sit 1 mm inside the L so it joins without coincident faces
    const rib = poly([t - 1, t + c + 1, t + c + 1, t - 1, t - 1, t - 1]);
    return {
      features: [
        extrude(FRONT, poly([0, 0, A, 0, A, t, t, t, t, B, 0, B]), [], -W / 2, W / 2),
        extrude(FRONT, rib, [], -d('rt') / 2, d('rt') / 2),
        cut(TOP, circle(d('hx'), d('hy'), r), -1, t + 1),
        cut(TOP, circle(d('hx'), -d('hy'), r), -1, t + 1),
        cut(RIGHT, circle(d('hy'), d('hz'), r), -1, t + 1),
        cut(RIGHT, circle(-d('hy'), d('hz'), r), -1, t + 1),
      ],
    };
  },

  /* P-041: shank with the end chamfer revolved, hexagon head extruded on top */
  'hex-bolt': (d) => {
    const [s, k, r, l, c] = [d('s'), d('k'), d('dd') / 2, d('l'), d('c')];
    return {
      features: [
        revolve(poly([0, 0, r - c, 0, r, c, r, l + 1, 0, l + 1])),
        extrude(TOP, polygon(6, 0, 0, s / Math.sqrt(3), 30), [], l, l + k),
      ],
    };
  },

  /* P-042: spout and cone revolved as one solid, before the shell */
  'lofted-funnel': (d) => {
    const [R, r, hc, hs] = [d('D1') / 2, d('D2') / 2, d('hc'), d('hs')];
    return { features: [revolve(poly([0, 0, r, 0, r, hs, R, hs + hc, 0, hs + hc]))], note: 'Shown before the shell' };
  },

  /* P-044: rounded plate with five full-round ribs swept across it */
  'soap-dish': (d) => {
    const [pl, pw, pt, n, rw, rh, rp, rl] = [d('pl'), d('pw'), d('pt'), d('n'), d('rw'), d('rh'), d('rp'), d('rl')];
    const features = [extrude(TOP, roundedRect(-pl / 2, -pw / 2, pl, pw, d('pr')), [], 0, pt)];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * rp;
      const top = pt + rh - rw / 2;
      // each rib starts 1 mm inside the plate so it joins without coincident faces
      const section = new Outline(x - rw / 2, pt - 1).to(x + rw / 2, pt - 1).to(x + rw / 2, top).arcTo(x, top, 180).loop();
      features.push(extrude(FRONT, section, [], -rl / 2, rl / 2));
    }
    return { features };
  },

  /* P-045: the base only: the lower part of the shelled box, below the split */
  'split-enclosure': (d) => {
    const [L, W, t, cr, hs] = [d('L'), d('W'), d('t'), d('cr'), d('hs')];
    return {
      features: [extrude(TOP, roundedRect(-L / 2, -W / 2, L, W, cr), [], 0, hs), cut(TOP, roundedRect(-L / 2 + t, -W / 2 + t, L - 2 * t, W - 2 * t, cr - t), t, hs + 1)],
      note: 'The base only',
    };
  },

  /* P-046: main run on Right, branch on Top, then both bores */
  'pipe-tee': (d) => {
    const [R, ri, Lm, Lb] = [d('D') / 2, d('di') / 2, d('Lm'), d('Lb')];
    return {
      features: [
        extrude(RIGHT, circle(0, 0, R), [], -Lm / 2, Lm / 2),
        extrude(TOP, circle(0, 0, R), [], 0, Lb),
        cut(RIGHT, circle(0, 0, ri), -Lm / 2 - 1, Lm / 2 + 1),
        cut(TOP, circle(0, 0, ri), 0, Lb + 1),
      ],
    };
  },

  /* P-048: the original wheel: rim, hub and axle hole on Right */
  'transform-wheels': (d) => {
    const [wt, hl] = [d('wt'), d('hl')];
    return {
      features: [
        extrude(RIGHT, circle(0, 0, d('wd') / 2), [], -wt / 2, wt / 2),
        extrude(RIGHT, circle(0, 0, d('hd') / 2), [], -hl / 2, hl / 2),
        cut(RIGHT, circle(0, 0, d('ad') / 2), -hl / 2 - 1, hl / 2 + 1),
      ],
      note: 'The original wheel',
    };
  },

  /* P-049: the leaf only: plate and knuckle section on Front, the pin hole with its clearance */
  'derived-hinge': (d) => {
    const [lh, t, kr] = [d('lh'), d('lt'), d('kd') / 2];
    const a = Math.asin(t / 2 / kr);
    const deg = (a * 180) / Math.PI;
    const section = new Outline(kr * Math.cos(a), t / 2)
      .arcTo(0, 0, 360 - deg)
      .to(lh, -t / 2)
      .to(lh, t / 2)
      .loop();
    return { features: [extrude(FRONT, section, [circle(0, 0, d('hd') / 2)], 0, d('lw'))], note: 'The leaf only' };
  },

  /* P-050: square plate on Front with the pilot bore and the four screw holes */
  'motor-plate-connectors': (d) => {
    const [s, p, r] = [d('s'), d('hs') / 2, d('hd') / 2];
    const holes = [circle(0, 0, d('pilot') / 2), circle(p, p, r), circle(-p, p, r), circle(p, -p, r), circle(-p, -p, r)];
    return { features: [extrude(FRONT, rect(-s / 2, -s / 2, s, s), holes, 0, d('t'))] };
  },

  /* P-051: stepped profile with the end chamfers revolved (shown upright), then the keyway */
  'stepped-shaft': (d) => {
    const [r1, r2, r3, c] = [d('d1') / 2, d('d2') / 2, d('d3') / 2, d('c')];
    const [z1, z2] = [d('l1'), d('l1') + d('l2')];
    const L = z2 + d('l3');
    const profile = poly([0, 0, r1 - c, 0, r1, c, r1, z1, r2, z1, r2, z2, r3, z2, r3, L - c, r3 - c, L, 0, L]);
    const kz = L - d('kx') - d('kl');
    return {
      features: [revolve(profile), extrude(FRONT, rect(-d('kw') / 2, kz, d('kw'), d('kl')), [], -r3 - 1, -(r3 - d('kd')), 'remove')],
      note: 'Shown standing on end',
    };
  },

  /* P-052: one revolve: the body with the 5 mm and 8 mm bores, before the tapped holes */
  'shaft-coupler': (d) => {
    const [R, Lc, b1, b2] = [d('D') / 2, d('Lc'), d('b1') / 2, d('b2') / 2];
    return { features: [revolve(poly([b1, 0, R, 0, R, Lc, b2, Lc, b2, Lc / 2, b1, Lc / 2]))], note: 'Shown before the tapped holes' };
  },

  /* P-053: L profile on Front; the motor face holes from Right, the slots from Top */
  'nema17-bracket': (d) => {
    const [W, bd, t, H, zc, p, r] = [d('W'), d('bd'), d('t'), d('H'), d('zc'), d('hs') / 2, d('hd') / 2];
    const [sx, sy, sr, sc] = [d('sx'), d('sy'), d('sw') / 2, d('sc') / 2];
    return {
      features: [
        extrude(FRONT, poly([0, 0, bd, 0, bd, t, t, t, t, H, 0, H]), [], -W / 2, W / 2),
        cut(RIGHT, circle(0, zc, d('pilot') / 2), -1, t + 1),
        ...[[p, p], [-p, p], [p, -p], [-p, -p]].map(([y, z]) => cut(RIGHT, circle(y!, zc + z!, r), -1, t + 1)),
        cut(TOP, slot(sx - sc, sy, sx + sc, sy, sr), -1, t + 1),
        cut(TOP, slot(sx - sc, -sy, sx + sc, -sy, sr), -1, t + 1),
      ],
    };
  },

  /* P-054: base and round-topped housing on Front, the bearing seat and shaft hole, two mounting holes */
  'pillow-block': (d) => {
    const [wb, hb, wh, zc, dep] = [d('wb'), d('hb'), d('wh'), d('zc'), d('dep')];
    const profile = new Outline(-wb / 2, 0)
      .to(wb / 2, 0)
      .to(wb / 2, hb)
      .to(wh / 2, hb)
      .to(wh / 2, zc)
      .arcTo(0, zc, 180)
      .to(-wh / 2, hb)
      .to(-wb / 2, hb)
      .loop();
    return {
      features: [
        extrude(FRONT, profile, [], -dep, 0),
        cut(FRONT, circle(0, zc, d('bo') / 2), -d('bw'), 1),
        cut(FRONT, circle(0, zc, d('sh') / 2), -dep - 1, 1),
        cut(TOP, circle(d('mx'), dep / 2, d('mh') / 2), -1, hb + 1),
        cut(TOP, circle(-d('mx'), dep / 2, d('mh') / 2), -1, hb + 1),
      ],
    };
  },

  /* P-055: offset disc, the hub on top, the bore through both; before the tapped hole */
  'eccentric-cam': (d) => {
    const [t, hh] = [d('t'), d('hh')];
    return {
      features: [
        extrude(TOP, circle(d('e'), 0, d('D') / 2), [], 0, t),
        extrude(TOP, circle(0, 0, d('hd') / 2), [], t - 1, t + hh),
        cut(TOP, circle(0, 0, d('bd') / 2), -1, t + hh + 1),
      ],
      note: 'Shown before the tapped hole',
    };
  },

  /* P-056: shelled base with four bosses rising from the floor, each with its pilot hole */
  'enclosure-bosses': (d) => {
    const [L, W, H, cr, t, bx, by] = [d('L'), d('W'), d('H'), d('cr'), d('t'), d('bx'), d('by')];
    const top = t + d('bh');
    const corners = [[bx, by], [-bx, by], [bx, -by], [-bx, -by]] as const;
    return {
      features: [
        extrude(TOP, roundedRect(-L / 2, -W / 2, L, W, cr), [], 0, H),
        cut(TOP, roundedRect(-L / 2 + t, -W / 2 + t, L - 2 * t, W - 2 * t, cr - t), t, H + 1),
        // bosses start 1 mm inside the floor so they join without coincident faces
        ...corners.map(([x, y]) => extrude(offsetPlane(TOP, t - 1), circle(x, y, d('bd') / 2), [], 0, top - t + 1)),
        ...corners.map(([x, y]) => cut(TOP, circle(x, y, d('pd') / 2), top - d('pdep'), top + 1)),
      ],
    };
  },

  /* P-057: the repaired block: two through holes and the pocket */
  'repair-deleted-parents': (d) => {
    const [L, W, H] = [d('L'), d('W'), d('H')];
    const x = L / 2 - d('hx');
    return {
      features: [
        extrude(TOP, rect(-L / 2, -W / 2, L, W), [circle(-x, 0, d('hd') / 2), circle(x, 0, d('hd') / 2)], 0, H),
        cut(TOP, rect(-d('pl') / 2, -d('pw') / 2, d('pl'), d('pw')), H - d('pd'), H + 1),
      ],
    };
  },
};
