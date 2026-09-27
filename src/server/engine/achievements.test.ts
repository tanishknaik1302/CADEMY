import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_RULES, evaluateAchievements, type AchievementContext, type CompletionFact } from './achievements';

const fact = (f: Partial<CompletionFact>): CompletionFact => ({
  slug: 'p1',
  type: 'part',
  independence: 'guided',
  level: 1,
  difficulty: 2,
  parts: 1,
  skills: [],
  solutionViewed: false,
  performance: 1,
  ...f,
});

const ctx = (completions: CompletionFact[]): AchievementContext => ({
  completions,
  projectsByLevel: new Map([
    [1, ['p1', 'p2']],
    [5, ['final']],
  ]),
  finalProjectSlug: 'final',
});

const known = Object.keys(ACHIEVEMENT_RULES);

describe('evaluateAchievements', () => {
  it('awards nothing without completions', () => {
    expect(evaluateAchievements(ctx([]), known)).toEqual([]);
  });

  it('awards skill- and type-based milestones', () => {
    const earned = evaluateAchievements(
      ctx([
        fact({ skills: ['revolve', 'fully-constrained'] }),
        fact({ slug: 'p2', type: 'debugging' }),
        fact({ slug: 'x', parts: 10, skills: ['assembly-basics'] }),
      ]),
      known,
    );
    expect(earned).toEqual(expect.arrayContaining(['first-revolve', 'first-fully-constrained-sketch', 'first-repair', 'first-complex-assembly', 'first-assembly', 'level-1-complete']));
    expect(earned).not.toContain('final-engineering-challenge');
  });

  it('does not count an independent project whose solution was viewed', () => {
    expect(evaluateAchievements(ctx([fact({ independence: 'independent', solutionViewed: true })]), known)).not.toContain('first-independent-project');
    expect(evaluateAchievements(ctx([fact({ independence: 'challenge' })]), known)).toContain('first-independent-project');
  });

  it('recognises the final project and ignores achievements that are not published', () => {
    expect(evaluateAchievements(ctx([fact({ slug: 'final', independence: 'capstone', level: 5 })]), known)).toEqual(
      expect.arrayContaining(['final-engineering-challenge', 'first-capstone', 'level-5-complete']),
    );
    expect(evaluateAchievements(ctx([fact({ skills: ['revolve'] })]), ['first-loft'])).toEqual([]);
  });
});
