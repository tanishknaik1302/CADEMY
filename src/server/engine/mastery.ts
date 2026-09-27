/**
 * Mastery model (pure functions, no database access).
 *
 * Evidence accumulates per skill from completed projects, quizzes and the
 * placement assessment. How much a completion counts depends on the project's
 * difficulty, the skill's role in it, how independently it was completed and
 * whether it is a repeat. Skill states and the overall level also require
 * demonstrated independence, so a stack of beginner tutorials never adds up to
 * "Advanced".
 */

export type SkillRole = 'introduces' | 'practices' | 'applies';
export type SkillState = 'locked' | 'learning' | 'practicing' | 'competent' | 'advanced' | 'mastered';
export const SKILL_STATES: SkillState[] = ['locked', 'learning', 'practicing', 'competent', 'advanced', 'mastered'];

export interface SkillStats {
  evidence: number;
  practiceCount: number;
  independentCount: number;
  /** Highest difficulty completed independently while exercising this skill. */
  bestDifficulty: number;
  struggle: number;
  lastPerformance: number | null;
  intervalDays: number;
  lastPracticedAt: Date | null;
  nextReviewAt: Date | null;
}

export const emptyStats = (): SkillStats => ({
  evidence: 0,
  practiceCount: 0,
  independentCount: 0,
  bestDifficulty: 0,
  struggle: 0,
  lastPerformance: null,
  intervalDays: 0,
  lastPracticedAt: null,
  nextReviewAt: null,
});

export interface CompletionInput {
  /** Highest hint level revealed during the attempt (0–4). */
  hintLevel: number;
  solutionViewed: boolean;
  /** Learner's own confidence, 1–5. */
  confidence: number;
  /** Optional measurements left blank (required ones are enforced before completion). */
  optionalEvidenceSkipped: number;
}

const HINT_COST = [0, 0.05, 0.12, 0.22, 0.35];
const CONFIDENCE_ADJ: Record<number, number> = { 1: -0.1, 2: -0.05, 3: 0, 4: 0, 5: 0 };

/**
 * Performance factor 0.2–1.0 for one completion. It is diagnostic, not a grade:
 * it decides how strongly the completion counts as evidence of independent skill.
 */
export function completionPerformance(c: CompletionInput): number {
  let p = 1 - (HINT_COST[Math.max(0, Math.min(4, Math.round(c.hintLevel)))] ?? 0);
  p += CONFIDENCE_ADJ[Math.round(c.confidence)] ?? 0;
  p -= Math.min(0.1, c.optionalEvidenceSkipped * 0.05);
  if (c.solutionViewed) p = Math.min(p, 0.35);
  return Math.max(0.2, Math.min(1, Number(p.toFixed(3))));
}

export const INDEPENDENT_THRESHOLD = 0.85;

const ROLE_WEIGHT: Record<SkillRole, number> = { introduces: 0.6, practices: 1.0, applies: 1.3 };
const REPEAT_FACTOR = [1, 0.5, 0.25, 0.1];

export function evidenceGain(args: { difficulty: number; role: SkillRole; performance: number; repeatIndex: number }): number {
  const difficultyWeight = 0.3 + 0.13 * Math.max(1, Math.min(10, args.difficulty));
  const repeat = REPEAT_FACTOR[Math.min(REPEAT_FACTOR.length - 1, Math.max(0, args.repeatIndex))] ?? 0.1;
  return ROLE_WEIGHT[args.role] * difficultyWeight * (0.4 + 0.6 * args.performance) * repeat;
}

const DAY = 24 * 60 * 60 * 1000;

/** Spaced repetition: strong performances push the next review further out. */
export function nextInterval(previousDays: number, performance: number): number {
  if (performance >= INDEPENDENT_THRESHOLD) return previousDays > 0 ? Math.min(60, previousDays * 2.2) : 3;
  if (performance >= 0.55) return previousDays > 0 ? Math.max(2, Math.min(30, previousDays * 1.3)) : 2;
  return 1;
}

