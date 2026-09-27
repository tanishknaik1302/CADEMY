import { curriculum } from '../src/curriculum';
import { validateCurriculum } from '../src/curriculum/validate';

const { errors, warnings } = validateCurriculum(curriculum);
const byLevel = [1, 2, 3, 4, 5].map((l) => `L${l}: ${curriculum.projects.filter((p) => p.level === l).length}`).join('  ');

console.log(
  `Curriculum: ${curriculum.projects.length} projects (${byLevel}), ${curriculum.skills.length} skills, ` +
    `${curriculum.modules.length} modules, ${curriculum.quizzes.length} quizzes, ${curriculum.assessments.length} assessments.`,
);
if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  ⚠ ${w.where}: ${w.message}`);
}
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e.where}: ${e.message}`);
  process.exit(1);
}
console.log('\nCurriculum valid.');
