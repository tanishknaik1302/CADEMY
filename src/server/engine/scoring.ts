/** Quiz and placement scoring (pure). */

export interface ScorableQuestion {
  id: string;
  skill: string;
  answer: number;
  choices: string[];
  explanation: string;
  level?: number;
}

export interface QuestionResult {
  id: string;
  skill: string;
  chosen: number | null;
  answer: number;
  correct: boolean;
  explanation: string;
}

export function scoreAnswers(questions: ScorableQuestion[], answers: Record<string, number>) {
  const results: QuestionResult[] = questions.map((q) => {
    const chosen = Number.isInteger(answers[q.id]) ? (answers[q.id] as number) : null;
    return { id: q.id, skill: q.skill, chosen, answer: q.answer, correct: chosen === q.answer, explanation: q.explanation };
  });
  const bySkill: Record<string, { correct: number; total: number }> = {};
  for (const r of results) {
    const b = (bySkill[r.skill] ??= { correct: 0, total: 0 });
    b.total += 1;
    if (r.correct) b.correct += 1;
  }
  return { score: results.filter((r) => r.correct).length, total: questions.length, results, bySkill };
}

export interface PlacementInput {
  questions: (ScorableQuestion & { level: number })[];
  answers: Record<string, number>;
  /** Skill → level at which the curriculum introduces it. */
  skillLevels: Map<string, number>;
  /** Projects in order, used to pick the starting project. */
  projects: { slug: string; level: number; number: number; moduleSlug: string }[];
  modules: { slug: string; level: number; order: number }[];
}

export interface PlacementOutcome {
  level: number;
  strongSkills: string[];
  weakSkills: string[];
  missingPrerequisites: string[];
  recommendedProject: string | null;
  recommendedPath: string[];
  byLevel: { level: number; correct: number; total: number }[];
  score: number;
  total: number;
}

/** A level counts as known at ≥ 75 % correct; placement stops at the first gap and never skips to level 5. */
export const PLACEMENT_PASS = 0.75;

export function placement(input: PlacementInput): PlacementOutcome {
  const scored = scoreAnswers(input.questions, input.answers);
  const levels = [...new Set(input.questions.map((q) => q.level))].sort((a, b) => a - b);
  const byLevel = levels.map((level) => {
    const qs = scored.results.filter((r) => input.questions.find((q) => q.id === r.id)?.level === level);
    return { level, correct: qs.filter((r) => r.correct).length, total: qs.length };
  });

  let startLevel = 1;
  for (const b of byLevel) {
    if (b.level >= 5) break;
    if (b.total > 0 && b.correct / b.total >= PLACEMENT_PASS && b.level === startLevel) startLevel = b.level + 1;
    else break;
  }
  startLevel = Math.min(startLevel, 4);

  const strongSkills: string[] = [];
  const weakSkills: string[] = [];
  for (const [skill, r] of Object.entries(scored.bySkill)) {
    if (r.correct === r.total) strongSkills.push(skill);
    else if (r.correct / r.total <= 0.5) weakSkills.push(skill);
  }
  const missingPrerequisites = weakSkills.filter((s) => (input.skillLevels.get(s) ?? 1) < startLevel);
  const first = input.projects.filter((p) => p.level === startLevel).sort((a, b) => a.number - b.number)[0];
  const path = input.modules
    .filter((m) => m.level >= startLevel)
    .sort((a, b) => a.level - b.level || a.order - b.order)
    .slice(0, 4)
    .map((m) => m.slug);
  return {
    level: startLevel,
    strongSkills,
    weakSkills,
    missingPrerequisites,
    recommendedProject: first?.slug ?? null,
    recommendedPath: path,
    byLevel,
    score: scored.score,
    total: scored.total,
  };
}
