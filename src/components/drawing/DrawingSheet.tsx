/**
 * Renders a project drawing (canonical mm, y up) as SVG. Dimension labels are
 * resolved from the project's dimension table, so drawings, instructions and
 * validation always show the same numbers, in the learner's units.
 */
import type { ReactNode } from 'react';
import type { DimensionSpec, DrawingItem, DrawingSpec, DrawingView } from '@/curriculum/types';
import { formatDimensionValue, type UnitSystem } from '@/lib/units';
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

type Bounds = { x0: number; y0: number; x1: number; y1: number };

function extend(b: Bounds, x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  b.x0 = Math.min(b.x0, x);
  b.x1 = Math.max(b.x1, x);
  b.y0 = Math.min(b.y0, y);
  b.y1 = Math.max(b.y1, y);
}

function geometryBounds(items: DrawingItem[]): Bounds {
  const b: Bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const pts = (f: number[]) => {
    for (let i = 0; i < f.length; i += 2) extend(b, f[i]!, f[i + 1]!);
  };
  for (const it of items) {
    switch (it[0]) {
      case 'r':
      case 'rr':
        extend(b, it[1], it[2]);
        extend(b, it[1] + it[3], it[2] + it[4]);
        break;
      case 'c':
        extend(b, it[1] - it[3], it[2] - it[3]);
        extend(b, it[1] + it[3], it[2] + it[3]);
        break;
      case 'l':
      case 'cl':
        extend(b, it[1], it[2]);
        extend(b, it[3], it[4]);
        break;
      case 'p':
      case 'hatch':
        pts(it[1]);
        break;
      case 'a':
        pts(arcPts(it[1], it[2], it[3], it[4], it[5], 24));
        break;
      case 'ng':
        extend(b, it[2] - it[4], it[3] - it[4]);
        extend(b, it[2] + it[4], it[3] + it[4]);
        break;
      case 'sl':
        extend(b, Math.min(it[1], it[3]) - it[5], Math.min(it[2], it[4]) - it[5]);
        extend(b, Math.max(it[1], it[3]) + it[5], Math.max(it[2], it[4]) + it[5]);
        break;
      case 'el':
        extend(b, it[1] - it[3], it[2] - it[4]);
        extend(b, it[1] + it[3], it[2] + it[4]);
        break;
      case 'cm':
        extend(b, it[1] - it[3] / 2, it[2] - it[3] / 2);
        extend(b, it[1] + it[3] / 2, it[2] + it[3] / 2);
        break;
      default:
        break;
    }
  }
  if (!Number.isFinite(b.x0)) return { x0: 0, y0: 0, x1: 10, y1: 10 };
  return b;
}

function annotationBounds(items: DrawingItem[], base: Bounds, u: number, label: (s?: string) => string): Bounds {
  const b = { ...base };
  const fs = 11 * u;
  const tw = (str: string, m = 1) => str.length * fs * m * 0.62;
  for (const it of items) {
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
        const [, cx, cy, r, an] = it;
        const L = label(it[5]) || (it[0] === 'dd' ? `Ø${fmtAuto(2 * r)}` : `R${fmtAuto(r)}`);
        const o = [Math.cos(rad(an)), Math.sin(rad(an))] as const;
        const qx = cx + o[0] * (r + 16 * u);
        const qy = cy + o[1] * (r + 16 * u);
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
        const [, x1, y1, x2, y2] = it;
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
      default:
        break;
    }
  }
  return b;
}

function fmtAuto(n: number) {
  return String(Number(n.toFixed(2)));
}

