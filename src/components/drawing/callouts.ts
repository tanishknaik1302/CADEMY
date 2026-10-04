/**
 * Placement of callout labels (diameter and radius leaders, and leader notes) so their text
 * stays clear of the part's lines, other dimensions and other labels.
 *
 * The drawing data gives each callout a preferred placement. That is tried first; if its text
 * would sit on a line or another label, nearby alternatives are tried in order of how little
 * they change: a longer leader, a slightly different angle, then the other side. The arrow
 * always keeps touching what it labels:
 *   · a diameter leader moves round its circle only when that circle is drawn in the view;
 *   · a radius leader moves only within the span of the arc (or rounded corner, or slot end)
 *     it labels, and otherwise only gets longer;
 *   · a leader note keeps its arrow point and moves only its bend and text.
 * Everything is in model units (mm, y up); `u` is the size of one screen pixel in mm.
 */
import type { DrawingItem } from '@/curriculum/types';

type Seg = [number, number, number, number];
interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
type Kind = 'outline' | 'thin' | 'hidden' | 'centre' | 'dim';

/** How much each kind of line under a label counts against a placement. */
const WEIGHT: Record<Kind, number> = { outline: 10, dim: 10, hidden: 6, thin: 5, centre: 2 };

export type CalloutPlacement = { kind: 'radial'; angle: number; extra: number } | { kind: 'leader'; x2: number; y2: number };

const rad = (d: number) => (d * Math.PI) / 180;
const norm = (a: number) => ((a % 360) + 360) % 360;

function circleSegs(cx: number, cy: number, r: number, a0 = 0, a1 = 360, n = 32): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i < n; i++) {
    const p = rad(a0 + ((a1 - a0) * i) / n);
    const q = rad(a0 + ((a1 - a0) * (i + 1)) / n);
    out.push([cx + r * Math.cos(p), cy + r * Math.sin(p), cx + r * Math.cos(q), cy + r * Math.sin(q)]);
  }
  return out;
}

function polySegs(f: number[], closed: boolean): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i + 3 < f.length; i += 2) out.push([f[i]!, f[i + 1]!, f[i + 2]!, f[i + 3]!]);
  if (closed && f.length >= 6) out.push([f[f.length - 2]!, f[f.length - 1]!, f[0]!, f[1]!]);
  return out;
}

