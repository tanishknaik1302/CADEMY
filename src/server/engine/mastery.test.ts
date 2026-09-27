import { describe, expect, it } from 'vitest';
import {
  applyPlacement,
  applyPractice,
  applyQuizAnswer,
  completionPerformance,
  computeMastery,
  emptyStats,
  evidenceGain,
  isDueForReview,
  isWeak,
  nextInterval,
  nextSkillState,
  skillState,
  type SkillStats,
} from './mastery';

const stats = (s: Partial<SkillStats>): SkillStats => ({ ...emptyStats(), ...s });
const DAY = 86_400_000;

describe('completionPerformance', () => {
  it('is 1 for an unaided, confident completion', () => {
    expect(completionPerformance({ hintLevel: 0, solutionViewed: false, confidence: 4, optionalEvidenceSkipped: 0 })).toBe(1);
  });

  it('costs more for deeper hints and low confidence', () => {
    expect(completionPerformance({ hintLevel: 2, solutionViewed: false, confidence: 4, optionalEvidenceSkipped: 0 })).toBeCloseTo(0.88);
    expect(completionPerformance({ hintLevel: 0, solutionViewed: false, confidence: 1, optionalEvidenceSkipped: 0 })).toBeCloseTo(0.9);
    expect(completionPerformance({ hintLevel: 0, solutionViewed: false, confidence: 4, optionalEvidenceSkipped: 5 })).toBeCloseTo(0.9);
  });

  it('caps performance once the solution has been viewed', () => {
    expect(completionPerformance({ hintLevel: 0, solutionViewed: true, confidence: 5, optionalEvidenceSkipped: 0 })).toBe(0.35);
  });
});

describe('evidenceGain', () => {
  it('weights role, difficulty, performance and repeats', () => {
    const base = { difficulty: 5, performance: 1, repeatIndex: 0 };
    expect(evidenceGain({ ...base, role: 'practices' })).toBeCloseTo(0.95);
    expect(evidenceGain({ ...base, role: 'introduces' })).toBeCloseTo(0.57);
    expect(evidenceGain({ ...base, role: 'applies' })).toBeCloseTo(1.235);
    expect(evidenceGain({ ...base, role: 'practices', repeatIndex: 1 })).toBeCloseTo(0.475);
    expect(evidenceGain({ ...base, role: 'practices', performance: 0 })).toBeCloseTo(0.38);
  });
});

describe('nextInterval', () => {
  it('spaces reviews out after strong performances and resets after weak ones', () => {
    expect(nextInterval(0, 0.9)).toBe(3);
    expect(nextInterval(3, 0.9)).toBeCloseTo(6.6);
    expect(nextInterval(40, 0.9)).toBe(60);
    expect(nextInterval(0, 0.6)).toBe(2);
    expect(nextInterval(10, 0.6)).toBe(13);
    expect(nextInterval(10, 0.3)).toBe(1);
  });
});

describe('applyPractice', () => {
  const now = new Date('2026-01-01T00:00:00Z');

  it('records an independent completion', () => {
    const s = applyPractice(emptyStats(), { role: 'practices', difficulty: 6, performance: 0.9, repeatIndex: 0, solutionViewed: false, now });
    expect(s.practiceCount).toBe(1);
    expect(s.independentCount).toBe(1);
    expect(s.bestDifficulty).toBe(6);
    expect(s.nextReviewAt?.getTime()).toBe(now.getTime() + 3 * DAY);
  });

  it('counts struggle when heavy help was needed', () => {
    const s = applyPractice(emptyStats(), { role: 'practices', difficulty: 6, performance: 0.35, repeatIndex: 0, solutionViewed: true, now });
    expect(s.independentCount).toBe(0);
    expect(s.bestDifficulty).toBe(0);
    expect(s.struggle).toBe(1);
  });
});

