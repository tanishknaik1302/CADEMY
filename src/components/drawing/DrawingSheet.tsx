/**
 * Renders a project drawing (canonical mm, y up) as one SVG sheet. All views share one
 * scale and are placed in third-angle projection (layout.ts). Dimension labels are
 * resolved from the project's dimension table, so drawings, instructions and validation
 * always show the same numbers, in the learner's units.
 */
import { memo, type ReactNode } from 'react';
import type { DimensionSpec, DrawingItem, DrawingSpec } from '@/curriculum/types';
import { formatDimensionValue, type UnitSystem } from '@/lib/units';
import { placeCallouts } from './callouts';
import { arrangeViews, geometryExtent, resolveVariants, viewRole, type Box, type LayoutInput } from './layout';
import s from './drawing.module.css';

const rad = (d: number) => (d * Math.PI) / 180;
const q = (n: number) => Number(n.toFixed(3));

function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, n = 48): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n);
    out.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  return out;
}

function extend(b: Box, x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  b.x0 = Math.min(b.x0, x);
  b.x1 = Math.max(b.x1, x);
  b.y0 = Math.min(b.y0, y);
  b.y1 = Math.max(b.y1, y);
}

/** Everything drawn as geometry, including centerlines and center marks. */
function drawnBounds(items: DrawingItem[]): Box {
  const b: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const ext = geometryExtent(items);
  if (ext.x1 > ext.x0 || ext.y1 > ext.y0) {
    extend(b, ext.x0, ext.y0);
    extend(b, ext.x1, ext.y1);
  }
  for (const it of items) {
    switch (it[0]) {
      case 'cl':
      case 'l':
        extend(b, it[1], it[2]);
        extend(b, it[3], it[4]);
        break;
      case 'cm':
        extend(b, it[1] - it[3] / 2, it[2] - it[3] / 2);
        extend(b, it[1] + it[3] / 2, it[2] + it[3] / 2);
        break;
      case 'c':
        extend(b, it[1] - it[3], it[2] - it[3]);
        extend(b, it[1] + it[3], it[2] + it[3]);
        break;
      case 'r':
      case 'rr':
        extend(b, it[1], it[2]);
        extend(b, it[1] + it[3], it[2] + it[4]);
        break;
      default:
        break;
    }
  }
  if (!Number.isFinite(b.x0)) return { x0: 0, y0: 0, x1: 10, y1: 10 };
  return b;
}

const FS = 11.5; // annotation text height on screen, px
const charW = 0.62; // monospace advance as a fraction of the font size

/** Callout text when the drawing gives none: the diameter or radius itself. */
function calloutText(it: DrawingItem, label: (s?: string) => string) {
  if (it[0] === 'dd') return label(it[5]) || `Ø${fmtAuto(2 * it[3])}`;
  if (it[0] === 'dr') return label(it[5]) || `R${fmtAuto(it[3])}`;
  if (it[0] === 'ld') return label(it[5]);
  return '';
}

/**
 * Where each callout's label goes at this scale (callouts.ts); the bounds and the drawing both use
 * it. The result depends only on the view's items, the scale and the label texts, so it is
 * remembered: the page re-renders (scrolling, ticking a step) without placing labels again.
 */
const placementCache = new WeakMap<DrawingItem[], Map<string, ReturnType<typeof placeCallouts>>>();
function calloutPlacements(items: DrawingItem[], u: number, label: (s?: string) => string) {
  const key = `${u}|${items.map((it) => it.map((v) => (typeof v === 'string' ? label(v) : '')).join('\u0001')).join('\u0002')}`;
  let byKey = placementCache.get(items);
  if (!byKey) {
    byKey = new Map();
    placementCache.set(items, byKey);
  }
  const hit = byKey.get(key);
  if (hit) return hit;
  const fs = FS * u;
  const placed = placeCallouts(items, u, fs, (str) => str.length * fs * charW, label, fmtAuto, (it) => calloutText(it, label));
  byKey.set(key, placed);
  return placed;
}

