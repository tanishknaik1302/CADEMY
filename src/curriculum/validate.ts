/**
 * Curriculum validation. Run by `npm run validate:curriculum` (part of `npm run build`)
 * and by the test suite. Errors fail the build; warnings are reported.
 */
import { INDEPENDENCE_ORDER } from './types';
import type {
  AchievementSource,
  AssessmentSource,
  CourseSource,
  DrawingItem,
  ModuleSource,
  ProjectSource,
  QuestionSource,
  QuizSource,
  SkillCategorySource,
  SkillSource,
} from './types';

export interface CurriculumInput {
  categories: SkillCategorySource[];
  skills: SkillSource[];
  courses: CourseSource[];
  modules: ModuleSource[];
  projects: ProjectSource[];
  quizzes: QuizSource[];
  assessments: AssessmentSource[];
  achievements: AchievementSource[];
}

export interface Issue {
  level: 'error' | 'warning';
  where: string;
  message: string;
}

export const DIM_TOKEN = /\{\{dim:([A-Za-z0-9_]+)\}\}/g;
export const SKILL_TOKEN = /\{\{skill:([a-z0-9-]+)\}\}/g;
const ANY_DOUBLE_TOKEN = /\{\{([^}]*)\}\}/g;
export const LABEL_TOKEN = /\{([A-Za-z0-9_]+)\}/g;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DIMENSION_ITEMS = new Set(['dh', 'dv', 'dd', 'dr', 'da']);

export function measuredValue(item: DrawingItem): number | null {
  switch (item[0]) {
    case 'dh':
      return Math.abs(item[3] - item[1]);
    case 'dv':
      return Math.abs(item[4] - item[2]);
    case 'dd':
      return 2 * item[3];
    case 'dr':
      return item[3];
    case 'da':
      return Math.abs(item[5] - item[4]);
    default:
      return null;
  }
}

/**
 * Dimension-table keys that a drawing annotation measures. Their value must equal the drawn
 * geometry, so they cannot change without redrawing the lines.
 */
export function drawnDimensionKeys(p: { dimensions: { key: string; kind: string }[]; drawing?: { views: { items: DrawingItem[] }[] } | null }): Set<string> {
  const counts = new Set(p.dimensions.filter((d) => d.kind === 'count').map((d) => d.key));
  const out = new Set<string>();
  for (const view of p.drawing?.views ?? []) {
    for (const item of view.items) {
      if (!DIMENSION_ITEMS.has(item[0]) || measuredValue(item) === null) continue;
      const label = labelOf(item);
      const sized = label ? [...label.matchAll(LABEL_TOKEN)].map((m) => m[1]!).filter((k) => !counts.has(k)) : [];
      if (sized.length === 1) out.add(sized[0]!);
    }
  }
  return out;
}

function labelOf(item: DrawingItem): string | undefined {
  switch (item[0]) {
    case 'dh':
    case 'dv':
      return item[6];
    case 'dd':
    case 'dr':
      return item[5];
    case 'da':
      return item[6];
    case 'ld':
      return item[5];
    case 't':
      return item[3];
    default:
      return undefined;
  }
}

export function projectProse(p: ProjectSource): { field: string; text: string }[] {
  const out: { field: string; text: string }[] = [
    { field: 'summary', text: p.summary },
    { field: 'brief', text: p.brief },
    { field: 'solution', text: p.solution },
  ];
  p.requirements.forEach((t, i) => out.push({ field: `requirements[${i}]`, text: t }));
  p.constraints.forEach((t, i) => out.push({ field: `constraints[${i}]`, text: t }));
  p.learningObjectives.forEach((t, i) => out.push({ field: `learningObjectives[${i}]`, text: t }));
  p.engineeringObjectives.forEach((t, i) => out.push({ field: `engineeringObjectives[${i}]`, text: t }));
  p.steps.forEach((s, i) => {
    out.push({ field: `steps[${i}].title`, text: s.title });
    out.push({ field: `steps[${i}].body`, text: s.body });
  });
  p.hints.forEach((t, i) => out.push({ field: `hints[${i}]`, text: t }));
  p.commonMistakes.forEach((m, i) => {
    out.push({ field: `commonMistakes[${i}].mistake`, text: m.mistake });
    out.push({ field: `commonMistakes[${i}].fix`, text: m.fix });
  });
  p.checklist.forEach((c, i) => out.push({ field: `checklist[${i}]`, text: c.text }));
  p.extensions.forEach((t, i) => out.push({ field: `extensions[${i}]`, text: t }));
  p.evidence.forEach((e, i) => {
    out.push({ field: `evidence[${i}].label`, text: e.label });
    out.push({ field: `evidence[${i}].help`, text: e.help });
  });
  return out;
}

