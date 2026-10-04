/**
 * Multiview layout for project drawings, following third-angle projection (ASME Y14.3):
 * TOP above FRONT, BOTTOM below, RIGHT to its right, LEFT to its left, REAR beyond RIGHT.
 * Every view on a sheet shares one scale, and neighbouring views are aligned on the
 * axis they share, so a feature can be traced from one view to the next.
 */
import type { DrawingItem } from '@/curriculum/types';

export type PrincipalView = 'FRONT' | 'TOP' | 'BOTTOM' | 'RIGHT' | 'LEFT' | 'REAR';

/** Which extent a principal view shares with FRONT. */
export const PRINCIPAL: Record<PrincipalView, { shares: 'both' | 'width' | 'height' }> = {
  FRONT: { shares: 'both' },
  TOP: { shares: 'width' },
  BOTTOM: { shares: 'width' },
  RIGHT: { shares: 'height' },
  LEFT: { shares: 'height' },
  REAR: { shares: 'height' },
};

export type ViewRole =
  | { kind: 'principal'; view: PrincipalView; variant: string; sectioned: boolean }
  /** A section that stands in a principal position (e.g. SECTION A-A projected from TOP). */
  | { kind: 'section'; letter: string | null; variant: string }
  /** Sketches, schematics, positions of a mechanism: drawn at the sheet scale, not projected. */
  | { kind: 'diagram'; variant: string }
  | { kind: 'unknown'; variant: string };

/** Views that are not orthographic projections of the part: sketches, schematics, loft guides. */
const DIAGRAM = /^(LAYOUT SKETCH|SKETCH|CONSTRUCTION SKETCH|SCHEMATIC|PROFILE|MIDSHIP SECTION|DETAIL [A-Z])\b/;

/**
 * Reads a view name. Names are upper case: a standard view name, optionally followed by a
 * qualifier in parentheses ("FRONT (M6)", "FRONT (FULL SECTION)"). A qualifier shared by two
 * or more views on a sheet marks a variant group that is laid out on its own; a qualifier on
 * one view only is just a description ("TOP (FOOTPRINT)"). arrangeViews resolves that.
 */
export function viewRole(name: string): ViewRole {
  const m = /^([^(]+?)\s*(?:\((.+)\))?$/.exec(name.trim());
  const base = (m?.[1] ?? name).trim();
  const qualifier = (m?.[2] ?? '').trim();
  const sectionedQualifier = /SECTION/.test(qualifier);
  if (base in PRINCIPAL) return { kind: 'principal', view: base as PrincipalView, variant: sectionedQualifier ? '' : qualifier, sectioned: sectionedQualifier };
  if (DIAGRAM.test(base)) return { kind: 'diagram', variant: qualifier };
  const sec = /^SECTION\s+([A-Z])-\1$/.exec(base);
  if (sec) return { kind: 'section', letter: sec[1]!, variant: qualifier };
  if (/^SECTION\b/.test(base)) return { kind: 'section', letter: null, variant: qualifier };
  return { kind: 'unknown', variant: qualifier };
}

/** Qualifiers used by only one view on the sheet are descriptions, not variant groups. */
export function resolveVariants(roles: ViewRole[]): ViewRole[] {
  const count = new Map<string, number>();
  for (const r of roles) if (r.variant) count.set(r.variant, (count.get(r.variant) ?? 0) + 1);
  return roles.map((r) => (r.variant && (count.get(r.variant) ?? 0) < 2 ? { ...r, variant: '' } : r));
}

export type Box = { x0: number; y0: number; x1: number; y1: number };

/**
 * Extent of the part itself: outlines and hidden lines, not centerlines, center marks or
 * annotation. Used to align views and to check that views agree with each other.
 */
export function geometryExtent(items: DrawingItem[]): Box {
  const b: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const add = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y);
    b.y1 = Math.max(b.y1, y);
  };
  const pts = (f: number[]) => {
    for (let i = 0; i < f.length; i += 2) add(f[i]!, f[i + 1]!);
  };
  for (const it of items) {
    switch (it[0]) {
      case 'r':
      case 'rr':
        if (it[0] === 'r' ? it[5] === 'c' : it[6] === 'c') break;
        add(it[1], it[2]);
        add(it[1] + it[3], it[2] + it[4]);
        break;
      case 'c':
        if (it[4] === 'c') break;
        add(it[1] - it[3], it[2] - it[3]);
        add(it[1] + it[3], it[2] + it[3]);
        break;
      case 'l':
        if (it[5] === 'c') break;
        add(it[1], it[2]);
        add(it[3], it[4]);
        break;
      case 'p':
        if (it[3] === 'c') break;
        pts(it[1]);
        break;
      case 'hatch':
        pts(it[1]);
        break;
      case 'a': {
        if (it[6] === 'c') break;
        const [, cx, cy, r, a0, a1] = it;
        for (let i = 0; i <= 24; i++) {
          const a = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180;
          add(cx + r * Math.cos(a), cy + r * Math.sin(a));
        }
        break;
      }
      case 'ng': {
        if (it[6] === 'c') break;
        const [, n, cx, cy, r, rot] = it;
        for (let j = 0; j < n; j++) {
          const a = ((rot + (360 * j) / n) * Math.PI) / 180;
          add(cx + r * Math.cos(a), cy + r * Math.sin(a));
        }
        break;
      }
      case 'sl':
        if (it[6] === 'c') break;
        add(Math.min(it[1], it[3]) - it[5], Math.min(it[2], it[4]) - it[5]);
        add(Math.max(it[1], it[3]) + it[5], Math.max(it[2], it[4]) + it[5]);
        break;
      case 'el':
        if (it[5] === 'c') break;
        add(it[1] - it[3], it[2] - it[4]);
        add(it[1] + it[3], it[2] + it[4]);
        break;
      default:
        break;
    }
  }
  if (!Number.isFinite(b.x0)) return { x0: 0, y0: 0, x1: 0, y1: 0 };
  return b;
}