export function applyPractice(
  stats: SkillStats,
  args: { role: SkillRole; difficulty: number; performance: number; repeatIndex: number; solutionViewed: boolean; now: Date },
): SkillStats {
  const gain = evidenceGain(args);
  const independent = args.performance >= INDEPENDENT_THRESHOLD && !args.solutionViewed;
  const interval = nextInterval(stats.intervalDays, args.performance);
  let struggle = stats.struggle;
  if (args.performance < 0.55) struggle += 1;
  else if (independent) struggle = Math.max(0, struggle - 1);
  else struggle = Math.max(0, struggle - 0.25);
  return {
    evidence: Number((stats.evidence + gain).toFixed(4)),
    practiceCount: stats.practiceCount + 1,
    independentCount: stats.independentCount + (independent ? 1 : 0),
    bestDifficulty: independent ? Math.max(stats.bestDifficulty, args.difficulty) : stats.bestDifficulty,
    struggle,
    lastPerformance: args.performance,
    intervalDays: interval,
    lastPracticedAt: args.now,
    nextReviewAt: new Date(args.now.getTime() + interval * DAY),
  };
}

/** Quiz answers adjust evidence slightly and feed the struggle signal. */
export function applyQuizAnswer(stats: SkillStats, correct: boolean): SkillStats {
  return {
    ...stats,
    evidence: Number((stats.evidence + (correct ? 0.15 : 0)).toFixed(4)),
    struggle: correct ? Math.max(0, stats.struggle - 0.25) : Math.min(5, stats.struggle + 0.5),
  };
}

/** Placement can establish prior knowledge, but never above "practicing". */
export function applyPlacement(stats: SkillStats, correctFraction: number): SkillStats {
  const floor = correctFraction >= 0.99 ? 2.0 : correctFraction >= 0.5 ? 1.2 : 0;
  return { ...stats, evidence: Math.max(stats.evidence, floor) };
}

/**
 * "locked" means no evidence and never opened. The UI shows a locked skill whose
 * introducing project is within reach as "Available" (see SkillView.available).
 */
export function skillState(stats: SkillStats, context: { exposed: boolean }): SkillState {
  const e = stats.evidence;
  if (e >= 8 && stats.independentCount >= 3 && stats.bestDifficulty >= 8 && stats.struggle < 1) return 'mastered';
  if (e >= 5 && stats.independentCount >= 2 && stats.bestDifficulty >= 6) return 'advanced';
  if (e >= 2.5 && stats.independentCount >= 1) return 'competent';
  if (e >= 1) return 'practicing';
  if (e > 0 || context.exposed) return 'learning';
  return 'locked';
}

/** What the next skill state needs, mirroring the thresholds in skillState(). */
export function nextSkillState(stats: SkillStats, current: SkillState): { state: SkillState; requirements: MasteryRequirement[] } | null {
  const req = (label: string, value: number, target: number): MasteryRequirement => ({ label, current: Number(value.toFixed(1)), target, met: value >= target });
  const evidence = (target: number) => req('Evidence', stats.evidence, target);
  const independent = (target: number) => req('Independent completions', stats.independentCount, target);
  const hardest = (target: number) => req('Hardest independent completion (difficulty)', stats.bestDifficulty, target);
  switch (current) {
    case 'locked':
    case 'learning':
      return { state: 'practicing', requirements: [evidence(1)] };
    case 'practicing':
      return { state: 'competent', requirements: [evidence(2.5), independent(1)] };
    case 'competent':
      return { state: 'advanced', requirements: [evidence(5), independent(2), hardest(6)] };
    case 'advanced':
      return {
        state: 'mastered',
        requirements: [evidence(8), independent(3), hardest(8), { label: 'Recent struggle (must be below 1)', current: Number(stats.struggle.toFixed(2)), target: 1, met: stats.struggle < 1 }],
      };
    default:
      return null;
  }
}

/** A skill needs work when it keeps requiring heavy help. */
export function isWeak(stats: SkillStats): boolean {
  return stats.struggle >= 1.5 || (stats.practiceCount >= 2 && (stats.lastPerformance ?? 1) < 0.55);
}

export function isDueForReview(stats: SkillStats, now: Date): boolean {
  return stats.nextReviewAt !== null && stats.nextReviewAt.getTime() <= now.getTime() && stats.practiceCount > 0;
}

/* ─────────────────────── overall mastery level ─────────────────────── */

export const MASTERY_LEVELS = ['Foundations', 'Developing', 'Capable', 'Advanced', 'Expert', 'Mastery'] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

const STATE_VALUE: Record<SkillState, number> = { locked: 0, learning: 0.08, practicing: 0.3, competent: 0.55, advanced: 0.8, mastered: 1 };
const TIER_WEIGHT = [1, 1.5, 2.2, 3, 4];

