import { describe, expect, it } from 'vitest';
import { curriculum, projects } from '.';
import type { ProjectSource, SkillSource } from './types';
import { validateCurriculum, type CurriculumInput } from './validate';

describe('the published curriculum', () => {
  it('validates with no errors and no warnings', () => {
    const { errors, warnings } = validateCurriculum(curriculum);
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('has 150 projects, 30 per level, numbered in order', () => {
    expect(projects).toHaveLength(150);
    for (const level of [1, 2, 3, 4, 5]) expect(projects.filter((p) => p.level === level)).toHaveLength(30);
    expect(projects.map((p) => p.number)).toEqual(projects.map((_, i) => i + 1));
    expect(projects[0]?.code).toBe('P-001');
  });

  it('ends with the camera slider as the final project', () => {
    const last = projects[projects.length - 1]!;
    expect(last.slug).toBe('camera-slider');
    expect(last.module).toBe('final-project');
    expect(last.independence).toBe('capstone');
  });

  it('gives every quiz and the placement test valid, unique questions', () => {
    const ids = [...curriculum.quizzes.flatMap((q) => q.questions), ...curriculum.assessments.flatMap((a) => a.questions)].map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const placement = curriculum.assessments.find((a) => a.kind === 'placement');
    for (const level of [1, 2, 3, 4, 5]) expect(placement?.questions.filter((q) => q.level === level)).toHaveLength(5);
  });
});

/* ───────────── the validator catches the mistakes it is meant to ───────────── */

const skill = (slug: string): SkillSource => ({
  slug,
  category: 'cat',
  name: slug,
  summary: 'A skill used in tests.',
  tier: 1,
  lesson: {
    explanation: 'Explains the skill.',
    why: 'Because it matters.',
    whenToUse: 'When it is needed.',
    whenNotToUse: 'When it is not needed.',
    commonMistakes: ['Doing it wrong.'],
    miniExercise: 'Try it once.',
    guidedExample: ['First step.', 'Second step.'],
    advancedApplication: 'Use it in anger.',
    onshapeLocation: 'In the toolbar.',
    minutes: 3,
  },
});

const project = (slug: string, p: Partial<ProjectSource> = {}): ProjectSource => ({
  slug,
  title: 'Test plate',
  module: 'm1',
  type: 'part',
  independence: 'guided',
  difficulty: 1,
  minutes: 10,
  summary: 'A plate used by the validator tests.',
  brief: 'A plate with one hole, used to check that the validator reports problems.',
  skills: { introduces: ['a', 'b'] },
  prerequisites: [],
  learningObjectives: ['Validate things.'],
  engineeringObjectives: ['Plate {{dim:w}} wide.'],
  onshapeConcepts: ['Extrude'],
  requirements: ['Width {{dim:w}}.'],
  dimensions: [{ key: 'w', label: 'Width', value: 40, kind: 'length' }],
  constraints: [],
  steps: [
    { title: 'One', body: 'Sketch.' },
    { title: 'Two', body: 'Dimension.' },
    { title: 'Three', body: 'Extrude.' },
  ],
  hints: ['A hint that is long enough.', 'Another hint that is long enough.', 'A third hint that is long enough.', 'A fourth hint that is long enough.'],
  commonMistakes: [{ mistake: 'Guessing.', fix: 'Measure.' }],
  checklist: [
    { id: 'c1', text: 'Checked.', deliverable: false },
    { id: 'd1', text: 'Delivered.', deliverable: true },
  ],
  evidence: [],
  extensions: ['Do more.'],
  solution: 'Sketch a rectangle, dimension it, and extrude it. That is the whole solution for this test.',
  related: [],
  checks: [],
  drawing: { views: [{ name: 'TOP', items: [['r', 0, 0, 40, 20], ['dh', 0, 0, 40, 0, -5, '{w}']] }] },
  ...p,
});

const input = (projects: ProjectSource[]): CurriculumInput => ({
  categories: [{ slug: 'cat', name: 'Category', description: 'A category.' }],
  skills: [skill('a'), skill('b')],
  courses: ([1, 2, 3, 4, 5] as const).map((level) => ({ slug: `level-${level}`, level, title: 'Level', subtitle: 'Sub', description: 'Desc' })),
  modules: [{ slug: 'm1', course: 'level-1', code: '1.1', title: 'Module', summary: 'Summary.' }],
  projects,
  quizzes: [],
  assessments: [],
  achievements: [],
});

const errorsOf = (projects: ProjectSource[]) => validateCurriculum(input(projects)).errors.map((e) => e.message);

describe('validateCurriculum', () => {
  it('accepts a minimal valid curriculum', () => {
    expect(errorsOf([project('p1')])).toEqual([]);
  });

  it('catches a drawing that disagrees with the dimension table', () => {
    const bad = project('p1', { drawing: { views: [{ name: 'TOP', items: [['dh', 0, 0, 38, 0, -5, '{w}']] }] } });
    expect(errorsOf([bad]).join(' ')).toMatch(/Drawing and dimension table disagree/);
  });

  it('catches unknown dimension and skill tokens', () => {
    const bad = project('p1', { requirements: ['Width {{dim:width}} with {{skill:nope}}.'] });
    const errors = errorsOf([bad]).join(' ');
    expect(errors).toMatch(/unknown dimension token/);
    expect(errors).toMatch(/unknown skill token/);
  });

  it('forbids steps in challenges and requires deliverables', () => {
    const bad = project('p1', { independence: 'challenge', checklist: [{ id: 'c1', text: 'a', deliverable: false }, { id: 'c2', text: 'b', deliverable: false }] });
    const errors = errorsOf([bad]).join(' ');
    expect(errors).toMatch(/must not include steps/);
    expect(errors).toMatch(/need at least one deliverable/);
  });

  it('requires a skill to be introduced before it is practised', () => {
    const first = project('p1', { skills: { introduces: ['a'], practices: ['b'] } });
    const second = project('p2', { skills: { introduces: ['b'] }, prerequisites: ['p1'] });
    expect(errorsOf([first, second]).join(' ')).toMatch(/Skill "b" is practised before any project introduces it/);
  });

  it('requires prerequisites to come earlier', () => {
    const first = project('p1', { prerequisites: ['p2'] });
    const second = project('p2', { skills: { practices: ['a'] } });
    expect(errorsOf([first, second]).join(' ')).toMatch(/comes later in the curriculum/);
  });

  it('fails engineering checks written into a project', () => {
    expect(errorsOf([project('p1', { checks: [{ ok: false, message: 'Wall too thin.' }] })]).join(' ')).toMatch(/Wall too thin/);
  });
});
