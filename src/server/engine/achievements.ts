/**
 * Achievement rules (pure). Achievements mark real milestones; each rule is a
 * predicate over the learner's completion history.
 */
export interface CompletionFact {
  slug: string;
  type: string;
  independence: string;
  level: number;
  difficulty: number;
  parts: number;
  skills: string[];
  solutionViewed: boolean;
  performance: number;
}

export interface AchievementContext {
  completions: CompletionFact[];
  projectsByLevel: Map<number, string[]>;
  finalProjectSlug: string;
}

type Rule = (ctx: AchievementContext) => boolean;

const has = (ctx: AchievementContext, pred: (c: CompletionFact) => boolean) => ctx.completions.some(pred);
const levelDone = (level: number): Rule => (ctx) => {
  const required = ctx.projectsByLevel.get(level) ?? [];
  const done = new Set(ctx.completions.map((c) => c.slug));
  return required.length > 0 && required.every((s) => done.has(s));
};

export const ACHIEVEMENT_RULES: Record<string, Rule> = {
  'first-fully-constrained-sketch': (ctx) => has(ctx, (c) => c.skills.includes('fully-constrained')),
  'first-revolve': (ctx) => has(ctx, (c) => c.skills.includes('revolve')),
  'first-repair': (ctx) => has(ctx, (c) => c.type === 'debugging'),
  'first-design-intent-test': (ctx) => has(ctx, (c) => c.type === 'design_intent'),
  'first-independent-project': (ctx) => has(ctx, (c) => ['independent', 'challenge', 'capstone'].includes(c.independence) && !c.solutionViewed),
  'first-configuration': (ctx) => has(ctx, (c) => c.skills.includes('config-inputs') || c.skills.includes('config-variables')),
  'first-loft': (ctx) => has(ctx, (c) => c.skills.includes('loft')),
  'first-surface-model': (ctx) => has(ctx, (c) => c.skills.includes('surface-basics')),
  'first-assembly': (ctx) => has(ctx, (c) => c.skills.includes('assembly-basics')),
  'first-mechanism': (ctx) => has(ctx, (c) => c.skills.includes('mate-relations')),
  'first-complex-assembly': (ctx) => has(ctx, (c) => c.parts >= 10),
  'first-sheet-metal-part': (ctx) => has(ctx, (c) => c.skills.includes('sheet-metal-model')),
  'first-engineering-drawing': (ctx) => has(ctx, (c) => c.skills.includes('drawing-views')),
  'first-capstone': (ctx) => has(ctx, (c) => c.independence === 'capstone'),
  'level-1-complete': levelDone(1),
  'level-2-complete': levelDone(2),
  'level-3-complete': levelDone(3),
  'level-4-complete': levelDone(4),
  'level-5-complete': levelDone(5),
  'final-engineering-challenge': (ctx) => has(ctx, (c) => c.slug === ctx.finalProjectSlug),
};

export function evaluateAchievements(ctx: AchievementContext, known: Iterable<string>): string[] {
  const knownSet = new Set(known);
  return Object.entries(ACHIEVEMENT_RULES)
    .filter(([slug, rule]) => knownSet.has(slug) && rule(ctx))
    .map(([slug]) => slug);
}
