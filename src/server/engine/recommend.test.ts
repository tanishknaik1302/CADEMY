import { describe, expect, it } from 'vitest';
import { emptyStats } from './mastery';
import {
  currentDifficulty,
  pickChallenge,
  prerequisitesMet,
  recommendNext,
  reviewQueue,
  scoreCandidate,
  weakSkillPlan,
  weakSkills,
  type LearnerSkill,
  type LearnerState,
  type ProjectMeta,
  type SkillMeta,
} from './recommend';

const project = (n: number, p: Partial<ProjectMeta> = {}): ProjectMeta => ({
  slug: `p${n}`,
  number: n,
  code: `P-${String(n).padStart(3, '0')}`,
  title: `Project ${n}`,
  level: 1,
  difficulty: n,
  minutes: 30,
  moduleSlug: 'm1',
  type: 'part',
  independence: 'guided',
  prerequisites: n > 1 ? [`p${n - 1}`] : [],
  skills: [],
  ...p,
});

const projects: ProjectMeta[] = [
  project(1, { skills: [{ slug: 'sketch', role: 'introduces' }] }),
  project(2, { skills: [{ slug: 'sketch', role: 'practices' }, { slug: 'extrude', role: 'introduces' }] }),
  project(3, { skills: [{ slug: 'extrude', role: 'practices' }], independence: 'partial' }),
  project(4, { skills: [{ slug: 'extrude', role: 'applies' }], independence: 'independent', level: 2 }),
  project(5, { skills: [{ slug: 'extrude', role: 'applies' }], independence: 'capstone', level: 5, difficulty: 9 }),
];
const skillMeta = new Map<string, SkillMeta>([
  ['sketch', { slug: 'sketch', name: 'Sketching', tier: 1 }],
  ['extrude', { slug: 'extrude', name: 'Extrude', tier: 1 }],
]);

const learner = (s: Partial<LearnerState> = {}): LearnerState => ({
  completed: new Set(),
  inProgress: [],
  skills: new Map(),
  placementLevel: null,
  sessionMinutes: 45,
  recentDifficulties: [],
  ...s,
});
const skill = (s: Partial<LearnerSkill>): LearnerSkill => ({ ...emptyStats(), state: 'practicing', ...s });

describe('recommendNext', () => {
  it('starts a new learner at the first project', () => {
    const r = recommendNext(projects, skillMeta, learner());
    expect(r?.project.slug).toBe('p1');
    expect(r?.reason.startsWith('Start here.')).toBe(true);
    expect(r?.reason).toContain('introduces Sketching');
  });

  it('follows prerequisites and skips completed and in-progress projects', () => {
    expect(recommendNext(projects, skillMeta, learner({ completed: new Set(['p1']) }))?.project.slug).toBe('p2');
    const state = learner({ completed: new Set(['p1']), inProgress: [{ slug: 'p2', lastActivityAt: new Date() }] });
    expect(recommendNext(projects, skillMeta, state)).toBeNull();
  });

  it('returns null when everything is done', () => {
    expect(recommendNext(projects, skillMeta, learner({ completed: new Set(projects.map((p) => p.slug)) }))).toBeNull();
  });
});

describe('prerequisites and difficulty', () => {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));

  it('treats lower-level prerequisites as met after placement', () => {
    const p4 = bySlug.get('p4')!;
    expect(prerequisitesMet(p4, learner(), bySlug)).toBe(false);
    expect(prerequisitesMet(p4, learner({ placementLevel: 2 }), bySlug)).toBe(true);
  });

  it('uses recent completions, falling back to the placement level', () => {
    expect(currentDifficulty(learner({ recentDifficulties: [3, 6, 2] }))).toBe(6);
    expect(currentDifficulty(learner({ placementLevel: 3 }))).toBe(6);
    expect(currentDifficulty(learner())).toBe(1);
  });

  it('penalises big difficulty jumps and rewards a good time fit', () => {
    const f = scoreCandidate(project(9, { difficulty: 8, minutes: 30 }), 0, 1, learner({ recentDifficulties: [3] }), new Date());
    expect(f.difficultyJump).toBeCloseTo(-0.9);
    expect(f.timeFit).toBe(0.1);
  });
});

describe('weak skills and reviews', () => {
  const now = new Date('2026-03-01T00:00:00Z');
  const state = learner({
    skills: new Map([
      ['sketch', skill({ practiceCount: 2, struggle: 2, nextReviewAt: new Date(now.getTime() - 2 * 86_400_000) })],
      ['extrude', skill({ practiceCount: 1, struggle: 0.5, nextReviewAt: new Date(now.getTime() + 86_400_000) })],
    ]),
  });

  it('orders weak skills by struggle and reviews by due date', () => {
    expect(weakSkills(state)).toEqual(['sketch']);
    expect(reviewQueue(state, now)).toEqual([{ slug: 'sketch', overdueDays: 2 }]);
  });

  it('builds a guided → medium → independent plan', () => {
    const plan = weakSkillPlan('extrude', projects, learner());
    expect(plan.guided?.slug).toBe('p2');
    expect(plan.medium?.slug).toBe('p3');
    expect(plan.independent?.slug).toBe('p4');
  });
});

describe('pickChallenge', () => {
  it('only offers level 5 projects at the master tier', () => {
    expect(pickChallenge('master', projects, learner(), () => 0)?.project.slug).toBe('p5');
    expect(pickChallenge('master', projects, learner({ completed: new Set(['p5']) }), () => 0)).toBeNull();
  });

  it('widens the pool when nothing matches the band', () => {
    const r = pickChallenge('expert', projects, learner({ completed: new Set(['p1', 'p2', 'p3', 'p4']) }), () => 0);
    expect(r?.project.slug).toBe('p5');
    expect(r?.note).toContain('closest available project');
  });
});
