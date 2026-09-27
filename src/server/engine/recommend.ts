/**
 * Personalized curriculum engine (pure functions).
 *
 * The curriculum order is the backbone. Scores adjust it for weak skills,
 * skills due for review, available time and difficulty jumps, and every
 * recommendation carries a plain-language reason built from those factors.
 */
import { isDueForReview, isWeak, type SkillRole, type SkillState, type SkillStats } from './mastery';

export interface ProjectMeta {
  slug: string;
  number: number;
  code: string;
  title: string;
  level: number;
  difficulty: number;
  minutes: number;
  moduleSlug: string;
  type: string;
  independence: string;
  prerequisites: string[];
  skills: { slug: string; role: SkillRole }[];
}

export interface SkillMeta {
  slug: string;
  name: string;
  tier: number;
}

export type LearnerSkill = SkillStats & { state: SkillState };

export interface LearnerState {
  completed: Set<string>;
  inProgress: { slug: string; lastActivityAt: Date }[];
  skills: Map<string, LearnerSkill>;
  placementLevel: number | null;
  sessionMinutes: number;
  /** Difficulties of the most recent completions, newest first. */
  recentDifficulties: number[];
}

export interface Recommendation {
  project: ProjectMeta;
  reason: string;
  factors: Record<string, number>;
}

const PLACEMENT_DIFFICULTY = [1, 1, 4, 6, 7, 8];

export function currentDifficulty(state: LearnerState): number {
  const recent = state.recentDifficulties.slice(0, 5);
  if (recent.length > 0) return Math.max(...recent);
  return PLACEMENT_DIFFICULTY[state.placementLevel ?? 1] ?? 1;
}

export function prerequisitesMet(p: ProjectMeta, state: LearnerState, bySlug: Map<string, ProjectMeta>): boolean {
  return p.prerequisites.every((pre) => {
    if (state.completed.has(pre)) return true;
    const prereq = bySlug.get(pre);
    return prereq !== undefined && state.placementLevel !== null && prereq.level < state.placementLevel;
  });
}

