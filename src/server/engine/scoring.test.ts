import { describe, expect, it } from 'vitest';
import { placement, scoreAnswers, type PlacementInput } from './scoring';

const q = (id: string, skill: string, level: number, answer = 0) => ({ id, skill, level, answer, choices: ['a', 'b', 'c'], explanation: 'Because.' });

describe('scoreAnswers', () => {
  it('scores answers and groups them by skill', () => {
    const r = scoreAnswers([q('1', 'extrude', 1), q('2', 'extrude', 1, 1), q('3', 'revolve', 1)], { '1': 0, '2': 0 });
    expect(r.score).toBe(1);
    expect(r.total).toBe(3);
    expect(r.results.map((x) => x.chosen)).toEqual([0, 0, null]);
    expect(r.bySkill).toEqual({ extrude: { correct: 1, total: 2 }, revolve: { correct: 0, total: 1 } });
  });
});

describe('placement', () => {
  // Four questions per level; skill names encode the level.
  const questions = [1, 2, 3, 4, 5].flatMap((level) => [0, 1, 2, 3].map((i) => q(`l${level}-${i}`, `skill-${level}`, level)));
  const input = (correctLevels: Record<number, number>): PlacementInput => ({
    questions,
    answers: Object.fromEntries(questions.map((x) => [x.id, Number(x.id.split('-')[1]) < (correctLevels[x.level] ?? 0) ? 0 : 1])),
    skillLevels: new Map([1, 2, 3, 4, 5].map((l) => [`skill-${l}`, l])),
    projects: [1, 2, 3, 4, 5].map((level) => ({ slug: `p${level}`, level, number: level, moduleSlug: `m${level}` })),
    modules: [1, 2, 3, 4, 5].map((level) => ({ slug: `m${level}`, level, order: level })),
  });

  it('starts beginners at level 1', () => {
    const r = placement(input({}));
    expect(r.level).toBe(1);
    expect(r.recommendedProject).toBe('p1');
  });

  it('advances through each level passed at 75 %', () => {
    expect(placement(input({ 1: 4, 2: 3 })).level).toBe(3);
    expect(placement(input({ 1: 4, 2: 2 })).level).toBe(2);
  });

  it('stops at the first gap even if later levels were answered well', () => {
    expect(placement(input({ 1: 4, 2: 1, 3: 4, 4: 4 })).level).toBe(2);
  });

  it('never places above level 4', () => {
    const r = placement(input({ 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }));
    expect(r.level).toBe(4);
    expect(r.recommendedPath[0]).toBe('m4');
  });

  it('reports strong, weak and missing-prerequisite skills', () => {
    const r = placement(input({ 1: 4, 2: 4, 3: 1 }));
    expect(r.level).toBe(3);
    expect(r.strongSkills).toEqual(expect.arrayContaining(['skill-1', 'skill-2']));
    expect(r.weakSkills).toEqual(expect.arrayContaining(['skill-3', 'skill-4', 'skill-5']));
    expect(r.missingPrerequisites).toEqual([]);
    expect(r.byLevel.find((b) => b.level === 3)).toEqual({ level: 3, correct: 1, total: 4 });
  });
});
