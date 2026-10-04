/**
 * Curriculum source types.
 *
 * The curriculum is authored in TypeScript (src/curriculum/**), validated by
 * src/curriculum/validate.ts, and seeded into PostgreSQL by scripts/seed.ts.
 *
 * Numerical single source of truth
 * - Every project dimension lives once in `dimensions` (canonical unit: mm / degrees).
 * - Prose refers to dimensions with {{dim:key}} tokens; drawing labels use {key}.
 * - Derived values (volumes, radii from diameters, flat lengths…) are computed in code
 *   from those dimensions, never typed twice.
 */

export type ProjectType =
  | 'part'
  | 'assembly'
  | 'sheet_metal'
  | 'surface'
  | 'drawing'
  | 'debugging'
  | 'design_intent'
  | 'capstone';

export type Independence = 'tutorial' | 'guided' | 'partial' | 'independent' | 'challenge' | 'capstone';

export const INDEPENDENCE_ORDER: Independence[] = ['tutorial', 'guided', 'partial', 'independent', 'challenge', 'capstone'];

export type DimensionKind = 'length' | 'angle' | 'count' | 'ratio' | 'mass' | 'volume';

export interface DimensionSpec {
  key: string;
  label: string;
  /** Canonical value: mm for lengths, degrees for angles, grams for mass, mm³ for volume. */
  value: number;
  kind: DimensionKind;
  note?: string;
}

export interface StepSpec {
  title: string;
  body: string;
}

export interface MistakeSpec {
  mistake: string;
  fix: string;
}

export interface ChecklistItemSpec {
  id: string;
  text: string;
  /** Deliverables must be ticked before the project can be completed. */
  deliverable: boolean;
}

export type EvidenceKind = 'length' | 'angle' | 'volume' | 'mass' | 'count' | 'ratio' | 'url';

/**
 * A measurement or link the learner reports from Onshape. CADEMY cannot
 * inspect Onshape documents, so it checks reported values against the spec.
 */
export interface EvidenceSpec {
  id: string;
  label: string;
  kind: EvidenceKind;
  expected?: number;
  /** Relative tolerance (e.g. 0.005 = ±0.5 %). */
  relTol?: number;
  /** Absolute tolerance in the canonical unit. */
  absTol?: number;
  min?: number;
  max?: number;
  required: boolean;
  help: string;
}

/* ─────────────── drawing DSL (canonical mm, y axis up) ─────────────── */

/** Line styles: v visible (default), h hidden, c center, t thin. */
export type LineStyle = 'v' | 'h' | 'c' | 't';

/**
 * Compact drawing primitives. Labels may contain {key} tokens that are resolved
 * against the project's dimension table (and converted to the user's units).
 */
export type DrawingItem =
  | ['r', number, number, number, number, LineStyle?] // rectangle x, y, w, h
  | ['rr', number, number, number, number, number, LineStyle?] // rounded rectangle x, y, w, h, radius
  | ['c', number, number, number, LineStyle?] // circle cx, cy, r
  | ['l', number, number, number, number, LineStyle?] // line
  | ['cl', number, number, number, number] // centerline
  | ['p', number[], boolean, LineStyle?] // polyline [x,y,…], closed
  | ['a', number, number, number, number, number, LineStyle?] // arc cx, cy, r, startDeg, endDeg
  | ['ng', number, number, number, number, number, LineStyle?] // regular polygon n, cx, cy, circumradius, rotationDeg
  | ['sl', number, number, number, number, number, LineStyle?] // slot centers x1,y1,x2,y2, radius
  | ['el', number, number, number, number, LineStyle?] // ellipse cx, cy, rx, ry
  | ['cm', number, number, number] // center mark cx, cy, size
  | ['hatch', number[], number?] // section polygon, hatched at the given angle (default 45°; use 135° for the adjacent part)
  | ['dh', number, number, number, number, number, string?] // horizontal dimension p1, p2, dimension-line y, label
  | ['dv', number, number, number, number, number, string?] // vertical dimension p1, p2, dimension-line x, label
  | ['dd', number, number, number, number, string?, number?] // diameter leader cx, cy, r, angleDeg, label, extra leader length (mm)
  | ['dr', number, number, number, number, string?, number?] // radius leader cx, cy, r, angleDeg, label, extra leader length (mm)
  | ['da', number, number, number, number, number, string?] // angle dimension cx, cy, r, a0, a1, label
  | ['ld', number, number, number, number, string] // leader with note: arrow point, text anchor, text
  | ['t', number, number, string, ('s' | 'm' | 'e')?, number?] // text x, y, text, anchor, size multiplier
  | ['cp', number, number, number, number, string, number]; // cutting plane x1, y1, x2, y2, letter, direction of sight (degrees)