function annotationBounds(items: DrawingItem[], base: Box, u: number, label: (s?: string) => string): Box {
  const b = { ...base };
  const fs = FS * u;
  const tw = (str: string, m = 1) => str.length * fs * m * charW;
  const placed = calloutPlacements(items, u, label);
  for (const [i, it] of items.entries()) {
    const pl = placed.get(i);
    switch (it[0]) {
      case 'dh': {
        const [, x1, , x2, , yl] = it;
        const L = label(it[6]) || fmtAuto(Math.abs(x2 - x1));
        extend(b, x1, yl);
        extend(b, x2, yl);
        const span = Math.abs(x2 - x1);
        const w = tw(L);
        if (span > w + 6 * u) {
          extend(b, (x1 + x2) / 2 - w / 2, yl + 3 * u + fs);
          extend(b, (x1 + x2) / 2 + w / 2, yl);
        } else extend(b, Math.max(x1, x2) + 12 * u + w, yl + fs);
        extend(b, x1, yl - 3 * u);
        break;
      }
      case 'dv': {
        const [, , y1, , y2, xl] = it;
        const L = label(it[6]) || fmtAuto(Math.abs(y2 - y1));
        extend(b, xl, y1);
        extend(b, xl, y2);
        const w = tw(L);
        const mid = (y1 + y2) / 2;
        if (Math.abs(y2 - y1) > w + 6 * u) {
          extend(b, xl - 3 * u - fs, mid - w / 2);
          extend(b, xl, mid + w / 2);
        } else extend(b, xl - fs, Math.max(y1, y2) + 12 * u + w);
        break;
      }
      case 'dd':
      case 'dr': {
        const [, cx, cy, r] = it;
        const an = pl?.kind === 'radial' ? pl.angle : it[4];
        const L = calloutText(it, label);
        const o = [Math.cos(rad(an)), Math.sin(rad(an))] as const;
        const reach = (pl?.kind === 'radial' ? pl.extra : (it[6] ?? 0)) + 16 * u;
        const qx = cx + o[0] * (r + reach);
        const qy = cy + o[1] * (r + reach);
        const sg = o[0] >= 0 ? 1 : -1;
        extend(b, qx, qy - fs / 2);
        extend(b, qx + sg * (8 * u + tw(L)), qy + fs / 2);
        break;
      }
      case 'da': {
        const [, cx, cy, r, a0, a1] = it;
        const L = label(it[6]) || `${fmtAuto(Math.abs(a1 - a0))}°`;
        const f = arcPts(cx, cy, r, a0, a1, 12);
        for (let i = 0; i < f.length; i += 2) extend(b, f[i]!, f[i + 1]!);
        const am = rad((a0 + a1) / 2);
        const lx = cx + (r + 9 * u) * Math.cos(am);
        const ly = cy + (r + 9 * u) * Math.sin(am);
        extend(b, lx - tw(L) / 2, ly - fs / 2);
        extend(b, lx + tw(L) / 2, ly + fs / 2);
        break;
      }
      case 'ld': {
        const [, x1, y1] = it;
        const x2 = pl?.kind === 'leader' ? pl.x2 : it[3];
        const y2 = pl?.kind === 'leader' ? pl.y2 : it[4];
        const L = label(it[5]);
        const sg = x2 >= x1 ? 1 : -1;
        extend(b, x1, y1);
        extend(b, x2, y2 - fs / 2);
        extend(b, x2 + sg * (8 * u + tw(L)), y2 + fs / 2);
        break;
      }
      case 't': {
        const [, x, y, text, anchor, m = 1] = it;
        const L = label(text);
        const w = tw(L, m);
        const x0 = anchor === 'm' ? x - w / 2 : anchor === 'e' ? x - w : x;
        extend(b, x0, y - fs * m * 0.3);
        extend(b, x0 + w, y + fs * m);
        break;
      }
      case 'cp': {
        for (const e of cuttingPlaneEnds(it, u)) {
          extend(b, e.px, e.py);
          extend(b, e.tx - fs, e.ty - fs);
          extend(b, e.tx + fs, e.ty + fs);
        }
        break;
      }
      default:
        break;
    }
  }
  return b;
}