export interface MasteryInput {
  skills: { slug: string; tier: number; state: SkillState }[];
  /** Completed projects with performance ≥ 0.75, no solution viewed, at independence ≥ "independent". */
  independentCompletions: { difficulty: number; level: number }[];
  capstonesCompleted: number;
  debuggingCompleted: number;
  designIntentCompleted: number;
  finalProjectCompleted: boolean;
}

export interface MasteryRequirement {
  label: string;
  current: number;
  target: number;
  met: boolean;
}

export interface MasteryResult {
  level: MasteryLevel;
  index: number;
  score: number;
  next: { level: MasteryLevel; requirements: MasteryRequirement[] } | null;
}

export function weightedScore(skills: MasteryInput['skills']): number {
  let num = 0;
  let den = 0;
  for (const s of skills) {
    const w = TIER_WEIGHT[Math.max(1, Math.min(5, s.tier)) - 1]!;
    num += w * STATE_VALUE[s.state];
    den += w;
  }
  return den === 0 ? 0 : num / den;
}

export function computeMastery(input: MasteryInput): MasteryResult {
  const score = weightedScore(input.skills);
  const competentPlus = input.skills.filter((s) => ['competent', 'advanced', 'mastered'].includes(s.state)).length;
  const mastered = input.skills.filter((s) => s.state === 'mastered').length;
  const stateOf = (slug: string) => input.skills.find((s) => s.slug === slug)?.state ?? 'locked';
  const atLeastAdvanced = (slug: string) => ['advanced', 'mastered'].includes(stateOf(slug));
  const indep6 = input.independentCompletions.filter((c) => c.difficulty >= 6).length;
  const pct = (x: number) => Math.round(x * 100);

  const gates: { level: MasteryLevel; requirements: MasteryRequirement[] }[] = [
    {
      level: 'Developing',
      requirements: [{ label: 'Skills at competent or better', current: competentPlus, target: 5, met: competentPlus >= 5 }],
    },
    {
      level: 'Capable',
      requirements: [
        { label: 'Weighted mastery score (%)', current: pct(score), target: 22, met: score >= 0.22 },
        { label: 'Skills at competent or better', current: competentPlus, target: 25, met: competentPlus >= 25 },
        { label: 'Independent project completions', current: input.independentCompletions.length, target: 1, met: input.independentCompletions.length >= 1 },
      ],
    },
    {
      level: 'Advanced',
      requirements: [
        { label: 'Weighted mastery score (%)', current: pct(score), target: 42, met: score >= 0.42 },
        { label: 'Independent completions at difficulty 6+', current: indep6, target: 4, met: indep6 >= 4 },
        { label: 'Debugging projects completed', current: input.debuggingCompleted, target: 2, met: input.debuggingCompleted >= 2 },
        { label: 'Design-intent projects completed', current: input.designIntentCompleted, target: 2, met: input.designIntentCompleted >= 2 },
      ],
    },
    {
      level: 'Expert',
      requirements: [
        { label: 'Weighted mastery score (%)', current: pct(score), target: 62, met: score >= 0.62 },
        { label: 'Capstones or engineering challenges completed', current: input.capstonesCompleted, target: 3, met: input.capstonesCompleted >= 3 },
        { label: 'Debugging features skill at advanced', current: atLeastAdvanced('debug-features') ? 1 : 0, target: 1, met: atLeastAdvanced('debug-features') },
        { label: 'Design intent skill at advanced', current: atLeastAdvanced('design-intent') ? 1 : 0, target: 1, met: atLeastAdvanced('design-intent') },
      ],
    },
    {
      level: 'Mastery',
      requirements: [
        { label: 'Weighted mastery score (%)', current: pct(score), target: 82, met: score >= 0.82 },
        { label: 'Capstones or engineering challenges completed', current: input.capstonesCompleted, target: 8, met: input.capstonesCompleted >= 8 },
        { label: 'Skills mastered', current: mastered, target: 12, met: mastered >= 12 },
        { label: 'Final engineering challenge delivered', current: input.finalProjectCompleted ? 1 : 0, target: 1, met: input.finalProjectCompleted },
      ],
    },
  ];

  let index = 0;
  for (const gate of gates) {
    if (gate.requirements.every((r) => r.met)) index += 1;
    else break;
  }
  const level = MASTERY_LEVELS[index]!;
  const nextGate = gates[index];
  return { level, index, score, next: nextGate ? { level: nextGate.level, requirements: nextGate.requirements } : null };
}