/**
 * One view. Names follow ASME Y14.3: FRONT, TOP, RIGHT, LEFT, BOTTOM, REAR, SECTION A-A,
 * optionally with a qualifier in parentheses: "FRONT (M6)" for a configuration,
 * "FRONT (FULL SECTION)" for a sectioned principal view. Views are laid out in
 * third-angle projection at one shared scale (see components/drawing/layout.ts).
 */
export interface DrawingView {
  name: string;
  items: DrawingItem[];
}

export interface DrawingSpec {
  views: DrawingView[];
  notes?: string[];
}

/* ─────────────── skills & lessons ─────────────── */

export interface SkillCategorySource {
  slug: string;
  name: string;
  description: string;
}

export interface LessonSource {
  explanation: string;
  why: string;
  whenToUse: string;
  whenNotToUse: string;
  commonMistakes: string[];
  miniExercise: string;
  guidedExample: string[];
  advancedApplication: string;
  onshapeLocation: string;
  minutes: number;
}

export interface SkillSource {
  slug: string;
  category: string;
  name: string;
  summary: string;
  /** 1 foundational … 5 expert — weights mastery. */
  tier: 1 | 2 | 3 | 4 | 5;
  lesson: LessonSource;
}

/* ─────────────── structure ─────────────── */

export interface CourseSource {
  slug: string;
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  description: string;
}

export interface ModuleSource {
  slug: string;
  course: string;
  code: string;
  title: string;
  summary: string;
}

/* ─────────────── projects ─────────────── */

export interface ProjectSkills {
  introduces?: string[];
  practices?: string[];
  applies?: string[];
}

export interface ProjectSource {
  slug: string;
  title: string;
  module: string;
  type: ProjectType;
  independence: Independence;
  difficulty: number;
  minutes: number;
  parts?: number;
  summary: string;
  brief: string;
  skills: ProjectSkills;
  prerequisites: string[];
  learningObjectives: string[];
  engineeringObjectives: string[];
  onshapeConcepts: string[];
  requirements: string[];
  dimensions: DimensionSpec[];
  constraints: string[];
  steps: StepSpec[];
  /** Conceptual → strategy → feature-level → specific. */
  hints: [string, string, string, string];
  commonMistakes: MistakeSpec[];
  checklist: ChecklistItemSpec[];
  evidence: EvidenceSpec[];
  extensions: string[];
  solution: string;
  related: string[];
  drawing?: DrawingSpec;
  /** Engineering sanity checks evaluated when the curriculum is validated. */
  checks: { ok: boolean; message: string }[];
}

/* ─────────────── quizzes, assessments, achievements ─────────────── */

export interface QuestionSource {
  id: string;
  skill: string;
  prompt: string;
  choices: string[];
  answer: number;
  explanation: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
}

export interface QuizSource {
  slug: string;
  title: string;
  description: string;
  level: 1 | 2 | 3 | 4 | 5;
  questions: QuestionSource[];
}

export interface AssessmentQuestionSource extends QuestionSource {
  level: 1 | 2 | 3 | 4 | 5;
}

export interface AssessmentSource {
  slug: string;
  kind: 'placement' | 'checkpoint';
  title: string;
  description: string;
  level: number | null;
  questions: AssessmentQuestionSource[];
}

export interface AchievementSource {
  slug: string;
  title: string;
  description: string;
}