/** End geometry of a cutting-plane line: arrow legs point in the direction of sight. */
function cuttingPlaneEnds(it: Extract<DrawingItem, ['cp', ...unknown[]]>, u: number) {
  const [, x1, y1, x2, y2, , sight] = it;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const dx = Math.cos(rad(sight));
  const dy = Math.sin(rad(sight));
  const leg = 13 * u;
  return [
    { px: x1, py: y1, out: -1, ax: x1 + dx * leg, ay: y1 + dy * leg, tx: x1 - ux * 9 * u + dx * leg, ty: y1 - uy * 9 * u + dy * leg },
    { px: x2, py: y2, out: 1, ax: x2 + dx * leg, ay: y2 + dy * leg, tx: x2 + ux * 9 * u + dx * leg, ty: y2 + uy * 9 * u + dy * leg },
  ].map((e) => ({ ...e, ux, uy, dx, dy }));
}

function fmtAuto(n: number) {
  return String(Number(n.toFixed(2)));
}

function renderItems(items: DrawingItem[], u: number, label: (s?: string) => string, hatchId: string): ReactNode[] {
  const fs = FS * u;
  const style = (st?: string) => {
    switch (st) {
      case 'h':
        return { className: s.hidden, strokeWidth: q(0.9 * u), strokeDasharray: `${q(4 * u)} ${q(2.5 * u)}` };
      case 'c':
        return { className: s.center, strokeWidth: q(0.7 * u), strokeDasharray: `${q(11 * u)} ${q(2.5 * u)} ${q(2 * u)} ${q(2.5 * u)}` };
      case 't':
        return { className: s.thin, strokeWidth: q(0.8 * u) };
      default:
        return { className: s.visible, strokeWidth: q(1.5 * u) };
    }
  };
  const pts = (f: number[]) => {
    const out: string[] = [];
    for (let i = 0; i < f.length; i += 2) out.push(`${q(f[i]!)},${q(-f[i + 1]!)}`);
    return out.join(' ');
  };
  const dimLine = (key: string, x1: number, y1: number, x2: number, y2: number, cls = s.dim, w = 0.7) => (
    <line key={key} className={cls} strokeWidth={q(w * u)} x1={q(x1)} y1={q(-y1)} x2={q(x2)} y2={q(-y2)} />
  );
  const arrow = (key: string, x: number, y: number, dx: number, dy: number, cls = s.arrow) => {
    const L = 7 * u;
    const w = 2.1 * u;
    const n = Math.hypot(dx, dy) || 1;
    const ux = dx / n;
    const uy = dy / n;
    const bx = x - ux * L;
    const by = y - uy * L;
    return <polygon key={key} className={cls} points={`${q(x)},${q(-y)} ${q(bx - uy * w)},${q(-(by + ux * w))} ${q(bx + uy * w)},${q(-(by - ux * w))}`} />;
  };
  const text = (key: string, x: number, y: number, str: string, anchor: 'start' | 'middle' | 'end' = 'middle', cls = s.dimText, m = 1, rotate?: number) => (
    <text key={key} className={cls} x={q(x)} y={q(-y)} fontSize={q(fs * m)} textAnchor={anchor} transform={rotate !== undefined ? `rotate(${rotate} ${q(x)} ${q(-y)})` : undefined}>
      {str}
    </text>
  );

  const all: ReactNode[] = [];
  const placed = calloutPlacements(items, u, label);
  items.forEach((it, i) => {
    const pl = placed.get(i);
    const k = `${i}`;
    // each item's lines, arrows and text share a group, so an annotation can be told apart from its neighbours
    const out: ReactNode[] = [];
    switch (it[0]) {
      case 'r':
        out.push(<rect key={k} x={q(it[1])} y={q(-(it[2] + it[4]))} width={q(it[3])} height={q(it[4])} fill="none" {...style(it[5])} />);
        break;
      case 'rr':
        out.push(<rect key={k} x={q(it[1])} y={q(-(it[2] + it[4]))} width={q(it[3])} height={q(it[4])} rx={q(it[5])} fill="none" {...style(it[6])} />);
        break;
      case 'c':
        out.push(<circle key={k} cx={q(it[1])} cy={q(-it[2])} r={q(it[3])} fill="none" {...style(it[4])} />);
        break;
      case 'l':
        out.push(<line key={k} x1={q(it[1])} y1={q(-it[2])} x2={q(it[3])} y2={q(-it[4])} {...style(it[5])} />);
        break;
      case 'cl':
        out.push(<line key={k} x1={q(it[1])} y1={q(-it[2])} x2={q(it[3])} y2={q(-it[4])} {...style('c')} />);
        break;
      case 'p':
        out.push(it[2] ? <polygon key={k} points={pts(it[1])} fill="none" {...style(it[3])} /> : <polyline key={k} points={pts(it[1])} fill="none" {...style(it[3])} />);
        break;
      case 'a':
        out.push(<polyline key={k} points={pts(arcPts(it[1], it[2], it[3], it[4], it[5], 48))} fill="none" {...style(it[6])} />);
        break;
      case 'ng': {
        const f: number[] = [];
        for (let j = 0; j < it[1]; j++) {
          const an = rad(it[5] + (360 * j) / it[1]);
          f.push(it[2] + it[4] * Math.cos(an), it[3] + it[4] * Math.sin(an));
        }
        out.push(<polygon key={k} points={pts(f)} fill="none" {...style(it[6])} />);
        break;
      }
      case 'el':
        out.push(<ellipse key={k} cx={q(it[1])} cy={q(-it[2])} rx={q(it[3])} ry={q(it[4])} fill="none" {...style(it[5])} />);
        break;
      case 'sl': {
        const [, x1, y1, x2, y2, r, st] = it;
        const tn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90;
        out.push(<polygon key={k} points={pts([...arcPts(x2, y2, r, tn, tn - 180, 16), ...arcPts(x1, y1, r, tn - 180, tn - 360, 16)])} fill="none" {...style(st)} />);
        break;
      }
      case 'cm': {
        const [, x, y, L] = it;
        out.push(<line key={`${k}a`} x1={q(x - L / 2)} y1={q(-y)} x2={q(x + L / 2)} y2={q(-y)} {...style('t')} />);
        out.push(<line key={`${k}b`} x1={q(x)} y1={q(-(y - L / 2))} x2={q(x)} y2={q(-(y + L / 2))} {...style('t')} />);
        break;
      }
      case 'hatch':
        // the fill goes in style: the outline class sets fill: none, which beats a fill attribute
        out.push(<polygon key={k} points={pts(it[1])} {...style()} style={{ fill: `url(#${hatchId}-${it[2] ?? 45})` }} />);
        break;
      case 'dh': {
        const [, x1, y1, x2, y2, yl] = it;
        const L = label(it[6]) || fmtAuto(Math.abs(x2 - x1));
        const sg1 = Math.sign(yl - y1) || 1;
        const sg2 = Math.sign(yl - y2) || 1;
        if (Math.abs(yl - y1) > 0.01) out.push(dimLine(`${k}e1`, x1, y1 + sg1 * 2 * u, x1, yl + sg1 * 2.5 * u));
        if (Math.abs(yl - y2) > 0.01) out.push(dimLine(`${k}e2`, x2, y2 + sg2 * 2 * u, x2, yl + sg2 * 2.5 * u));
        const a = Math.min(x1, x2);
        const b = Math.max(x1, x2);
        const span = b - a;
        const w = L.length * fs * charW;
        if (span > 16 * u) out.push(dimLine(`${k}d`, a, yl, b, yl), arrow(`${k}a1`, a, yl, -1, 0), arrow(`${k}a2`, b, yl, 1, 0));
        else out.push(dimLine(`${k}d`, a - 10 * u, yl, b + 10 * u, yl), arrow(`${k}a1`, a, yl, 1, 0), arrow(`${k}a2`, b, yl, -1, 0));
        out.push(span > w + 6 * u ? text(`${k}t`, (a + b) / 2, yl + 3 * u, L) : text(`${k}t`, b + 12 * u, yl + 3 * u, L, 'start'));
        break;
      }
      case 'dv': {
        const [, x1, y1, x2, y2, xl] = it;
        const L = label(it[6]) || fmtAuto(Math.abs(y2 - y1));
        const sg1 = Math.sign(xl - x1) || 1;
        const sg2 = Math.sign(xl - x2) || 1;
        if (Math.abs(xl - x1) > 0.01) out.push(dimLine(`${k}e1`, x1 + sg1 * 2 * u, y1, xl + sg1 * 2.5 * u, y1));
        if (Math.abs(xl - x2) > 0.01) out.push(dimLine(`${k}e2`, x2 + sg2 * 2 * u, y2, xl + sg2 * 2.5 * u, y2));
        const a = Math.min(y1, y2);
        const b = Math.max(y1, y2);
        const span = b - a;
        const w = L.length * fs * charW;
        if (span > 16 * u) out.push(dimLine(`${k}d`, xl, a, xl, b), arrow(`${k}a1`, xl, a, 0, -1), arrow(`${k}a2`, xl, b, 0, 1));
        else out.push(dimLine(`${k}d`, xl, a - 10 * u, xl, b + 10 * u), arrow(`${k}a1`, xl, a, 0, 1), arrow(`${k}a2`, xl, b, 0, -1));
        const ty = span > w + 6 * u ? (a + b) / 2 : b + 12 * u + w / 2;
        out.push(text(`${k}t`, xl - 3 * u, ty, L, 'middle', s.dimText, 1, -90));
        break;
      }
      case 'dd':
      case 'dr': {
        const [, cx, cy, r] = it;
        const an = pl?.kind === 'radial' ? pl.angle : it[4];
        const L = calloutText(it, label);
        const o = [Math.cos(rad(an)), Math.sin(rad(an))] as const;
        const px = cx + o[0] * r;
        const py = cy + o[1] * r;
        const reach = (pl?.kind === 'radial' ? pl.extra : (it[6] ?? 0)) + 16 * u;
        const qx = cx + o[0] * (r + reach);
        const qy = cy + o[1] * (r + reach);
        const sg = o[0] >= 0 ? 1 : -1;
        out.push(dimLine(`${k}l`, px, py, qx, qy), dimLine(`${k}s`, qx, qy, qx + sg * 6 * u, qy), arrow(`${k}a`, px, py, -o[0], -o[1]));
        out.push(text(`${k}t`, qx + sg * 8 * u, qy - fs * 0.35, L, sg > 0 ? 'start' : 'end'));
        break;
      }
      case 'da': {
        const [, cx, cy, r, a0, a1] = it;
        const L = label(it[6]) || `${fmtAuto(Math.abs(a1 - a0))}°`;
        out.push(<polyline key={`${k}p`} className={s.dim} fill="none" strokeWidth={q(0.7 * u)} points={pts(arcPts(cx, cy, r, a0, a1, 24))} />);
        const t0 = rad(a0);
        const t1 = rad(a1);
        const dir = a1 > a0 ? 1 : -1;
        out.push(arrow(`${k}a0`, cx + r * Math.cos(t0), cy + r * Math.sin(t0), dir * Math.sin(t0), -dir * Math.cos(t0)));
        out.push(arrow(`${k}a1`, cx + r * Math.cos(t1), cy + r * Math.sin(t1), -dir * Math.sin(t1), dir * Math.cos(t1)));
        const am = rad((a0 + a1) / 2);
        out.push(text(`${k}t`, cx + (r + 9 * u) * Math.cos(am), cy + (r + 9 * u) * Math.sin(am) - fs * 0.35, L));
        break;
      }
      case 'ld': {
        const [, x1, y1] = it;
        const x2 = pl?.kind === 'leader' ? pl.x2 : it[3];
        const y2 = pl?.kind === 'leader' ? pl.y2 : it[4];
        const L = label(it[5]);
        const sg = x2 >= x1 ? 1 : -1;
        out.push(dimLine(`${k}l`, x1, y1, x2, y2), dimLine(`${k}s`, x2, y2, x2 + sg * 6 * u, y2), arrow(`${k}a`, x1, y1, x1 - x2, y1 - y2));
        out.push(text(`${k}t`, x2 + sg * 8 * u, y2 - fs * 0.35, L, sg > 0 ? 'start' : 'end', s.noteText));
        break;
      }
      case 't': {
        const [, x, y, str, anchor, m = 1] = it;
        out.push(text(k, x, y, label(str), anchor === 'm' ? 'middle' : anchor === 'e' ? 'end' : 'start', s.noteText, m));
        break;
      }
      case 'cp': {
        // Cutting-plane line (ASME Y14.2): thin chain with thick ends; arrows show the direction of sight.
        const [, x1, y1, x2, y2, letter] = it;
        out.push(<line key={`${k}c`} className={s.cut} x1={q(x1)} y1={q(-y1)} x2={q(x2)} y2={q(-y2)} strokeWidth={q(0.7 * u)} strokeDasharray={`${q(11 * u)} ${q(2.5 * u)} ${q(2 * u)} ${q(2.5 * u)}`} />);
        for (const [j, e] of cuttingPlaneEnds(it, u).entries()) {
          const inX = e.px - e.out * e.ux * 10 * u;
          const inY = e.py - e.out * e.uy * 10 * u;
          out.push(dimLine(`${k}t${j}`, e.px, e.py, inX, inY, s.cut, 1.8));
          out.push(dimLine(`${k}l${j}`, e.px, e.py, e.ax, e.ay, s.cut, 0.9));
          out.push(arrow(`${k}a${j}`, e.ax, e.ay, e.dx, e.dy, s.cutArrow));
          out.push(text(`${k}x${j}`, e.tx, e.ty - fs * 0.35, letter, 'middle', s.cutText, 1.1));
        }
        break;
      }
      default:
        break;
    }
    all.push(
      <g key={k} data-item={i}>
        {out}
      </g>,
    );
  });
  return all;
}

