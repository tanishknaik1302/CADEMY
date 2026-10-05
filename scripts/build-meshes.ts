/**
 * Builds the ready-made part meshes (see src/lib/model3d/mesh-file.ts): the jet and every course
 * part that has a model, from the curriculum's own dimensions. Writes public/models/<key>.bin
 * (gzipped) and public/models/index.json listing them. Runs before `next build` and `next dev`.
 *
 * Only missing meshes are built, unless the building code itself (or the three.js libraries it
 * uses) changed since the last run: then everything is rebuilt. Files for parts that no longer
 * exist are removed. The output is not committed; every deployment makes its own.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildPartMesh } from '../src/components/model3d/mesh-build';
import { curriculum } from '../src/curriculum';
import { MODELS, modelFor } from '../src/curriculum/models';
import { jetModel } from '../src/lib/model3d/jet';
import { encodeMesh, meshKey } from '../src/lib/model3d/mesh-file';
import type { ModelSpec } from '../src/lib/model3d/spec';

const ROOT = process.cwd(); // npm runs scripts from the project folder
const OUT = join(ROOT, 'public', 'models');
const INDEX = join(OUT, 'index.json');

/** A fingerprint of everything that decides what a mesh looks like, apart from the part's features. */
function builderFingerprint() {
  const h = createHash('sha256');
  for (const file of ['src/lib/model3d/build.ts', 'src/components/model3d/mesh-build.ts', 'src/lib/model3d/mesh-file.ts']) h.update(readFileSync(join(ROOT, file)));
  const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')) as { packages?: Record<string, { version?: string }> };
  for (const pkg of ['three', 'three-bvh-csg', 'three-mesh-bvh']) h.update(`${pkg}@${lock.packages?.[`node_modules/${pkg}`]?.version ?? '?'}`);
  return h.digest('hex').slice(0, 16);
}

function main() {
  const started = Date.now();
  const specs = new Map<string, { name: string; spec: ModelSpec }>();
  const add = (name: string, spec: ModelSpec | null) => {
    if (spec) specs.set(meshKey(spec), { name, spec });
  };
  add('jet', jetModel());
  for (const slug of Object.keys(MODELS)) {
    const project = curriculum.projects.find((p) => p.slug === slug);
    if (project) add(slug, modelFor(slug, project.dimensions));
  }

  const builder = builderFingerprint();
  let previous: { builder?: string } = {};
  try {
    previous = JSON.parse(readFileSync(INDEX, 'utf8')) as { builder?: string };
  } catch {
    // first run
  }
  if (previous.builder !== builder && existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  let built = 0;
  for (const [key, { name, spec }] of specs) {
    const file = join(OUT, `${key}.bin`);
    if (existsSync(file)) continue;
    try {
      writeFileSync(file, gzipSync(encodeMesh(buildPartMesh(spec)), { level: 9 }));
      built++;
    } catch (error) {
      // that part is then built in the browser, as before
      console.warn(`[meshes] ${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const have = new Set([...specs.keys()].filter((k) => existsSync(join(OUT, `${k}.bin`))));
  for (const f of readdirSync(OUT)) {
    if (f.endsWith('.bin') && !have.has(f.slice(0, -4))) rmSync(join(OUT, f));
  }
  writeFileSync(INDEX, JSON.stringify({ builder, meshes: [...have].sort() }));
  console.log(`[meshes] ${have.size} ready-made meshes (${built} built) in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

main();
