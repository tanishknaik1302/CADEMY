import { proseToText } from '@/lib/prose-text';
import { computeMastery, type MasteryInput } from '../engine/mastery';
import { nextAction, percentComplete } from '../engine/progress';
import { recentActivity } from './activity';
import { listBookmarks } from './bookmarks';
import { getProjectRecord } from './content';
import { loadLearner, type Learner } from './learner';
import { targetTitles } from './notes';
import { dailyPractice, practicePlans, refreshRecommendation, reviewList } from './recommendations';

export function masteryFor(l: Learner) {
  const facts = l.completions.map((c) => ({ c, p: l.index.projectsBySlug.get(c.projectSlug) })).filter((x) => x.p);
  const input: MasteryInput = {
    skills: l.skills.map((s) => ({ slug: s.slug, tier: s.tier, state: s.state })),
    independentCompletions: facts
      .filter(({ c, p }) => ['independent', 'challenge', 'capstone'].includes(p!.independence) && !c.solutionViewed && c.performance >= 0.75)
      .map(({ p }) => ({ difficulty: p!.difficulty, level: p!.level })),
    capstonesCompleted: new Set(facts.filter(({ p }) => ['challenge', 'capstone'].includes(p!.independence)).map(({ p }) => p!.slug)).size,
    debuggingCompleted: new Set(facts.filter(({ p }) => p!.type === 'debugging').map(({ p }) => p!.slug)).size,
    designIntentCompleted: new Set(facts.filter(({ p }) => p!.type === 'design_intent').map(({ p }) => p!.slug)).size,
    finalProjectCompleted: Boolean(l.index.finalProjectSlug && l.state.completed.has(l.index.finalProjectSlug)),
  };
  return computeMastery(input);
}

export async function getDashboard(userId: string) {
  const l = await loadLearner(userId);
  const idx = l.index;

  let continueBlock = null;
  const current = l.state.inProgress[0];
  if (current) {
    const record = await getProjectRecord(current.slug);
    const row = l.progress.find((p) => p.projectSlug === current.slug);
    if (record && row) {
      const snap = { stepsDone: row.stepsDone, checklistDone: row.checklistDone, evidence: row.evidence };
      const action = nextAction(record.steps, record.validationChecklist, snap);
      continueBlock = {
        slug: record.slug,
        code: record.code,
        title: record.title,
        percent: percentComplete(record.steps, record.validationChecklist, snap),
        nextAction: action ? proseToText(action, { dims: record.dimensions }) : null,
        lastActivityAt: row.lastActivityAt.toISOString(),
      };
    }
  }

  const unfinished = l.state.inProgress
    .slice(1, 6)
    .map((x) => ({ p: idx.projectsBySlug.get(x.slug), at: x.lastActivityAt }))
    .filter((x) => x.p)
    .map((x) => ({ slug: x.p!.slug, code: x.p!.code, title: x.p!.title, lastActivityAt: x.at.toISOString() }));

  const rec = await refreshRecommendation(userId, l);
  const anchorSlug = continueBlock?.slug ?? rec?.project.slug ?? null;
  const anchor = anchorSlug ? idx.projectsBySlug.get(anchorSlug) : undefined;
  const mod = anchor ? idx.modules.find((m) => m.slug === anchor.moduleSlug) : undefined;
  const moduleProjects = mod ? idx.projects.filter((p) => p.moduleSlug === mod.slug) : [];
  const course = mod ? idx.courses.find((c) => c.slug === mod.courseSlug) : undefined;

  const mastery = masteryFor(l);
  const counts = { locked: 0, learning: 0, practicing: 0, competent: 0, advanced: 0, mastered: 0 };
  for (const s of l.skills) counts[s.state] += 1;

  const byLevel = idx.courses.map((c) => {
    const all = idx.projects.filter((p) => p.level === c.level);
    return { level: c.level, slug: c.slug, title: c.title, total: all.length, completed: all.filter((p) => l.state.completed.has(p.slug)).length };
  });
  const capstones = idx.projects.filter((p) => ['challenge', 'capstone'].includes(p.independence));

  const activity = await recentActivity(userId, 8);
  const titles = await targetTitles(activity.filter((a) => a.targetType && a.targetSlug).map((a) => ({ type: a.targetType!, slug: a.targetSlug! })));

  const recentlyLearned = l.skills
    .filter((s) => ['practicing', 'competent', 'advanced', 'mastered'].includes(s.state) && s.updatedAt)
    .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0))
    .slice(0, 5)
    .map((s) => ({ slug: s.slug, name: s.name, state: s.state }));

  const saved = (await listBookmarks(userId)).filter((b) => b.targetType === 'project').slice(0, 5);

  return {
    profile: l.profile && {
      displayName: l.profile.displayName,
      units: l.profile.units,
      placementLevel: l.profile.placementLevel,
      placementDone: Boolean(l.profile.placementCompletedAt),
      onboarded: Boolean(l.profile.onboardedAt),
      tutorialOffered: Boolean(l.profile.tutorialOfferedAt),
      dailyPractice: l.profile.dailyPractice,
      remindUnfinished: l.profile.remindUnfinished,
      remindReview: l.profile.remindReview,
    },
    continue: continueBlock,
    unfinished,
    next: rec ? { slug: rec.project.slug, code: rec.project.code, title: rec.project.title, minutes: rec.project.minutes, difficulty: rec.project.difficulty, reason: rec.reason } : null,
    position: mod && course ? { level: course.level, levelTitle: course.title, moduleCode: mod.code, moduleTitle: mod.title, moduleSlug: mod.slug, remaining: moduleProjects.filter((p) => !l.state.completed.has(p.slug)).length, total: moduleProjects.length } : null,
    mastery,
    skillCounts: counts,
    totalSkills: l.skills.length,
    weak: practicePlans(l),
    review: reviewList(l),
    recentlyLearned,
    byLevel,
    completedTotal: l.state.completed.size,
    projectTotal: idx.projects.length,
    capstones: { completed: capstones.filter((p) => l.state.completed.has(p.slug)).length, total: capstones.length },
    activity: activity.map((a) => ({ id: a.id, type: a.type, targetType: a.targetType, targetSlug: a.targetSlug, title: a.targetType && a.targetSlug ? titles.get(`${a.targetType}:${a.targetSlug}`) ?? a.targetSlug : null, meta: a.meta, createdAt: a.createdAt.toISOString() })),
    saved,
    daily: await dailyPractice(userId, l),
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;