/* ───────────────────────────── arranging views on the sheet ───────────────────────────── */

export interface LayoutInput {
  /** Annotation bounds (geometry plus dimensions and notes), model units, y up. */
  bounds: Box;
  /** Part extent, used for alignment. */
  extent: Box;
  /** Width of the view label in model units, centred under the view. */
  captionWidth: number;
  role: ViewRole;
}

export interface Placement {
  /** Translation applied to the view's own coordinates. */
  tx: number;
  ty: number;
}

const overlap = (a: Box, b: Box, gap: number) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;
const shift = (b: Box, p: Placement): Box => ({ x0: b.x0 + p.tx, x1: b.x1 + p.tx, y0: b.y0 + p.ty, y1: b.y1 + p.ty });
const union = (boxes: Box[]): Box =>
  boxes.reduce((u, b) => ({ x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) }), {
    x0: Infinity,
    y0: Infinity,
    x1: -Infinity,
    y1: -Infinity,
  });

/** The box a view occupies including its label underneath. */
export function occupied(v: LayoutInput, captionGap: number, captionHeight: number): Box {
  const cx = (v.extent.x0 + v.extent.x1) / 2;
  return {
    x0: Math.min(v.bounds.x0, cx - v.captionWidth / 2),
    x1: Math.max(v.bounds.x1, cx + v.captionWidth / 2),
    y0: v.bounds.y0 - captionGap - captionHeight,
    y1: v.bounds.y1,
  };
}

/**
 * Places views. Returns a translation per view (same order as the input).
 * `gap` is the clear space between views; caption metrics are in model units.
 */