export function DrawingViewSvg({ view, label, idPrefix, maxWidth = 460, maxHeight = 320 }: { view: DrawingView; label: (s?: string) => string; idPrefix: string; maxWidth?: number; maxHeight?: number }) {
  const items = view.items;
  const geo = geometryBounds(items);
  let u = 1;
  let scale = 1;
  let B = geo;
  for (let pass = 0; pass < 3; pass++) {
    B = annotationBounds(items, geo, u, label);
    const bw = B.x1 - B.x0 || 1;
    const bh = B.y1 - B.y0 || 1;
    scale = Math.min(maxWidth / bw, maxHeight / bh, 14);
    u = 1 / scale;
  }
  B = annotationBounds(items, geo, u, label);
  const pad = 8 * u;
  const vx = B.x0 - pad;
  const vy = -(B.y1 + pad);
  const vw = B.x1 - B.x0 + 2 * pad;
  const vh = B.y1 - B.y0 + 2 * pad;
  const fs = 11 * u;
  const hatchId = `${idPrefix}-hatch`;

  const style = (st?: string) => {
    switch (st) {
      case 'h':
        return { className: s.hidden, strokeWidth: q(0.9 * u), strokeDasharray: `${q(4 * u)} ${q(2.5 * u)}` };
      case 'c':
        return { className: s.center, strokeWidth: q(0.7 * u), strokeDasharray: `${q(11 * u)} ${q(2.5 * u)} ${q(2 * u)} ${q(2.5 * u)}` };
      case 't':
        return { className: s.thin, strokeWidth: q(0.8 * u) };
      default:
        // pathLength normalises every outline to length 1 so the CSS draw-on animation works for any shape.
        return { className: s.visible, strokeWidth: q(1.5 * u), pathLength: 1 };
    }
  };
  const pts = (f: number[]) => {
    const out: string[] = [];
    for (let i = 0; i < f.length; i += 2) out.push(`${q(f[i]!)},${q(-f[i + 1]!)}`);
    return out.join(' ');
  };
  const dimLine = (key: string, x1: number, y1: number, x2: number, y2: number) => (
    <line key={key} className={s.dim} strokeWidth={q(0.7 * u)} x1={q(x1)} y1={q(-y1)} x2={q(x2)} y2={q(-y2)} />
  );
  const arrow = (key: string, x: number, y: number, dx: number, dy: number) => {
    const L = 7 * u;
    const w = 2.1 * u;
    const n = Math.hypot(dx, dy) || 1;
    const ux = dx / n;
    const uy = dy / n;
    const bx = x - ux * L;
    const by = y - uy * L;
    return <polygon key={key} className={s.arrow} points={`${q(x)},${q(-y)} ${q(bx - uy * w)},${q(-(by + ux * w))} ${q(bx + uy * w)},${q(-(by - ux * w))}`} />;
  };
  const text = (key: string, x: number, y: number, str: string, anchor: 'start' | 'middle' | 'end' = 'middle', cls = s.dimText, m = 1, rotate?: number) => (
    <text key={key} className={cls} x={q(x)} y={q(-y)} fontSize={q(fs * m)} textAnchor={anchor} transform={rotate !== undefined ? `rotate(${rotate} ${q(x)} ${q(-y)})` : undefined}>
      {str}
    </text>
  );

  const out: ReactNode[] = [];
  items.forEach((it, i) => {
    const k = `${i}`;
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
        out.push(<polygon key={k} points={pts(it[1])} fill={`url(#${hatchId})`} {...style()} />);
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
        const w = L.length * fs * 0.62;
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
        const w = L.length * fs * 0.62;
        if (span > 16 * u) out.push(dimLine(`${k}d`, xl, a, xl, b), arrow(`${k}a1`, xl, a, 0, -1), arrow(`${k}a2`, xl, b, 0, 1));
        else out.push(dimLine(`${k}d`, xl, a - 10 * u, xl, b + 10 * u), arrow(`${k}a1`, xl, a, 0, 1), arrow(`${k}a2`, xl, b, 0, -1));
        const ty = span > w + 6 * u ? (a + b) / 2 : b + 12 * u + w / 2;
        out.push(text(`${k}t`, xl - 3 * u, ty, L, 'middle', s.dimText, 1, -90));
        break;
      }
      case 'dd':
      case 'dr': {
        const [, cx, cy, r, an] = it;
        const L = label(it[5]) || (it[0] === 'dd' ? `Ø${fmtAuto(2 * r)}` : `R${fmtAuto(r)}`);
        const o = [Math.cos(rad(an)), Math.sin(rad(an))] as const;
        const px = cx + o[0] * r;
        const py = cy + o[1] * r;
        const qx = cx + o[0] * (r + 16 * u);
        const qy = cy + o[1] * (r + 16 * u);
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
        const [, x1, y1, x2, y2] = it;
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
      default:
        break;
    }
  });

  const widthPx = Math.round(vw * scale);
  return (
    <svg viewBox={`${q(vx)} ${q(vy)} ${q(vw)} ${q(vh)}`} width={widthPx} className={s.svg} style={{ maxWidth: `${widthPx}px` }} role="img" aria-label={`${view.name} view`}>
      <defs>
        <pattern id={hatchId} patternUnits="userSpaceOnUse" width={q(3.2 * u)} height={q(3.2 * u)} patternTransform="rotate(45)">
          <line className={s.hatch} x1="0" y1="0" x2="0" y2={q(3.2 * u)} strokeWidth={q(0.7 * u)} />
        </pattern>
      </defs>
      {out}
    </svg>
  );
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

export function DrawingSheet({ drawing, dims, units, code, title, compact }: { drawing: DrawingSpec; dims: DimensionSpec[]; units: UnitSystem; code: string; title: string; compact?: boolean }) {
  const label = makeLabelResolver(dims, units);
  return (
    <figure className={s.sheet}>
      <div className={s.frame}>
        <div className={s.views}>
          {drawing.views.map((v, i) => (
            <figure className={s.view} key={`${v.name}-${i}`}>
              <div className={s.viewScroll}>
                <DrawingViewSvg view={v} label={label} idPrefix={`${code}-${i}`} maxWidth={compact ? 320 : 460} maxHeight={compact ? 200 : 320} />
              </div>
              <figcaption className={s.caption}>{v.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <figcaption className={s.foot}>
        <span>
          DWG {code} · {title.toUpperCase()}
        </span>
        <span>UNITS {units === 'imperial' ? 'INCH (CONVERTED FROM MM)' : 'MM'} · VIEWS NOT TO SCALE WITH EACH OTHER</span>
      </figcaption>
    </figure>
  );
}
