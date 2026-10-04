/**
 * Checks every project drawing against its own dimension table:
 *   · a dimension whose label names one value ({key}, Ø{key}, R{key}, 4X Ø{key} …) must
 *     span exactly that value in the geometry it is attached to;
 *   · views that share an axis in third-angle projection must agree: FRONT and TOP have the
 *     same width, FRONT and the side views the same height;
 *   · view names must be standard (FRONT, TOP, RIGHT, LEFT, BOTTOM, REAR, SECTION …, DETAIL …);
 *   · labels use one notation (ASME Y14.5 style: 4X, THRU, Ø, R).
 * Run: npx tsx scripts/audit-drawings.ts          (exit code 1 when anything is wrong)
 */
import { projects } from '../src/curriculum';
import type { DimensionSpec, DrawingItem, DrawingView } from '../src/curriculum/types';
import { geometryExtent, PRINCIPAL, resolveVariants, viewRole } from '../src/components/drawing/layout';

const TOL = 0.011;
const problems: string[] = [];
const warn = (code: string, view: string, msg: string) => problems.push(`${code} [${view}] ${msg}`);

/** The single dimension a label refers to, if the label is a plain callout of one value. */
function singleKey(label: string | undefined): { key: string; form: 'linear' | 'dia' | 'rad' } | null {
  if (!label) return null;
  const keys = [...label.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1]!);
  if (keys.length !== 1) return null;
  // strip count prefix (4X, 2×, {n}X), THRU/DEEP/TYP suffixes and the like
  const core = label
    .replace(/^\s*(\d+|\{[A-Za-z0-9_]+\})\s*[X×]\s*/u, '')
    .replace(/\s+(THRU|TYP|EQ SP|AT RIM START|DEEP).*$/u, '')
    .trim();
  if (core === `{${keys[0]}}`) return { key: keys[0]!, form: 'linear' };
  if (core === `Ø{${keys[0]}}`) return { key: keys[0]!, form: 'dia' };
  if (core === `R{${keys[0]}}`) return { key: keys[0]!, form: 'rad' };
  return null;
}

function checkView(code: string, view: DrawingView, dims: Map<string, DimensionSpec>) {
  for (const it of view.items as DrawingItem[]) {
    const label = (it[0] === 'dh' || it[0] === 'dv' ? it[6] : it[0] === 'dd' || it[0] === 'dr' ? it[5] : it[0] === 'da' ? it[6] : it[0] === 'ld' ? it[5] : it[0] === 't' ? it[3] : undefined) as string | undefined;
    if (label) {
      // ASME Y14.5: "4X" for a count of features and "3 X 45°" for "by". Metric thread sizes keep
      // their ISO designation ("M8 × 1.25"), so the multiplication sign after M8 is left alone.
      const withoutThreads = label.replace(/M\d+(\.\d+)?\s*×\s*(\d+(\.\d+)?|\{[A-Za-z0-9_]+\})/g, '');
      if (/×/u.test(withoutThreads)) warn(code, view.name, `"×" in "${label}": write counts as "4X" and sizes as "3 X 45°"`);
      // Drawing notes are capitals; {tokens} are dimension names, not text.
      // (a single-letter unknown such as "h = ?" keeps the symbol the project text uses)
      if (!/^[a-z] = \?$/.test(label) && /[a-z]/.test(label.replace(/\{[A-Za-z0-9_]+\}/g, ''))) warn(code, view.name, `lower-case note "${label}"`);
      for (const m of label.matchAll(/\{([A-Za-z0-9_]+)\}/g)) if (!dims.has(m[1]!)) warn(code, view.name, `label "${label}" names unknown dimension ${m[1]}`);
    }
    const ref = singleKey(label);
    if (!ref) continue;
    const d = dims.get(ref.key);
    if (!d || (d.kind !== 'length' && d.kind !== 'angle')) continue;
    let measured: number | null = null;
    switch (it[0]) {
      case 'dh':
        measured = Math.abs(it[3] - it[1]);
        break;
      case 'dv':
        measured = Math.abs(it[4] - it[2]);
        break;
      case 'dd':
        measured = ref.form === 'dia' ? 2 * it[3] : null;
        break;
      case 'dr':
        measured = ref.form === 'rad' ? it[3] : null;
        break;
      case 'da':
        measured = Math.abs(it[5] - it[4]);
        break;
      default:
        break;
    }
    if (measured !== null && Math.abs(measured - d.value) > TOL) {
      warn(code, view.name, `${it[0]} labelled "${label}" spans ${+measured.toFixed(3)} but ${ref.key} = ${d.value}`);
    }
  }
}

let drawings = 0;
for (const p of projects) {
  if (!p.drawing) continue;
  drawings++;
  const dims = new Map(p.dimensions.map((d) => [d.key, d]));
  const resolved = resolveVariants(p.drawing.views.map((v) => viewRole(v.name)));
  const roles = p.drawing.views.map((v, i) => ({ v, role: resolved[i]!, ext: geometryExtent(v.items) }));
  for (const { v, role } of roles) {
    checkView(p.code, v, dims);
    if (role.kind === 'unknown') warn(p.code, v.name, 'non-standard view name');
  }
  const front = roles.find((r) => r.role.kind === 'principal' && r.role.view === 'FRONT');
  if (front) {
    const fw = front.ext.x1 - front.ext.x0;
    const fh = front.ext.y1 - front.ext.y0;
    for (const r of roles) {
      if (r === front || r.role.kind !== 'principal' || r.role.variant !== front.role.variant) continue;
      const w = r.ext.x1 - r.ext.x0;
      const h = r.ext.y1 - r.ext.y0;
      const axis = PRINCIPAL[r.role.view].shares;
      if (axis === 'width' && Math.abs(w - fw) > TOL) warn(p.code, r.v.name, `width ${+w.toFixed(3)} ≠ FRONT width ${+fw.toFixed(3)}`);
      if (axis === 'height' && Math.abs(h - fh) > TOL) warn(p.code, r.v.name, `height ${+h.toFixed(3)} ≠ FRONT height ${+fh.toFixed(3)}`);
    }
  }
}

console.log(`${drawings} drawings checked.`);
if (problems.length) {
  console.log(problems.join('\n'));
  console.error(`${problems.length} problem(s).`);
  process.exit(1);
}
console.log('No problems.');