/** Does the segment pass through the rectangle? (Liang–Barsky clipping) */
function segHitsRect(sg: Seg, r: Rect): boolean {
  const x1 = sg[0];
  const y1 = sg[1];
  const dx = sg[2] - x1;
  const dy = sg[3] - y1;
  let t0 = 0;
  let t1 = 1;
  // the four clipping steps, unrolled: (p, q) = (−dx, x1 − x0), (dx, x1′ − x1), (−dy, …), (dy, …)
  for (let k = 0; k < 4; k++) {
    const p = k === 0 ? -dx : k === 1 ? dx : k === 2 ? -dy : dy;
    const q = k === 0 ? x1 - r.x0 : k === 1 ? r.x1 - x1 : k === 2 ? y1 - r.y0 : r.y1 - y1;
    if (p === 0) {
      if (!(q >= 0)) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
  }
  return true;
}

/** A segment with its bounding box, so most tests are settled without any arithmetic. */
interface Boxed {
  seg: Seg;
  kind: Kind;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const boxed = (seg: Seg, kind: Kind): Boxed => ({ seg, kind, x0: Math.min(seg[0], seg[2]), y0: Math.min(seg[1], seg[3]), x1: Math.max(seg[0], seg[2]), y1: Math.max(seg[1], seg[3]) });
/** segHitsRect, skipped when the boxes are apart (then it is always false). */
const boxedHitsRect = (b: Boxed, r: Rect) => !(b.x1 < r.x0 || b.x0 > r.x1 || b.y1 < r.y0 || b.y0 > r.y1) && segHitsRect(b.seg, r);
/** segsCross, skipped when the boxes are apart (two segments that cross share a point). */
const boxedCross = (b: Boxed, l: Boxed) => !(b.x1 < l.x0 || b.x0 > l.x1 || b.y1 < l.y0 || b.y0 > l.y1) && segsCross(b.seg, l.seg);

/** Do two segments cross (properly, not just touch at an end)? */
function segsCross([a, b, c, d]: Seg, [e, f, g, h]: Seg): boolean {
  const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  const d1 = o(a, b, c, d, e, f);
  const d2 = o(a, b, c, d, g, h);
  const d3 = o(e, f, g, h, a, b);
  const d4 = o(e, f, g, h, c, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

const rectsOverlap = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

const styleKind = (st?: string): Kind => (st === 'h' ? 'hidden' : st === 'c' ? 'centre' : st === 't' ? 'thin' : 'outline');

interface Drawn {
  segs: { seg: Seg; kind: Kind }[];
  boxes: Rect[];
}

/**
 * Where a callout's leader and text land for a given placement. Mirrors the drawing code in
 * DrawingSheet.tsx: text starts 8 px past a 6 px shoulder, baseline 0.35 of the text height below it.
 */
export function calloutShape(it: DrawingItem, p: CalloutPlacement, u: number, fs: number, textWidth: (s: string) => number, text: string) {
  const pad = 1.5 * u;
  const box = (xStart: number, y: number, sg: number): Rect => {
    const w = textWidth(text);
    const xa = sg > 0 ? xStart : xStart - w;
    // the baseline is 0.35 of the text height below the shoulder; allow for the font's descent below it too
    return { x0: xa - pad, x1: xa + w + pad, y0: y - 0.6 * fs - pad, y1: y + 0.45 * fs + pad };
  };
  if (p.kind === 'radial' && (it[0] === 'dd' || it[0] === 'dr')) {
    const [, cx, cy, r] = it;
    const o = [Math.cos(rad(p.angle)), Math.sin(rad(p.angle))] as const;
    const reach = p.extra + 16 * u;
    const px = cx + o[0] * r;
    const py = cy + o[1] * r;
    const qx = cx + o[0] * (r + reach);
    const qy = cy + o[1] * (r + reach);
    const sg = o[0] >= 0 ? 1 : -1;
    return { leader: [[px, py, qx, qy], [qx, qy, qx + sg * 6 * u, qy]] as Seg[], box: box(qx + sg * 8 * u, qy, sg) };
  }
  if (p.kind === 'leader' && it[0] === 'ld') {
    const [, x1, y1] = it;
    const sg = p.x2 >= x1 ? 1 : -1;
    return { leader: [[x1, y1, p.x2, p.y2], [p.x2, p.y2, p.x2 + sg * 6 * u, p.y2]] as Seg[], box: box(p.x2 + sg * 8 * u, p.y2, sg) };
  }
  return null;
}

const isCallout = (it: DrawingItem) => it[0] === 'dd' || it[0] === 'dr' || it[0] === 'ld';

function preferred(it: DrawingItem): CalloutPlacement {
  if (it[0] === 'ld') return { kind: 'leader', x2: it[3], y2: it[4] };
  if (it[0] === 'dd' || it[0] === 'dr') return { kind: 'radial', angle: it[4], extra: it[6] ?? 0 };
  throw new Error('not a callout');
}

/** The arc span (degrees) a radius or diameter leader may move within, or null to keep its angle. */
function allowedSpan(it: DrawingItem, items: DrawingItem[]): [number, number] | null {
  if (it[0] !== 'dd' && it[0] !== 'dr') return null;
  const [, cx, cy, r] = it;
  const same = (x: number, y: number, rr: number) => Math.abs(x - cx) < 1e-6 && Math.abs(y - cy) < 1e-6 && Math.abs(rr - r) < 1e-6;
  for (const g of items) {
    if (g[0] === 'c' && same(g[1], g[2], g[3])) return [0, 360];
    if (it[0] === 'dr' && g[0] === 'a' && same(g[1], g[2], g[3])) return [Math.min(g[4], g[5]), Math.max(g[4], g[5])];
    if (it[0] === 'dr' && g[0] === 'rr' && Math.abs(g[5] - r) < 1e-6) {
      const [, x, y, w, h] = g;
      const corners: [number, number, number][] = [
        [x + w - r, y + h - r, 0],
        [x + r, y + h - r, 90],
        [x + r, y + r, 180],
        [x + w - r, y + r, 270],
      ];
      for (const [ccx, ccy, a] of corners) if (Math.abs(ccx - cx) < 1e-6 && Math.abs(ccy - cy) < 1e-6) return [a, a + 90];
    }
    if (it[0] === 'dr' && g[0] === 'sl' && Math.abs(g[5] - r) < 1e-6) {
      const [, x1, y1, x2, y2] = g;
      const along = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      if (Math.abs(x2 - cx) < 1e-6 && Math.abs(y2 - cy) < 1e-6) return [along - 90, along + 90];
      if (Math.abs(x1 - cx) < 1e-6 && Math.abs(y1 - cy) < 1e-6) return [along + 90, along + 270];
    }
  }
  return null;
}

function inSpan(a: number, [s0, s1]: [number, number], margin: number) {
  if (s1 - s0 >= 360) return true;
  const d = norm(a - s0);
  return d >= margin && d <= s1 - s0 - margin;
}

function candidates(it: DrawingItem, items: DrawingItem[], u: number): { p: CalloutPlacement; cost: number }[] {
  const base = preferred(it);
  const options: { p: CalloutPlacement; cost: number }[] = [];
  const reaches = [0, 8, 16, 28, 42, 60];
  if (base.kind === 'radial') {
    const span = allowedSpan(it, items);
    // every 15° round the circle (or along the arc), nearest the drawing's own angle first
    const steps = span ? Array.from({ length: 25 }, (_, i) => i - 12) : [0];
    for (const k of steps) {
      const angle = base.angle + k * 15;
      if (k !== 0 && span && !inSpan(angle, span, 8)) continue;
      reaches.forEach((grow, r) => options.push({ p: { kind: 'radial', angle, extra: base.extra + grow * u }, cost: Math.abs(k) + r * 1.2 }));
    }
  } else if (it[0] === 'ld') {
    // the arrow point stays; the bend swings round it and the leader grows
    const [, x1, y1] = it;
    const vx = base.x2 - x1;
    const vy = base.y2 - y1;
    for (let k = -6; k <= 6; k++) {
      const a = rad(k * 30);
      const rx = vx * Math.cos(a) - vy * Math.sin(a);
      const ry = vx * Math.sin(a) + vy * Math.cos(a);
      [1, 1.35, 1.8, 2.4, 3.2].forEach((f, r) => options.push({ p: { kind: 'leader', x2: x1 + rx * f, y2: y1 + ry * f }, cost: Math.abs(k) * 1.5 + r * 1.2 }));
      // the same direction with the text on the other side of the bend
      [1, 1.35, 1.8, 2.4].forEach((f, r) => options.push({ p: { kind: 'leader', x2: x1 - rx * f, y2: y1 + ry * f }, cost: 2 + Math.abs(k) * 1.5 + r * 1.2 }));
    }
  }
  return options.sort((a, b) => a.cost - b.cost);
}

/** Lines and label boxes that are not callouts: the geometry and the linear and angular dimensions. */
function fixedObstacles(items: DrawingItem[], u: number, fs: number, textWidth: (s: string) => number, label: (s?: string) => string, fmt: (n: number) => string): Drawn {
  const segs: Drawn['segs'] = [];
  const boxes: Rect[] = [];
  const add = (list: Seg[], kind: Kind) => list.forEach((seg) => segs.push({ seg, kind }));
  for (const it of items) {
    switch (it[0]) {
      case 'r':
      case 'rr': {
        const [, x, y, w, h] = it;
        add(polySegs([x, y, x + w, y, x + w, y + h, x, y + h], true), styleKind(it[0] === 'r' ? it[5] : it[6]));
        break;
      }
      case 'c':
        add(circleSegs(it[1], it[2], it[3]), styleKind(it[4]));
        break;
      case 'l':
        add([[it[1], it[2], it[3], it[4]]], styleKind(it[5]));
        break;
      case 'cl':
        add([[it[1], it[2], it[3], it[4]]], 'centre');
        break;
      case 'p':
        add(polySegs(it[1], it[2]), styleKind(it[3]));
        break;
      case 'a':
        add(circleSegs(it[1], it[2], it[3], it[4], it[5], 16), styleKind(it[6]));
        break;
      case 'ng': {
        const f: number[] = [];
        for (let j = 0; j < it[1]; j++) f.push(it[2] + it[4] * Math.cos(rad(it[5] + (360 * j) / it[1])), it[3] + it[4] * Math.sin(rad(it[5] + (360 * j) / it[1])));
        add(polySegs(f, true), styleKind(it[6]));
        break;
      }
      case 'el': {
        const f: number[] = [];
        for (let j = 0; j < 32; j++) f.push(it[1] + it[3] * Math.cos((2 * Math.PI * j) / 32), it[2] + it[4] * Math.sin((2 * Math.PI * j) / 32));
        add(polySegs(f, true), styleKind(it[5]));
        break;
      }
      case 'sl': {
        const [, x1, y1, x2, y2, r] = it;
        const tn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90;
        add([...circleSegs(x2, y2, r, tn, tn - 180, 12), ...circleSegs(x1, y1, r, tn - 180, tn - 360, 12)], styleKind(it[6]));
        const nx = Math.cos(rad(tn)) * r;
        const ny = Math.sin(rad(tn)) * r;
        add(
          [
            [x1 + nx, y1 + ny, x2 + nx, y2 + ny],
            [x1 - nx, y1 - ny, x2 - nx, y2 - ny],
          ],
          styleKind(it[6]),
        );
        break;
      }
      case 'cm': {
        const [, x, y, L] = it;
        add(
          [
            [x - L / 2, y, x + L / 2, y],
            [x, y - L / 2, x, y + L / 2],
          ],
          'thin',
        );
        break;
      }
      case 'dh': {
        const [, x1, y1, x2, y2, yl] = it;
        const L = label(it[6]) || fmt(Math.abs(x2 - x1));
        const a = Math.min(x1, x2);
        const b = Math.max(x1, x2);
        add(
          [
            [x1, y1, x1, yl],
            [x2, y2, x2, yl],
            [a, yl, b, yl],
          ],
          'dim',
        );
        const w = textWidth(L);
        const x0 = b - a > w + 6 * u ? (a + b) / 2 - w / 2 : b + 12 * u;
        boxes.push({ x0, x1: x0 + w, y0: yl + 3 * u, y1: yl + 3 * u + 0.75 * fs });
        break;
      }
      case 'dv': {
        const [, x1, y1, x2, y2, xl] = it;
        const L = label(it[6]) || fmt(Math.abs(y2 - y1));
        const a = Math.min(y1, y2);
        const b = Math.max(y1, y2);
        add(
          [
            [x1, y1, xl, y1],
            [x2, y2, xl, y2],
            [xl, a, xl, b],
          ],
          'dim',
        );
        const w = textWidth(L);
        const ty = b - a > w + 6 * u ? (a + b) / 2 : b + 12 * u + w / 2;
        boxes.push({ x0: xl - 3 * u - 0.75 * fs, x1: xl - 3 * u, y0: ty - w / 2, y1: ty + w / 2 });
        break;
      }
      case 'da': {
        const [, cx, cy, r, a0, a1] = it;
        const L = label(it[6]) || `${fmt(Math.abs(a1 - a0))}°`;
        add(circleSegs(cx, cy, r, a0, a1, 12), 'dim');
        const am = rad((a0 + a1) / 2);
        const tx = cx + (r + 9 * u) * Math.cos(am);
        const ty = cy + (r + 9 * u) * Math.sin(am) - fs * 0.35;
        const w = textWidth(L);
        boxes.push({ x0: tx - w / 2, x1: tx + w / 2, y0: ty, y1: ty + 0.75 * fs });
        break;
      }
      case 't': {
        const [, x, y, str, anchor, m = 1] = it;
        const w = textWidth(label(str)) * m;
        const x0 = anchor === 'm' ? x - w / 2 : anchor === 'e' ? x - w : x;
        boxes.push({ x0, x1: x0 + w, y0: y, y1: y + 0.75 * fs * m });
        break;
      }
      case 'cp':
        add([[it[1], it[2], it[3], it[4]]], 'centre');
        break;
      default:
        break;
    }
  }
  return { segs, boxes };
}

/**
 * Chooses a placement for every callout in a view, in order; each one sees the others where
 * they currently stand. Returns placements by item index.
 */
export function placeCallouts(
  items: DrawingItem[],
  u: number,
  fs: number,
  textWidth: (s: string) => number,
  label: (s?: string) => string,
  fmt: (n: number) => string,
  defaultText: (it: DrawingItem) => string,
): Map<number, CalloutPlacement> {
  const placements = new Map<number, CalloutPlacement>();
  const indices = items.flatMap((it, i) => (isCallout(it) ? [i] : []));
  if (!indices.length) return placements;
  const fixed = fixedObstacles(items, u, fs, textWidth, label, fmt);
  const fixedSegs = fixed.segs.map(({ seg, kind }) => boxed(seg, kind));
  const shapes = new Map<number, { leader: Seg[]; box: Rect }>();
  for (const i of indices) {
    placements.set(i, preferred(items[i]!));
    const sh = calloutShape(items[i]!, placements.get(i)!, u, fs, textWidth, defaultText(items[i]!));
    if (sh) shapes.set(i, sh);
  }

  for (const i of indices) {
    const it = items[i]!;
    const text = defaultText(it);
    let best: { p: CalloutPlacement; score: number; shape: { leader: Seg[]; box: Rect } } | null = null;
    // Every option is scored: what its text lands on, what its leader cuts through, and how far
    // it moves from the drawing's own placement, so a small overlap is not traded for a leader
    // dragged right across the part.
    for (const { p, cost } of candidates(it, items, u)) {
      const sh = calloutShape(it, p, u, fs, textWidth, text);
      if (!sh) continue;
      let score = cost * 0.12;
      for (const b of fixedSegs) if (boxedHitsRect(b, sh.box)) score += WEIGHT[b.kind];
      const leader = sh.leader.map((l) => boxed(l, 'thin'));
      for (const b of fixedSegs) for (const l of leader) if (boxedCross(b, l)) score += b.kind === 'dim' ? 2 : b.kind === 'outline' || b.kind === 'hidden' ? 1 : 0;
      for (const b of fixed.boxes) {
        if (rectsOverlap(b, sh.box)) score += 10;
        for (const seg of sh.leader) if (segHitsRect(seg, b)) score += 3;
      }
      for (const [j, other] of shapes) {
        if (j === i) continue;
        if (rectsOverlap(other.box, sh.box)) score += 10;
        for (const seg of other.leader) if (segHitsRect(seg, sh.box)) score += 10;
        for (const seg of sh.leader) if (segHitsRect(seg, other.box)) score += 3;
      }
      if (!best || score < best.score) best = { p, score, shape: sh };
      if (cost === 0 && score === 0) break; // the drawing's own placement is clear
    }
    if (best) {
      placements.set(i, best.p);
      shapes.set(i, best.shape);
    }
  }
  return placements;
}