export function makeLabelResolver(dims: DimensionSpec[], units: UnitSystem) {
  const map = new Map(dims.map((d) => [d.key, d]));
  return (text?: string) => {
    if (!text) return '';
    return text.replace(/\{([A-Za-z0-9_]+)\}/g, (_, key: string) => {
      const d = map.get(key);
      return d ? formatDimensionValue(d.value, d.kind, units) : key;
    });
  };
}

/** Third-angle projection symbol (ISO 5456-2 / ASME Y14.3): end view on the left of the frustum. */
function ThirdAngleSymbol() {
  return (
    <svg className={s.symbol} viewBox="0 0 44 20" width="38" height="17" role="img" aria-label="Third-angle projection symbol">
      <title>Third-angle projection</title>
      <circle cx="10" cy="10" r="7" />
      <circle cx="10" cy="10" r="3.6" />
      <path d="M24 6.4 L40 3 L40 17 L24 13.6 Z" />
      <path className={s.symbolCenter} d="M1 10 H43 M10 1 V19" />
    </svg>
  );
}

function DrawingSheetView({ drawing, dims, units, code, title, compact }: { drawing: DrawingSpec; dims: DimensionSpec[]; units: UnitSystem; code: string; title: string; compact?: boolean }) {
  const label = makeLabelResolver(dims, units);
  const views = drawing.views;
  const maxW = compact ? 460 : 720;
  const maxH = compact ? 360 : 520;
  const roles = resolveVariants(views.map((v) => viewRole(v.name)));
  const extents = views.map((v) => geometryExtent(v.items));
  const drawn = views.map((v) => drawnBounds(v.items));
  const captions = views.map((v) => v.name);

  // Text and gaps are fixed on screen, so their size in model units depends on the scale,
  // which depends on the layout: iterate until it settles.
  let u = 1;
  let scale = 1;
  let layout = arrangeViews([], 0, 0, 0);
  let bounds: Box[] = [];
  for (let pass = 0; pass < 5; pass++) {
    bounds = views.map((v, i) => annotationBounds(v.items, drawn[i]!, u, label));
    const inputs: LayoutInput[] = views.map((_, i) => ({ bounds: bounds[i]!, extent: extents[i]!, captionWidth: captions[i]!.length * FS * u * charW * 1.08, role: roles[i]! }));
    layout = arrangeViews(inputs, 34 * u, 12 * u, FS * u);
    const w = layout.box.x1 - layout.box.x0 + 16 * u;
    const h = layout.box.y1 - layout.box.y0 + 16 * u;
    const next = Math.min(maxW / w, maxH / h, 14);
    if (Math.abs(next - scale) / next < 0.002 && pass > 0) break;
    scale = next;
    u = 1 / scale;
  }
  const pad = 8 * u;
  const { box, placements } = layout;
  const vx = box.x0 - pad;
  const vy = -(box.y1 + pad);
  const vw = box.x1 - box.x0 + 2 * pad;
  const vh = box.y1 - box.y0 + 2 * pad;
  const widthPx = Math.round(vw * scale);
  const hatchId = `hatch-${code}`;
  const hatchAngles = [...new Set(views.flatMap((v) => v.items.filter((it) => it[0] === 'hatch').map((it) => (it as [string, number[], number?])[2] ?? 45)))];

  return (
    <figure className={s.sheet}>
      <div className={s.frame}>
        <div className={s.scroll}>
          <svg
            viewBox={`${q(vx)} ${q(vy)} ${q(vw)} ${q(vh)}`}
            className={s.svg}
            style={{ maxWidth: `${widthPx}px`, minWidth: `${Math.min(widthPx, Math.round(widthPx * 0.7), 560)}px` }}
            role="img"
            aria-label={`Drawing ${code}, ${title}: ${views.map((v) => v.name.toLowerCase()).join(', ')} views`}
          >
            <defs>
              {hatchAngles.map((a) => (
                // SVG y points down, so a hatch drawn at a° (counter-clockwise, y up) is rotate(-a)
                <pattern key={a} id={`${hatchId}-${a}`} patternUnits="userSpaceOnUse" width={q(3.4 * u)} height={q(3.4 * u)} patternTransform={`rotate(${90 - a})`}>
                  <line className={s.hatch} x1="0" y1="0" x2="0" y2={q(3.4 * u)} strokeWidth={q(0.7 * u)} />
                </pattern>
              ))}
            </defs>
            {views.map((v, i) => {
              const p = placements[i]!;
              const e = extents[i]!;
              const b = bounds[i]!;
              const cx = (e.x1 > e.x0 ? (e.x0 + e.x1) / 2 : (b.x0 + b.x1) / 2) + p.tx;
              const cy = b.y0 + p.ty - 12 * u - FS * u * 0.85;
              return (
                <g key={`${v.name}-${i}`}>
                  <g transform={`translate(${q(p.tx)} ${q(-p.ty)})`}>{renderItems(v.items, u, label, hatchId)}</g>
                  <text className={s.viewLabel} x={q(cx)} y={q(-cy)} fontSize={q(FS * u)} textAnchor="middle">
                    {v.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <figcaption className={s.foot}>
        <span>
          DWG NO. {code} · {title.toUpperCase()}
        </span>
        <span className={s.notes}>
          <span>{units === 'imperial' ? 'DIMENSIONS IN INCHES (CONVERTED FROM MM)' : 'DIMENSIONS IN MM'}</span>
          <span className={s.projection}>
            THIRD-ANGLE PROJECTION <ThirdAngleSymbol />
          </span>
          <span>DO NOT SCALE DRAWING</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** The sheet re-renders only when its drawing, dimensions, units or titles change. */
export const DrawingSheet = memo(DrawingSheetView);
