/** Level 3, 4 and 5 part models. Coordinates and planes as in Onshape (lib/model3d/spec.ts). */
import { FRONT, Outline, TOP, circle, cut, extrude, poly, rect, revolve, roundedRect, slot } from '@/lib/model3d/spec';
import type { ModelBuilder } from './index';

export const level3to5Models: Record<string, ModelBuilder> = {
  /* P-063: quarter-circle strip on Top with the six pegs under it */
  'garden-edging': (d) => {
    const [R, st, sh, n] = [d('R'), d('st'), d('sh'), d('n')];
    const sweep = d('sweepAng');
    const [ri, ro] = [R - st / 2, R + st / 2];
    const strip = new Outline(ri, 0).to(ro, 0).arcTo(0, 0, sweep).to(ri * Math.cos((sweep * Math.PI) / 180), ri * Math.sin((sweep * Math.PI) / 180)).arcTo(0, 0, 0, false).loop();
    const pegs = Array.from({ length: n }, (_, i) => {
      const a = ((sweep * i) / (n - 1)) * (Math.PI / 180);
      return extrude(TOP, circle(R * Math.cos(a), R * Math.sin(a), d('pd') / 2), [], -d('pl'), 0);
    });
    return { features: [extrude(TOP, strip, [], 0, sh), ...pegs] };
  },

  /* P-067: spherical shell segment: inner and outer arcs about one centre, revolved */
  'surface-bowl': (d) => {
    const [R, t, cap] = [d('R'), d('t'), d('cap')];
    // the rim lies on the ray at the cap angle from the bottom of the sphere
    const rimDeg = 270 + cap;
    const profile = new Outline(0, -t)
      .arcTo(0, R, rimDeg)
      .to(R * Math.cos((rimDeg * Math.PI) / 180), R + R * Math.sin((rimDeg * Math.PI) / 180))
      .arcTo(0, R, 270, false)
      .loop();
    return { features: [revolve(profile)] };
  },

  /* P-069: the block the repaired surfaces enclose */
  'fill-and-enclose': (d) => ({
    features: [extrude(TOP, roundedRect(-d('L') / 2, -d('W') / 2, d('L'), d('W'), d('r')), [], 0, d('H'))],
  }),

  /* P-073: the upper half: block above the split line on Front, the tube cut out, two bolt holes */
  'layout-clamp': (d) => {
    const [bw, bh, dep, gap, bx] = [d('bw'), d('bh'), d('dep'), d('gap'), d('bx')];
    const y0 = gap / 2;
    return {
      features: [
        extrude(FRONT, rect(-bw / 2, y0, bw, bh / 2 - y0), [], -dep / 2, dep / 2),
        cut(FRONT, circle(0, 0, d('tube') / 2), -dep / 2 - 1, dep / 2 + 1),
        cut(TOP, circle(-bx, 0, d('hd') / 2), y0 - 1, bh / 2 + 1),
        cut(TOP, circle(bx, 0, d('hd') / 2), y0 - 1, bh / 2 + 1),
      ],
      note: 'The upper half only',
    };
  },

  /* P-074: the lid: plate on top, plug below sized to the box opening less the clearance */
  'in-context-lid': (d) => {
    const [L, W, wall, t, plug, cl] = [d('L'), d('W'), d('wall'), d('t'), d('plug'), d('cl')];
    const [pL, pW] = [L - 2 * wall - 2 * cl, W - 2 * wall - 2 * cl];
    return {
      features: [extrude(TOP, rect(-L / 2, -W / 2, L, W), [], plug, plug + t), extrude(TOP, rect(-pL / 2, -pW / 2, pL, pW), [], 0, plug + 1)],
      note: 'The lid only',
    };
  },

  /* P-091: baseline plate with corner holes, the centred boss, the bore through both */
  'robust-rebuild': (d) => {
    const [L, W, t, e, bh] = [d('L'), d('W'), d('t'), d('e'), d('bh')];
    const [x, y] = [L / 2 - e, W / 2 - e];
    const holes = [circle(-x, -y, d('hd') / 2), circle(x, -y, d('hd') / 2), circle(-x, y, d('hd') / 2), circle(x, y, d('hd') / 2)];
    return {
      features: [
        extrude(TOP, rect(-L / 2, -W / 2, L, W), holes, 0, t),
        extrude(TOP, circle(0, 0, d('D') / 2), [], t - 1, t + bh),
        cut(TOP, circle(0, 0, d('bore') / 2), -1, t + bh + 1),
      ],
      note: 'Baseline, before the change requests',
    };
  },

  /* P-092: the leaf before the change: holes on the centre line at half a spacing from each end */
  'change-request-hinge': (d) => {
    const [w, h, n] = [d('w'), d('h'), d('n')];
    const s = w / n;
    const holes = Array.from({ length: n }, (_, i) => circle(-w / 2 + s / 2 + i * s, 0, d('hd') / 2));
    return { features: [extrude(TOP, rect(-w / 2, -h / 2, w, h), holes, 0, d('t'))], note: 'Before the change' };
  },

  /* P-096: the repaired sketch: plate with the centred slot */
  'debug-overdefined': (d) => {
    const [L, W, sl, r] = [d('L'), d('W'), d('sl'), d('sw') / 2];
    return { features: [extrude(TOP, rect(0, 0, L, W), [slot(d('sx') - sl / 2, W / 2, d('sx') + sl / 2, W / 2, r)], 0, d('t'))] };
  },

  /* P-097: after reordering: base, boss, then the hole through both */
  'debug-feature-order': (d) => {
    const [L, W, H, bh] = [d('L'), d('W'), d('H'), d('bh')];
    return {
      features: [
        extrude(TOP, rect(-L / 2, -W / 2, L, W), [], 0, H),
        extrude(TOP, circle(0, 0, d('bd') / 2), [], H - 1, H + bh),
        cut(TOP, circle(0, 0, d('hd') / 2), -1, H + bh + 1),
      ],
    };
  },

  /* P-100: the closed outline with its corner chamfer, extruded */
  'debug-open-profile': (d) => {
    const [L, W, ch] = [d('L'), d('W'), d('ch')];
    return { features: [extrude(TOP, poly([0, 0, L, 0, L, W - ch, L - ch, W, 0, W]), [], 0, d('t'))] };
  },

  /* P-102: the bent part: two legs and the bend (inside radius R) on Front, extruded the width */
  'sheet-l-bracket': (d) => {
    const [a, b, W, T, R] = [d('a'), d('b'), d('W'), d('T'), d('R')];
    const profile = new Outline(0, a)
      .to(0, R)
      .arcTo(R, R, 270)
      .to(b, 0)
      .to(b, -T)
      .to(R, -T)
      .arcTo(R, R, 180, false)
      .to(-T, a)
      .loop();
    return { features: [extrude(FRONT, profile, [], -W / 2, W / 2)] };
  },

  /* P-103: U section with both bends on Front, extruded the length */
  'sheet-u-channel': (d) => {
    const [B, H, Lc, T, R] = [d('B'), d('H'), d('Lc'), d('T'), d('R')];
    const r = R + T; // outside radius; bend centres sit at (r, r) and (B − r, r)
    const profile = new Outline(0, H)
      .to(0, r)
      .arcTo(r, r, 270)
      .to(B - r, 0)
      .arcTo(B - r, r, 360)
      .to(B, H)
      .to(B - T, H)
      .to(B - T, r)
      .arcTo(B - r, r, 270, false)
      .to(r, T)
      .arcTo(r, r, 180, false)
      .to(T, H)
      .loop();
    return { features: [extrude(FRONT, profile, [], -Lc / 2, Lc / 2)] };
  },

  /* P-106: Z section (web, a flange up, a flange down) on Front, extruded the width */
  'sheet-z-flat': (d) => {
    const [B, H1, H2, W, T, R] = [d('B'), d('H1'), d('H2'), d('W'), d('T'), d('R')];
    const r = R + T;
    const profile = new Outline(r, 0)
      .to(B - r, 0)
      .arcTo(B - r, r, 360)
      .to(B, H1)
      .to(B - T, H1)
      .to(B - T, r)
      .arcTo(B - r, r, 270, false)
      .to(r, T)
      .arcTo(r, T - r, 180)
      .to(0, T - H2)
      .to(T, T - H2)
      .to(T, T - r)
      .arcTo(r, T - r, 90, false)
      .loop();
    return { features: [extrude(FRONT, profile, [], -W / 2, W / 2)] };
  },

  /* P-110: plate with four pockets (corner radius from the tool) and four corner holes */
  'machinable-plate': (d) => {
    const [pl, pw, pt, em, web, rin, hx] = [d('pl'), d('pw'), d('pt'), d('em'), d('web'), d('rin'), d('hx')];
    const [w, h] = [(pl - 2 * em - web) / 2, (pw - 2 * em - web) / 2];
    const holes = [circle(hx, hx, d('hd') / 2), circle(pl - hx, hx, d('hd') / 2), circle(hx, pw - hx, d('hd') / 2), circle(pl - hx, pw - hx, d('hd') / 2)];
    const features = [extrude(TOP, rect(0, 0, pl, pw), holes, 0, pt)];
    for (const x of [em, em + w + web]) for (const y of [em, em + h + web]) features.push(cut(TOP, roundedRect(x, y, w, h, rin), pt - d('depth'), pt + 1));
    return { features };
  },

  /* P-122: configuration S: the open box (walls and floor t) */
  'plan-storage-family': (d) => {
    const [L, W, H, t] = [d('sL'), d('sW'), d('sH'), d('t')];
    return {
      features: [extrude(TOP, rect(-L / 2, -W / 2, L, W), [], 0, H), cut(TOP, rect(-L / 2 + t, -W / 2 + t, L - 2 * t, W - 2 * t), t, H + 1)],
      note: 'Configuration S, the box only',
    };
  },
};