export function arrangeViews(views: LayoutInput[], gap: number, captionGap: number, captionHeight: number): { placements: Placement[]; box: Box } {
  const occ = views.map((v) => occupied(v, captionGap, captionHeight));
  const placements: Placement[] = views.map(() => ({ tx: 0, ty: 0 }));

  // group by variant: views of one variant form their own projection
  const groups = new Map<string, number[]>();
  views.forEach((v, i) => {
    const key = v.role.variant;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });

  const blocks: { members: number[] }[] = [];
  for (const members of groups.values()) {
    const principal = (name: PrincipalView) => members.find((i) => views[i]!.role.kind === 'principal' && (views[i]!.role as { view: PrincipalView }).view === name);
    let front = principal('FRONT');
    const neighbours = (['TOP', 'BOTTOM', 'RIGHT', 'LEFT', 'REAR'] as PrincipalView[]).filter((n) => principal(n) !== undefined);
    // A section with no FRONT on the sheet stands in the FRONT position when it has a
    // principal neighbour (SECTION A-A below TOP, a pulley section beside its RIGHT view).
    if (front === undefined && neighbours.length) {
      front = members.find((i) => views[i]!.role.kind === 'section');
    }
    const inGrid: number[] = [];
    if (front !== undefined) {
      const F = front;
      placements[F] = { tx: 0, ty: 0 };
      inGrid.push(F);
      const fo = () => shift(occ[F]!, placements[F]!);
      const put = (name: PrincipalView) => {
        const i = principal(name);
        if (i === undefined) return;
        const v = views[i]!;
        const f = views[F]!;
        let p: Placement = { tx: 0, ty: 0 };
        switch (name) {
          case 'TOP':
            p = { tx: f.extent.x0 - v.extent.x0, ty: fo().y1 + gap - occ[i]!.y0 };
            break;
          case 'BOTTOM':
            p = { tx: f.extent.x0 - v.extent.x0, ty: fo().y0 - gap - occ[i]!.y1 };
            break;
          case 'RIGHT':
            p = { tx: fo().x1 + gap - occ[i]!.x0, ty: f.extent.y0 - v.extent.y0 };
            break;
          case 'LEFT':
            p = { tx: fo().x0 - gap - occ[i]!.x1, ty: f.extent.y0 - v.extent.y0 };
            break;
          case 'REAR': {
            const right = principal('RIGHT');
            const anchor = right !== undefined ? shift(occ[right]!, placements[right]!) : fo();
            p = { tx: anchor.x1 + gap - occ[i]!.x0, ty: f.extent.y0 - v.extent.y0 };
            break;
          }
        }
        // keep clear of anything already placed: side views move sideways, others vertically
        for (let guard = 0; guard < 20; guard++) {
          const box = shift(occ[i]!, p);
          const hit = inGrid.find((j) => overlap(box, shift(occ[j]!, placements[j]!), gap * 0.5));
          if (hit === undefined) break;
          const other = shift(occ[hit]!, placements[hit]!);
          if (name === 'RIGHT' || name === 'REAR') p = { ...p, tx: p.tx + (other.x1 + gap - box.x0) };
          else if (name === 'LEFT') p = { ...p, tx: p.tx - (box.x1 + gap - other.x0) };
          else if (name === 'TOP') p = { ...p, ty: p.ty + (other.y1 + gap - box.y0) };
          else p = { ...p, ty: p.ty - (box.y1 + gap - other.y0) };
        }
        placements[i] = p;
        inGrid.push(i);
      };
      put('TOP');
      put('BOTTOM');
      put('RIGHT');
      put('LEFT');
      put('REAR');
    }
    const rest = members.filter((i) => !inGrid.includes(i));
    if (inGrid.length) blocks.push({ members: inGrid });
    for (const i of rest) blocks.push({ members: [i] });
  }

  // Blocks (a projection group, or a single view) go side by side when they fit, otherwise in rows.
  const blockBox = (b: { members: number[] }) => union(b.members.map((i) => shift(occ[i]!, placements[i]!)));
  const moveBlock = (b: { members: number[] }, dx: number, dy: number) => {
    for (const i of b.members) placements[i] = { tx: placements[i]!.tx + dx, ty: placements[i]!.ty + dy };
  };
  if (blocks.length) {
    // One row when it is not much wider than tall; otherwise rows of similar width.
    const boxes = blocks.map(blockBox);
    const widths = boxes.map((b) => b.x1 - b.x0);
    const heights = boxes.map((b) => b.y1 - b.y0);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (blocks.length - 1);
    const maxH = Math.max(...heights);
    const rowLimit = Math.max(Math.max(...widths), totalW > maxH * 3.2 ? totalW / Math.ceil(totalW / (maxH * 2.4)) : totalW);
    const rows: number[][] = [[]];
    let x = 0;
    blocks.forEach((_, k) => {
      if (x > 0 && x + widths[k]! > rowLimit + 0.01) {
        rows.push([]);
        x = 0;
      }
      rows[rows.length - 1]!.push(k);
      x += widths[k]! + gap;
    });
    // bottom-align the views in a row so their labels line up
    let rowTop = 0;
    for (const row of rows) {
      const rowHeight = Math.max(...row.map((k) => heights[k]!));
      let rx = 0;
      for (const k of row) {
        moveBlock(blocks[k]!, rx - boxes[k]!.x0, rowTop - rowHeight - boxes[k]!.y0);
        rx += widths[k]! + gap;

      }
      rowTop -= rowHeight + gap;
    }
  }
  const box = union(views.map((_, i) => shift(occ[i]!, placements[i]!)));
  return { placements, box };
}