export function missingPrerequisites(p: ProjectMeta, state: LearnerState, bySlug: Map<string, ProjectMeta>): ProjectMeta[] {
  return p.prerequisites
    .filter((pre) => !state.completed.has(pre))
    .map((pre) => bySlug.get(pre))
    .filter((x): x is ProjectMeta => Boolean(x) && !(state.placementLevel !== null && x!.level < state.placementLevel));
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function skillName(slug: string, skills: Map<string, SkillMeta>) {
  return skills.get(slug)?.name ?? slug;
}

export function explain(p: ProjectMeta, state: LearnerState, skills: Map<string, SkillMeta>, now: Date): string {
  const strong = [...state.skills.entries()]
    .filter(([, s]) => ['practicing', 'competent', 'advanced', 'mastered'].includes(s.state))
    .sort((a, b) => b[1].evidence - a[1].evidence)
    .slice(0, 4)
    .map(([slug]) => skillName(slug, skills));
  const introduces = p.skills.filter((s) => s.role === 'introduces').map((s) => skillName(s.slug, skills));
  const reinforced = p.skills
    .filter((s) => s.role !== 'introduces')
    .map((s) => ({ slug: s.slug, st: state.skills.get(s.slug) }))
    .filter((x) => x.st && (isWeak(x.st) || isDueForReview(x.st, now)))
    .map((x) => `${skillName(x.slug, skills)} (${x.st && isWeak(x.st) ? 'needs work' : 'due for review'})`);
  const practised = p.skills.filter((s) => s.role !== 'introduces').map((s) => skillName(s.slug, skills));

  const parts: string[] = [];
  if (strong.length && state.completed.size > 0) parts.push(`You've built up ${listNames(strong.slice(0, 3))}.`);
  if (introduces.length) parts.push(`This project introduces ${listNames(introduces.slice(0, 3))}${reinforced.length ? ` and reinforces ${listNames(reinforced.slice(0, 2))}` : ''}.`);
  else if (reinforced.length) parts.push(`It reinforces ${listNames(reinforced.slice(0, 3))}.`);
  else if (practised.length) parts.push(`It applies ${listNames(practised.slice(0, 3))} in a new context.`);
  if (!parts.length) parts.push('It is the next project in the curriculum sequence.');
  if (state.completed.size === 0 && state.placementLevel === null) parts.unshift('Start here.');
  return parts.join(' ');
}

export function scoreCandidate(p: ProjectMeta, index: number, total: number, state: LearnerState, now: Date): Record<string, number> {
  const f: Record<string, number> = {};
  f.order = 1 - index / Math.max(1, total);
  const weak = p.skills.filter((s) => s.role !== 'introduces' && state.skills.get(s.slug) && isWeak(state.skills.get(s.slug)!)).length;
  const due = p.skills.filter((s) => s.role !== 'introduces' && state.skills.get(s.slug) && isDueForReview(state.skills.get(s.slug)!, now)).length;
  f.weakSkills = Math.min(0.5, 0.25 * weak);
  f.reviewDue = Math.min(0.3, 0.15 * due);
  f.newSkills = Math.min(0.15, 0.05 * p.skills.filter((s) => s.role === 'introduces').length);
  f.timeFit = p.minutes <= state.sessionMinutes ? 0.1 : p.minutes > 2 * state.sessionMinutes ? -0.15 : 0;
  const jump = p.difficulty - currentDifficulty(state);
  f.difficultyJump = jump > 2 ? -0.3 * (jump - 2) : 0;
  return f;
}

export function recommendNext(projects: ProjectMeta[], skills: Map<string, SkillMeta>, state: LearnerState, now = new Date()): Recommendation | null {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const inProgress = new Set(state.inProgress.map((x) => x.slug));
  const ordered = [...projects].sort((a, b) => a.number - b.number);
  const candidates = ordered.filter((p) => !state.completed.has(p.slug) && !inProgress.has(p.slug) && prerequisitesMet(p, state, bySlug));
  if (candidates.length === 0) return null;
  // Only the front of the eligible queue competes; the curriculum order stays the backbone.
  const window = candidates.slice(0, 6);
  let best: Recommendation | null = null;
  let bestScore = -Infinity;
  window.forEach((p, i) => {
    const factors = scoreCandidate(p, i, window.length, state, now);
    const total = Object.values(factors).reduce((a, b) => a + b, 0);
    if (total > bestScore) {
      bestScore = total;
      best = { project: p, reason: explain(p, state, skills, now), factors };
    }
  });
  return best;
}

/** Four-step plan for a weak skill: refresher lesson → guided → medium → independent. */
export function weakSkillPlan(skillSlug: string, projects: ProjectMeta[], state: LearnerState) {
  const involving = projects
    .filter((p) => p.skills.some((s) => s.slug === skillSlug))
    .sort((a, b) => a.difficulty - b.difficulty || a.number - b.number);
  const guidedKinds = new Set(['tutorial', 'guided']);
  const guided = involving.find((p) => guidedKinds.has(p.independence));
  const medium = involving.find((p) => p.independence === 'partial' && p !== guided) ?? involving.find((p) => p !== guided && p.difficulty >= (guided?.difficulty ?? 0));
  const independent = involving.find((p) => ['independent', 'challenge', 'capstone'].includes(p.independence) && !state.completed.has(p.slug)) ?? involving.find((p) => ['independent', 'challenge', 'capstone'].includes(p.independence));
  return {
    skill: skillSlug,
    lesson: skillSlug,
    guided: guided ?? null,
    medium: medium && medium !== guided ? medium : null,
    independent: independent && independent !== medium && independent !== guided ? independent : null,
  };
}

export function reviewQueue(state: LearnerState, now = new Date()) {
  return [...state.skills.entries()]
    .filter(([, s]) => isDueForReview(s, now))
    .sort((a, b) => (a[1].nextReviewAt?.getTime() ?? 0) - (b[1].nextReviewAt?.getTime() ?? 0))
    .map(([slug, s]) => ({ slug, overdueDays: Math.floor((now.getTime() - (s.nextReviewAt?.getTime() ?? now.getTime())) / 86400000) }));
}

export function weakSkills(state: LearnerState): string[] {
  return [...state.skills.entries()]
    .filter(([, s]) => isWeak(s))
    .sort((a, b) => b[1].struggle - a[1].struggle)
    .map(([slug]) => slug);
}

export const CHALLENGE_TIERS = ['practice', 'easy', 'normal', 'hard', 'expert', 'master'] as const;
export type ChallengeTier = (typeof CHALLENGE_TIERS)[number];

export function pickChallenge(
  tier: ChallengeTier,
  projects: ProjectMeta[],
  state: LearnerState,
  rng: () => number = Math.random,
): { project: ProjectMeta; note: string } | null {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const cur = currentDifficulty(state);
  const eligible = (p: ProjectMeta) => prerequisitesMet(p, state, bySlug);
  const missing = (p: ProjectMeta) => missingPrerequisites(p, state, bySlug).length;
  const band = (lo: number, hi: number) => (p: ProjectMeta) => p.difficulty >= lo && p.difficulty <= hi;

  let pool: ProjectMeta[] = [];
  let note = '';
  switch (tier) {
    case 'practice': {
      const weak = new Set(weakSkills(state));
      pool = projects.filter((p) => (state.completed.has(p.slug) || eligible(p)) && p.difficulty <= Math.max(1, cur - 1));
      const focused = pool.filter((p) => p.skills.some((s) => weak.has(s.slug)));
      if (focused.length) pool = focused;
      note = 'A repeat or easier project to rebuild without hints. On a repeat, Blind rebuild (above the steps) hides the step text.';
      break;
    }
    case 'easy':
      pool = projects.filter((p) => !state.completed.has(p.slug) && eligible(p) && band(cur - 1, cur)(p));
      note = 'Within your comfort zone.';
      break;
    case 'normal':
      pool = projects.filter((p) => !state.completed.has(p.slug) && eligible(p) && band(cur, cur + 1)(p));
      note = 'At your current level.';
      break;
    case 'hard':
      pool = projects.filter((p) => !state.completed.has(p.slug) && missing(p) <= 1 && band(cur + 1, cur + 2)(p));
      note = 'A stretch above your current level.';
      break;
    case 'expert':
      pool = projects.filter((p) => !state.completed.has(p.slug) && missing(p) <= 2 && band(cur + 2, cur + 3)(p));
      note = 'Well above your current level. Expect to use hints.';
      break;
    case 'master':
      pool = projects.filter((p) => !state.completed.has(p.slug) && p.level === 5);
      note = 'A level 5 engineering assignment.';
      break;
  }
  if (pool.length === 0 && tier !== 'master') {
    // Widen: anything not completed that is eligible, nearest in difficulty to the band.
    pool = projects.filter((p) => !state.completed.has(p.slug) && eligible(p));
    note = `${note} Nothing matched the exact band, so this is the closest available project.`.trim();
  }
  if (pool.length === 0) return null;
  const project = pool[Math.floor(rng() * pool.length) % pool.length]!;
  const gaps = missingPrerequisites(project, state, bySlug);
  if (gaps.length) note += ` It builds on ${gaps.map((g) => g.code).join(', ')}, which you have not completed.`;
  return { project, note };
}
