/**
 * Lists every "P-123" reference in project prose with the title it points to,
 * so renumbering mistakes are easy to spot. Run: npx tsx scripts/check-refs.ts
 */
import { projects } from '../src/curriculum';
import { projectProse } from '../src/curriculum/validate';

const byNumber = new Map(projects.map((p) => [p.code, p]));
let missing = 0;
for (const p of projects) {
  const refs = new Set<string>();
  for (const { text } of projectProse(p)) for (const m of text.matchAll(/P-\d{3}/g)) refs.add(m[0]);
  for (const r of refs) {
    const target = byNumber.get(r);
    if (!target) missing++;
    console.log(`${p.code} ${p.slug} → ${r} ${target ? target.title : '(missing)'}`);
  }
}
if (missing) {
  console.error(`${missing} reference(s) point to no project.`);
  process.exit(1);
}