export function validateCurriculum(c: CurriculumInput): { errors: Issue[]; warnings: Issue[] } {
  const issues: Issue[] = [];
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });
  const warn = (where: string, message: string) => issues.push({ level: 'warning', where, message });

  /* categories & skills */
  const categorySlugs = new Set<string>();
  for (const cat of c.categories) {
    if (categorySlugs.has(cat.slug)) err(`category:${cat.slug}`, 'Duplicate category slug.');
    categorySlugs.add(cat.slug);
  }
  const skillSlugs = new Set<string>();
  for (const s of c.skills) {
    const where = `skill:${s.slug}`;
    if (!SLUG.test(s.slug)) err(where, 'Invalid slug.');
    if (skillSlugs.has(s.slug)) err(where, 'Duplicate skill slug.');
    skillSlugs.add(s.slug);
    if (!categorySlugs.has(s.category)) err(where, `Unknown category "${s.category}".`);
    if (![1, 2, 3, 4, 5].includes(s.tier)) err(where, 'Tier must be 1–5.');
    const l = s.lesson;
    for (const [k, val] of Object.entries({ explanation: l.explanation, why: l.why, whenToUse: l.whenToUse, whenNotToUse: l.whenNotToUse, miniExercise: l.miniExercise, advancedApplication: l.advancedApplication, onshapeLocation: l.onshapeLocation, summary: s.summary })) {
      if (!val || val.trim().length < 10) err(where, `Lesson field "${k}" is missing or too short.`);
    }
    if (l.commonMistakes.length < 1) err(where, 'Lesson needs at least one common mistake.');
    if (l.guidedExample.length < 2) err(where, 'Lesson guided example needs at least two steps.');
    if (!(l.minutes > 0)) err(where, 'Lesson minutes must be positive.');
  }
  for (const cat of c.categories) {
    if (!c.skills.some((s) => s.category === cat.slug)) err(`category:${cat.slug}`, 'Category has no skills.');
  }

  /* structure */
  const courseSlugs = new Map(c.courses.map((co) => [co.slug, co]));
  const levels = new Set<number>();
  for (const co of c.courses) {
    if (levels.has(co.level)) err(`course:${co.slug}`, 'Duplicate level.');
    levels.add(co.level);
  }
  const moduleMap = new Map<string, ModuleSource>();
  for (const m of c.modules) {
    if (moduleMap.has(m.slug)) err(`module:${m.slug}`, 'Duplicate module slug.');
    moduleMap.set(m.slug, m);
    if (!courseSlugs.has(m.course)) err(`module:${m.slug}`, `Unknown course "${m.course}".`);
  }

  /* projects */
  const projectIndex = new Map<string, number>();
  c.projects.forEach((p, i) => {
    if (projectIndex.has(p.slug)) err(`project:${p.slug}`, 'Duplicate project slug.');
    projectIndex.set(p.slug, i);
  });
  const introducedAt = new Map<string, number>();
  let previousLevel = 0;
  let previousInModule: ProjectSource | undefined;

  c.projects.forEach((p, i) => {
    const where = `project:${p.slug}`;
    if (!SLUG.test(p.slug)) err(where, 'Invalid slug.');
    const mod = moduleMap.get(p.module);
    if (!mod) err(where, `Unknown module "${p.module}".`);
    const level = mod ? courseSlugs.get(mod.course)?.level ?? 0 : 0;
    if (level < previousLevel) err(where, 'Projects must be ordered by level.');
    previousLevel = Math.max(previousLevel, level);

    if (!Number.isInteger(p.difficulty) || p.difficulty < 1 || p.difficulty > 10) err(where, 'Difficulty must be an integer 1–10.');
    if (!Number.isInteger(p.minutes) || p.minutes <= 0) err(where, 'Estimated minutes must be a positive integer.');
    if (!INDEPENDENCE_ORDER.includes(p.independence)) err(where, 'Invalid independence level.');
    if (p.title.trim().length < 3) err(where, 'Missing title.');
    if (p.summary.trim().length < 15) err(where, 'Missing or too-short summary.');
    if (p.brief.trim().length < 40) err(where, 'Missing or too-short brief (description).');
    if (p.learningObjectives.length < 1) err(where, 'At least one learning objective is required.');
    if (p.engineeringObjectives.length < 1) err(where, 'At least one engineering objective is required.');
    if (p.requirements.length < 1) err(where, 'At least one requirement is required.');
    if (p.onshapeConcepts.length < 1) err(where, 'List the Onshape concepts used.');
    if (p.hints.length !== 4 || p.hints.some((h) => h.trim().length < 20)) err(where, 'Exactly four substantive hints are required.');
    if (p.commonMistakes.length < 1) err(where, 'At least one common mistake is required.');
    if (p.checklist.length < 2) err(where, 'Validation checklist needs at least two items.');
    if (p.extensions.length < 1) err(where, 'At least one extension challenge is required.');
    if (p.solution.trim().length < 60) err(where, 'Solution explanation is missing or too short.');

    const stepCount = p.steps.length;
    if ((p.independence === 'tutorial' || p.independence === 'guided') && stepCount < 3) err(where, `${p.independence} projects need at least 3 steps.`);
    if (p.independence === 'partial' && (stepCount < 2 || stepCount > 8)) err(where, 'Partially guided projects need 2–8 milestone steps.');
    if (['independent', 'challenge', 'capstone'].includes(p.independence) && stepCount > 0) err(where, `${p.independence} projects must not include steps.`);
    if (['challenge', 'capstone'].includes(p.independence) && !p.checklist.some((x) => x.deliverable)) err(where, 'Challenges and capstones need at least one deliverable.');
    if (level >= 3 && p.independence === 'tutorial') warn(where, 'Full tutorials above level 2 undermine the progression.');

    // checklist ids
    const ids = new Set<string>();
    for (const item of p.checklist) {
      if (ids.has(item.id)) err(where, `Duplicate checklist id "${item.id}".`);
      ids.add(item.id);
    }

    // dimensions
    const dimMap = new Map<string, number>();
    const countKeys = new Set<string>();
    for (const dmn of p.dimensions) {
      if (dimMap.has(dmn.key)) err(where, `Duplicate dimension key "${dmn.key}".`);
      if (!Number.isFinite(dmn.value)) err(where, `Dimension "${dmn.key}" is not a finite number.`);
      if (dmn.kind === 'length' && dmn.value <= 0) err(where, `Length "${dmn.key}" must be positive.`);
      if (dmn.kind === 'count') {
        countKeys.add(dmn.key);
        if (!Number.isInteger(dmn.value) || dmn.value < 1) err(where, `Count "${dmn.key}" must be a positive integer.`);
      }
      dimMap.set(dmn.key, dmn.value);
    }

    // prose tokens
    for (const { field, text } of projectProse(p)) {
      for (const m of text.matchAll(ANY_DOUBLE_TOKEN)) {
        const token = m[1] ?? '';
        if (token.startsWith('dim:')) {
          if (!dimMap.has(token.slice(4))) err(where, `${field}: unknown dimension token {{${token}}}.`);
        } else if (token.startsWith('skill:')) {
          if (!skillSlugs.has(token.slice(6))) err(where, `${field}: unknown skill token {{${token}}}.`);
        } else {
          err(where, `${field}: unknown token {{${token}}}.`);
        }
      }
    }

    // drawing
    if (p.drawing) {
      p.drawing.views.forEach((view, vi) => {
        view.items.forEach((item, ii) => {
          const iw = `${where} drawing ${view.name}[${ii}]`;
          for (const x of item) if (typeof x === 'number' && !Number.isFinite(x)) err(iw, 'Non-finite coordinate.');
          const label = labelOf(item);
          const tokens = label ? [...label.matchAll(LABEL_TOKEN)].map((m) => m[1]!) : [];
          for (const t of tokens) if (!dimMap.has(t)) err(iw, `Label token {${t}} is not in the dimension table.`);
          if (DIMENSION_ITEMS.has(item[0])) {
            const measured = measuredValue(item);
            const sized = tokens.filter((t) => !countKeys.has(t));
            if (sized.length === 1 && measured !== null) {
              const expected = dimMap.get(sized[0]!);
              if (expected !== undefined && Math.abs(measured - expected) > Math.max(1e-6, Math.abs(expected) * 1e-9)) {
                err(iw, `Drawing geometry measures ${measured.toFixed(4)} but {${sized[0]}} = ${expected}. Drawing and dimension table disagree.`);
              }
            } else if (sized.length === 0) {
              warn(iw, `Dimension "${label ?? '(auto)'}" is not tied to a dimension-table entry.`);
            } else {
              err(iw, 'A dimension annotation may reference only one measured dimension (plus optional counts).');
            }
          }
        });
        if (vi > 6) warn(where, 'More than seven drawing views.');
      });
    }

    // evidence
    const evIds = new Set<string>();
    for (const e of p.evidence) {
      if (evIds.has(e.id)) err(where, `Duplicate evidence id "${e.id}".`);
      evIds.add(e.id);
      if (e.kind !== 'url') {
        const hasRange = e.min !== undefined || e.max !== undefined;
        if (e.expected === undefined && !hasRange) err(where, `Evidence "${e.id}" needs an expected value or a range.`);
        if (e.expected !== undefined && e.relTol === undefined && e.absTol === undefined) err(where, `Evidence "${e.id}" needs a tolerance.`);
        if (e.expected !== undefined && !Number.isFinite(e.expected)) err(where, `Evidence "${e.id}" expected value is not finite.`);
        if (e.kind === 'volume' && (e.expected ?? 1) <= 0) err(where, `Evidence "${e.id}" volume must be positive.`);
        if (e.min !== undefined && e.max !== undefined && e.min > e.max) err(where, `Evidence "${e.id}" has min > max.`);
      }
    }

    // engineering sanity checks
    for (const chk of p.checks) if (!chk.ok) err(where, `Engineering check failed: ${chk.message}`);

    // skills
    const roles = [...(p.skills.introduces ?? []), ...(p.skills.practices ?? []), ...(p.skills.applies ?? [])];
    if (roles.length === 0) err(where, 'A project must exercise at least one skill.');
    const seen = new Set<string>();
    for (const s of roles) {
      if (!skillSlugs.has(s)) err(where, `Unknown skill "${s}".`);
      if (seen.has(s)) err(where, `Skill "${s}" listed in more than one role.`);
      seen.add(s);
    }
    for (const s of p.skills.introduces ?? []) {
      if (introducedAt.has(s)) warn(where, `Skill "${s}" was already introduced by an earlier project.`);
      else introducedAt.set(s, i);
    }
    for (const s of [...(p.skills.practices ?? []), ...(p.skills.applies ?? [])]) {
      if (!introducedAt.has(s)) err(where, `Skill "${s}" is practised before any project introduces it.`);
    }

    // prerequisites & links
    for (const pre of p.prerequisites) {
      const pi = projectIndex.get(pre);
      if (pi === undefined) err(where, `Unknown prerequisite "${pre}".`);
      else if (pi >= i) err(where, `Prerequisite "${pre}" comes later in the curriculum.`);
    }
    if (i > 0 && p.prerequisites.length === 0) warn(where, 'No prerequisites; the recommendation engine will treat it as always available.');
    for (const r of p.related) {
      if (!projectIndex.has(r)) err(where, `Unknown related project "${r}".`);
      if (r === p.slug) err(where, 'A project cannot relate to itself.');
    }

    // progression
    if (previousInModule && previousInModule.module === p.module && p.difficulty - previousInModule.difficulty > 2) {
      warn(where, `Difficulty jumps from ${previousInModule.difficulty} to ${p.difficulty} within the module.`);
    }
    previousInModule = p;
  });

  for (const s of c.skills) if (!introducedAt.has(s.slug)) err(`skill:${s.slug}`, 'No project introduces this skill.');
  for (const m of c.modules) if (!c.projects.some((p) => p.module === m.slug)) err(`module:${m.slug}`, 'Module has no projects.');

  /* quizzes & assessments */
  const questionIds = new Set<string>();
  const checkQuestion = (q: QuestionSource, where: string) => {
    if (questionIds.has(q.id)) err(where, `Duplicate question id "${q.id}".`);
    questionIds.add(q.id);
    if (!skillSlugs.has(q.skill)) err(where, `Question ${q.id}: unknown skill "${q.skill}".`);
    if (q.choices.length < 3) err(where, `Question ${q.id}: needs at least three choices.`);
    if (new Set(q.choices).size !== q.choices.length) err(where, `Question ${q.id}: duplicate choices.`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) err(where, `Question ${q.id}: answer index out of range.`);
    if (q.explanation.trim().length < 20) err(where, `Question ${q.id}: explanation too short.`);
  };
  const quizSlugs = new Set<string>();
  for (const qz of c.quizzes) {
    const where = `quiz:${qz.slug}`;
    if (quizSlugs.has(qz.slug)) err(where, 'Duplicate quiz slug.');
    quizSlugs.add(qz.slug);
    if (qz.questions.length < 5) err(where, 'Quizzes need at least five questions.');
    qz.questions.forEach((q) => checkQuestion(q, where));
  }
  const assessmentSlugs = new Set<string>();
  for (const a of c.assessments) {
    const where = `assessment:${a.slug}`;
    if (assessmentSlugs.has(a.slug)) err(where, 'Duplicate assessment slug.');
    assessmentSlugs.add(a.slug);
    a.questions.forEach((q) => checkQuestion(q, where));
    if (a.kind === 'placement') {
      for (const lvl of [1, 2, 3, 4, 5]) if (!a.questions.some((q) => q.level === lvl)) err(where, `Placement test has no level ${lvl} questions.`);
    }
  }
  if (c.assessments.length > 0 && !c.assessments.some((a) => a.kind === 'placement')) err('assessments', 'A placement assessment is required.');

  const achievementSlugs = new Set<string>();
  for (const a of c.achievements) {
    if (achievementSlugs.has(a.slug)) err(`achievement:${a.slug}`, 'Duplicate achievement slug.');
    achievementSlugs.add(a.slug);
  }

  return { errors: issues.filter((x) => x.level === 'error'), warnings: issues.filter((x) => x.level === 'warning') };
}