describe('skillState', () => {
  it('follows the documented thresholds', () => {
    expect(skillState(emptyStats(), { exposed: false })).toBe('locked');
    expect(skillState(emptyStats(), { exposed: true })).toBe('learning');
    expect(skillState(stats({ evidence: 1 }), { exposed: false })).toBe('practicing');
    expect(skillState(stats({ evidence: 3 }), { exposed: false })).toBe('practicing');
    expect(skillState(stats({ evidence: 2.5, independentCount: 1 }), { exposed: false })).toBe('competent');
    expect(skillState(stats({ evidence: 5, independentCount: 2, bestDifficulty: 6 }), { exposed: false })).toBe('advanced');
    expect(skillState(stats({ evidence: 8, independentCount: 3, bestDifficulty: 8 }), { exposed: false })).toBe('mastered');
    expect(skillState(stats({ evidence: 8, independentCount: 3, bestDifficulty: 8, struggle: 1 }), { exposed: false })).toBe('advanced');
  });

  it('never lets placement alone reach competent', () => {
    expect(skillState(applyPlacement(emptyStats(), 1), { exposed: true })).toBe('practicing');
    expect(applyPlacement(stats({ evidence: 4 }), 1).evidence).toBe(4);
    expect(applyPlacement(emptyStats(), 0.2).evidence).toBe(0);
  });
});

describe('nextSkillState', () => {
  it('lists what the next state needs', () => {
    const next = nextSkillState(stats({ evidence: 2 }), 'practicing');
    expect(next?.state).toBe('competent');
    expect(next?.requirements.map((r) => [r.label, r.met])).toEqual([
      ['Evidence', false],
      ['Independent completions', false],
    ]);
    expect(nextSkillState(emptyStats(), 'mastered')).toBeNull();
  });
});

describe('quiz answers, weakness and review', () => {
  it('adjusts evidence and struggle', () => {
    const right = applyQuizAnswer(stats({ struggle: 1 }), true);
    expect(right.evidence).toBeCloseTo(0.15);
    expect(right.struggle).toBe(0.75);
    expect(applyQuizAnswer(stats({ struggle: 4.8 }), false).struggle).toBe(5);
  });

  it('flags weak skills and due reviews', () => {
    expect(isWeak(stats({ struggle: 1.5 }))).toBe(true);
    expect(isWeak(stats({ practiceCount: 2, lastPerformance: 0.5 }))).toBe(true);
    expect(isWeak(stats({ practiceCount: 2, lastPerformance: 0.9 }))).toBe(false);
    const now = new Date('2026-02-01T00:00:00Z');
    expect(isDueForReview(stats({ practiceCount: 1, nextReviewAt: new Date(now.getTime() - DAY) }), now)).toBe(true);
    expect(isDueForReview(stats({ practiceCount: 1, nextReviewAt: new Date(now.getTime() + DAY) }), now)).toBe(false);
    expect(isDueForReview(stats({ practiceCount: 0, nextReviewAt: new Date(0) }), now)).toBe(false);
  });
});

describe('computeMastery', () => {
  const base = { independentCompletions: [], capstonesCompleted: 0, debuggingCompleted: 0, designIntentCompleted: 0, finalProjectCompleted: false };

  it('starts at Foundations and names the next gate', () => {
    const r = computeMastery({ ...base, skills: [{ slug: 'a', tier: 1, state: 'locked' }] });
    expect(r.level).toBe('Foundations');
    expect(r.next?.level).toBe('Developing');
  });

  it('moves up only when every requirement of a gate is met', () => {
    const five = Array.from({ length: 5 }, (_, i) => ({ slug: `s${i}`, tier: 1, state: 'competent' as const }));
    expect(computeMastery({ ...base, skills: five }).level).toBe('Developing');
    const twentyFive = Array.from({ length: 25 }, (_, i) => ({ slug: `s${i}`, tier: 1, state: 'competent' as const }));
    expect(computeMastery({ ...base, skills: twentyFive }).level).toBe('Developing');
    expect(computeMastery({ ...base, skills: twentyFive, independentCompletions: [{ difficulty: 3, level: 1 }] }).level).toBe('Capable');
  });
});
