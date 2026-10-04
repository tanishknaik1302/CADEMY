/** Level 1 part models. Coordinates and planes as in Onshape (lib/model3d/spec.ts). */
import { FRONT, Outline, RIGHT, TOP, circle, cut, ellipse, extrude, offsetPlane, poly, polygon, rect, revolve, roundedRect, slot, type Loop } from '@/lib/model3d/spec';
import type { ModelBuilder } from './index';

export const level1Models: Record<string, ModelBuilder> = {
  /* P-001: plate from the origin on Top, with the ring hole */
  'keychain-tag': (d) => ({
    features: [extrude(TOP, rect(0, 0, d('len'), d('wid')), [circle(d('hx'), d('hy'), d('hole') / 2)], 0, d('thk'))],
  }),

  /* P-007: L profile on Front with the inside fillet, extruded symmetric; one hole in each leg */
  'l-bracket': (d) => {
    const [base, height, t, w, fr, hole] = [d('base'), d('height'), d('t'), d('w'), d('fr'), d('hole')];
    const profile = new Outline(t + fr, t)
      .to(base, t)
      .to(base, 0)
      .to(0, 0)
      .to(0, height)
      .to(t, height)
      .to(t, t + fr)
      .arcTo(t + fr, t + fr, 270)
      .loop();
    return {
      features: [
        extrude(FRONT, profile, [], -w / 2, w / 2),
        cut(TOP, circle(d('h1x'), 0, hole / 2), -1, t + 1),
        cut(RIGHT, circle(0, d('h2y'), hole / 2), -1, t + 1),
      ],
    };
  },

  /* P-002: rounded plate with the strap slot */
  'luggage-tag': (d) => ({
    features: [extrude(TOP, roundedRect(0, 0, d('len'), d('wid'), d('cr')), [slot(d('sx'), d('sy'), d('sx'), d('sy') + d('sc'), d('sw') / 2)], 0, d('thk'))],
  }),

  /* P-003: ring on Top */
  'm10-flat-washer': (d) => ({
    features: [extrude(TOP, circle(0, 0, d('d2') / 2), [circle(0, 0, d('d1') / 2)], 0, d('h'))],
  }),

  /* P-004: tube on Top */
  'standoff-spacer': (d) => ({
    features: [extrude(TOP, circle(0, 0, d('od') / 2), [circle(0, 0, d('id') / 2)], 0, d('len'))],
  }),

  /* P-005: centred strip with two pairs of holes */
  'mending-plate': (d) => {
    const [len, wid, r] = [d('len'), d('wid'), d('hole') / 2];
    const holes = [-d('pout') / 2, -d('pin') / 2, d('pin') / 2, d('pout') / 2].map((x) => circle(x, 0, r));
    return { features: [extrude(TOP, rect(-len / 2, -wid / 2, len, wid), holes, 0, d('thk'))] };
  },

  /* P-006: wedge profile on Front, extruded symmetric; the two 45° corner chamfers cut from Top */
  'door-wedge': (d) => {
    const [len, tall, tip, wid, ch] = [d('len'), d('tall'), d('tip'), d('wid'), d('ch')];
    // each chamfer triangle runs past the part so no faces coincide
    const corner = (s: number) => poly([len - ch - 1, s * (wid / 2 + 1), len + 1, s * (wid / 2 + 1), len + 1, s * (wid / 2 - ch - 1)]);
    return {
      features: [
        extrude(FRONT, poly([0, 0, len, 0, len, tall, 0, tip]), [], -wid / 2, wid / 2),
        cut(TOP, corner(1), -1, tall + 1),
        cut(TOP, corner(-1), -1, tall + 1),
      ],
    };
  },

  /* P-008: hexagon (corners on X) with the bore, before the chamfers */
  'hex-nut-blank': (d) => ({
    features: [extrude(TOP, polygon(6, 0, 0, d('ac') / 2, 0), [circle(0, 0, d('bore') / 2)], 0, d('m'))],
    note: 'Shown before the chamfers',
  }),

  /* P-009: two arcs joined by tangent lines, with the cap opening and the hanging hole */
  'bottle-opener': (d) => {
    const [hr, tr, ctr] = [d('hr'), d('tr'), d('ctr')];
    // external tangents of the two circles: the angle where they touch each arc
    const a = Math.acos((hr - tr) / ctr);
    const deg = (a * 180) / Math.PI;
    const outline = new Outline(hr * Math.cos(a), hr * Math.sin(a))
      .arcTo(0, 0, 360 - deg)
      .to(ctr + tr * Math.cos(a), -tr * Math.sin(a))
      .arcTo(ctr, 0, deg)
      .loop();
    return {
      features: [extrude(TOP, outline, [ellipse(-d('eo'), 0, d('ew') / 2, d('eh') / 2), circle(ctr, 0, d('hang') / 2)], 0, d('thk'))],
      note: 'Shown before the edge fillets',
    };
  },

  /* P-010: side profile on Front (base, front lip, angled rest), extruded symmetric */
  'phone-stand': (d) => {
    const [bl, bt, lw, lh, rx, rl, rt] = [d('bl'), d('bt'), d('lw'), d('lh'), d('rx'), d('rl'), d('rt')];
    const ra = (d('ra') * Math.PI) / 180;
    const [tx, ty] = [rx + rl * Math.cos(ra), bt + rl * Math.sin(ra)];
    const [ox, oy] = [tx + rt * Math.sin(ra), ty - rt * Math.cos(ra)];
    const bx = ox - (oy - bt) / Math.tan(ra);
    return {
      features: [extrude(FRONT, poly([0, 0, bl, 0, bl, bt, bx, bt, ox, oy, tx, ty, rx, bt, lw, bt, lw, lh, 0, lh]), [], -d('w') / 2, d('w') / 2)],
      note: 'Shown before the fillets',
    };
  },
  /* P-011: J profile on Front (plate, outer and inner arcs about one centre, tip), extruded symmetric */
  'wall-hook': (d) => {
    const [ph, t, or, cy, tip] = [d('ph'), d('t'), d('or'), d('cy'), d('tip')];
    const profile = new Outline(0, ph)
      .to(0, cy)
      .arcTo(or, cy, 360)
      .to(2 * or, cy + tip)
      .to(2 * or - t, cy + tip)
      .to(2 * or - t, cy)
      .arcTo(or, cy, 180, false)
      .to(t, ph)
      .loop();
    return { features: [extrude(FRONT, profile, [], -d('w') / 2, d('w') / 2)], note: 'Shown before the holes and fillets' };
  },

  /* P-012: centred plate, four corner holes and two slots */
  'centered-slot-plate': (d) => {
    const [W, H, inset, r] = [d('W'), d('H'), d('inset'), d('hole') / 2];
    const [hx, hy, sx, sc, sr] = [W / 2 - inset, H / 2 - inset, d('sp') / 2, d('sc') / 2, d('sw') / 2];
    const holes = [circle(-hx, -hy, r), circle(hx, -hy, r), circle(-hx, hy, r), circle(hx, hy, r), slot(-sx, -sc, -sx, sc, sr), slot(sx, -sc, sx, sc, sr)];
    return { features: [extrude(TOP, rect(-W / 2, -H / 2, W, H), holes, 0, d('t'))] };
  },

  /* P-013: cylinder, then the inside removed down to the floor (the shell) */
  'pencil-cup': (d) => {
    const [r, h, wall] = [d('dia') / 2, d('h'), d('wall')];
    return {
      features: [extrude(TOP, circle(0, 0, r), [], 0, h), cut(TOP, circle(0, 0, r - wall), wall, h + 1)],
      note: 'Shown with the fillet suppressed',
    };
  },

  /* P-014: half profile revolved about the axis, screw hole included */
  'drawer-knob': (d) => {
    const [top, dr] = [d('top'), d('dr')];
    const profile = new Outline(d('screw') / 2, 0)
      .to(d('stem') / 2, 0)
      .to(d('stem') / 2, d('sh'))
      .to(d('head') / 2, d('fh'))
      .to(d('head') / 2, d('rh'))
      .arcTo(0, top - dr, 90)
      .to(0, d('sd'))
      .to(d('screw') / 2, d('sd'))
      .loop();
    return { features: [revolve(profile)] };
  },

  /* P-015: section with the V groove revolved about the axis, then the keyway cut */
  'v-belt-pulley': (d) => {
    const [ro, ri, w] = [d('od') / 2, d('bore') / 2, d('w')];
    const [gt, gb, gr] = [d('gt') / 2, d('gb') / 2, d('od') / 2 - d('gd')];
    const m = w / 2;
    const profile = poly([ri, 0, ro, 0, ro, m - gt, gr, m - gb, gr, m + gb, ro, m + gt, ro, w, ri, w]);
    return {
      features: [revolve(profile), cut(TOP, rect(-d('kw') / 2, 0, d('kw'), d('kt') - ri), -1, w + 1)],
      note: 'Shown before the chamfers',
    };
  },

  /* P-016: rounded plate with the centre bore */
  'mounting-plate': (d) => ({
    features: [extrude(TOP, roundedRect(-d('len') / 2, -d('wid') / 2, d('len'), d('wid'), d('cr')), [circle(0, 0, d('bore') / 2)], 0, d('t'))],
    note: 'Shown before the counterbored holes',
  }),

  /* P-017: frame on Front with the window, then the rebate for the glass cut from the back */
  'picture-frame': (d) => {
    const [ow, oh, ww, wh, rw, rh] = [d('ow'), d('oh'), d('ww'), d('wh'), d('rw'), d('rh')];
    return {
      features: [
        extrude(FRONT, rect(-ow / 2, -oh / 2, ow, oh), [rect(-ww / 2, -wh / 2, ww, wh)], 0, d('depth')),
        cut(FRONT, rect(-rw / 2, -rh / 2, rw, rh), -1, d('rd')),
      ],
      note: 'Shown before the chamfer',
    };
  },

  /* P-018: wedge profile on Right (the sloped face towards the front), extruded symmetric */
  'name-plate': (d) => {
    const [depth, lip, height, topd] = [d('depth'), d('lip'), d('height'), d('topd')];
    const back = depth / 2;
    return {
      features: [extrude(RIGHT, poly([back, 0, back - depth, 0, back - depth, lip, back - topd, height, back, height]), [], -d('len') / 2, d('len') / 2)],
      note: 'The wedge only, before the text and fillets',
    };
  },

  /* P-019: half profile revolved about the axis */
  'chess-pawn': (d) => {
    const [hr, hc, nr] = [d('hr'), d('hc'), d('nd') / 2];
    const profile = new Outline(0, 0)
      .to(d('bd') / 2, 0)
      .to(d('bd') / 2, d('bh'))
      .to(d('vd') / 2, d('vh'))
      .to(d('td') / 2, d('th'))
      .to(d('cd') / 2, d('cb'))
      .to(d('cd') / 2, d('ct'))
      .to(nr, d('nb'))
      .to(nr, hc - Math.sqrt(hr * hr - nr * nr))
      .arcTo(0, hc, 90)
      .loop();
    return { features: [revolve(profile)], note: 'Shown before the fillets' };
  },

  /* P-021: strip with the hanging hole; the 1 cm marks cut 0.6 mm into the top face */
  ruler: (d) => {
    const [len, wid, t, tw, tl, td] = [d('len'), d('wid'), d('t'), d('tw'), d('tl'), d('td')];
    const marks = Math.floor((len - d('tx') - d('tc')) / d('tp')) + 1;
    const features = [extrude(TOP, rect(0, 0, len, wid), [circle(len - d('hx'), wid / 2, d('hang') / 2)], 0, t)];
    // each mark runs 1 mm past the edge so the cut has no face on the side face
    for (let i = 0; i < marks; i++) features.push(cut(TOP, rect(d('tx') + i * d('tp') - tw / 2, wid - tl, tw, tl + 1), t - td, t + 1));
    return { features };
  },

  /* P-022: disc, the recess in the top, and the ring of holes */
  'drink-coaster': (d) => {
    const [r, t, n, pcd] = [d('dia') / 2, d('t'), d('n'), d('pcd') / 2];
    const holes = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n;
      return circle(pcd * Math.cos(a), pcd * Math.sin(a), d('hd') / 2);
    });
    return {
      features: [extrude(TOP, circle(0, 0, r), holes, 0, t), cut(TOP, circle(0, 0, d('pd') / 2), t - d('pdp'), t + 1)],
      note: 'Shown before the fillets',
    };
  },

  /* P-025: rounded box, hollowed above the floor, with one long and two short dividers */
  'tool-tray': (d) => {
    const [L, W, H, cr, wall, dt, dh, cx] = [d('L'), d('W'), d('H'), d('cr'), d('wall'), d('dt'), d('dh'), d('cx')];
    const [iL, iW] = [L - 2 * wall, W - 2 * wall];
    // the dividers reach 1 mm into the walls and floor they join, so no faces coincide
    const floor = offsetPlane(TOP, wall - 1);
    return {
      features: [
        extrude(TOP, roundedRect(-L / 2, -W / 2, L, W, cr), [], 0, H),
        cut(TOP, roundedRect(-iL / 2, -iW / 2, iL, iW, cr - wall), wall, H + 1),
        extrude(floor, rect(-iL / 2 - 1, -dt / 2, iL + 2, dt), [], 0, dh + 1),
        extrude(floor, rect(-cx - dt / 2, -iW / 2 - 1, dt, iW / 2 + 1), [], 0, dh + 1),
        extrude(floor, rect(cx - dt / 2, -iW / 2 - 1, dt, iW / 2 + 1), [], 0, dh + 1),
      ],
    };
  },

  /* P-026: block with two rows of three through holes */
  'aluminum-123-block': (d) => {
    const [edge, pitch] = [d('edge'), d('pitch')];
    const holes = [];
    for (let i = 0; i < d('cols'); i++) for (let j = 0; j < d('rows'); j++) holes.push(circle(edge + i * pitch, edge + j * pitch, d('hd') / 2));
    return { features: [extrude(TOP, rect(0, 0, d('c'), d('b')), holes, 0, d('a'))] };
  },

  /* P-029: the repaired sketch, extruded: plate, four holes and the centre slot */
  'repair-motor-plate-sketch': (d) => {
    const [W, H, r, px, py, sr] = [d('W'), d('H'), d('hole') / 2, d('hpx') / 2, d('hpy') / 2, d('sw') / 2];
    const holes = [circle(-px, -py, r), circle(px, -py, r), circle(-px, py, r), circle(px, py, r), slot(-d('sl') / 2 + sr, 0, d('sl') / 2 - sr, 0, sr)];
    return { features: [extrude(TOP, rect(-W / 2, -H / 2, W, H), holes, 0, d('t'))] };
  },

  /* P-030: rounded block with the pen holes, the pocket and the two slots cut down from the top */
  'desk-organizer': (d) => {
    const H = d('H');
    const down = (loop: Loop, depth: number) => cut(TOP, loop, H - depth, H + 1);
    const features = [extrude(TOP, roundedRect(0, 0, d('L'), d('D'), d('cr')), [], 0, H)];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) features.push(down(circle(d('penX0') + i * d('penPX'), d('penY0') + j * d('penPY'), d('pen') / 2), d('penDepth')));
    features.push(down(rect(d('pocketX'), d('pocketY'), d('pocket'), d('pocket')), d('pocketDepth')));
    features.push(down(rect(d('phoneX'), d('phoneY'), d('phoneW'), d('phoneL')), d('phoneDepth')));
    features.push(down(rect(d('cardX'), d('cardY'), d('cardW'), d('cardL')), d('cardDepth')));
    return { features, note: 'Shown before the top fillets' };
  },
};
