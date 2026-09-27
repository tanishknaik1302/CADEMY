import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import {
  CHALLENGE_TIERS,
  pickChallenge,
  recommendNext,
  reviewQueue,
  weakSkillPlan,
  weakSkills,
  type ChallengeTier,
  type Recommendation,
} from '../engine/recommend';
import { Errors } from '../api/http';
import { loadLearner, type Learner } from './learner';

const today = (d = new Date()) => d.toISOString().slice(0, 10);

/** Computes the next project and records it (once per day per distinct project). */
export async function refreshRecommendation(userId: string, learner?: Learner): Promise<Recommendation | null> {
  const l = learner ?? (await loadLearner(userId));
  const rec = recommendNext(l.index.projects, l.index.skills, l.state);
  if (!rec) return null;
  const db = getDb();
  const latest = await db
    .select()
    .from(t.curriculumRecommendation)
    .where(and(eq(t.curriculumRecommendation.userId, userId), eq(t.curriculumRecommendation.kind, 'next')))
    .orderBy(desc(t.curriculumRecommendation.createdAt))
    .limit(1);
  const prev = latest[0];
  if (!prev || prev.projectSlug !== rec.project.slug || prev.day !== today()) {
    await db.insert(t.curriculumRecommendation).values({ userId, kind: 'next', projectSlug: rec.project.slug, reason: rec.reason, factors: rec.factors, day: today() });
  }
  return rec;
}

export function practicePlans(l: Learner) {
  const weak = weakSkills(l.state).slice(0, 3);
  return weak.map((slug) => {
    const plan = weakSkillPlan(slug, l.index.projects, l.state);
    return {
      skill: { slug, name: l.index.skills.get(slug)?.name ?? slug },
      lesson: slug,
      guided: plan.guided && { slug: plan.guided.slug, code: plan.guided.code, title: plan.guided.title, done: l.state.completed.has(plan.guided.slug) },
      medium: plan.medium && { slug: plan.medium.slug, code: plan.medium.code, title: plan.medium.title, done: l.state.completed.has(plan.medium.slug) },
      independent: plan.independent && { slug: plan.independent.slug, code: plan.independent.code, title: plan.independent.title, done: l.state.completed.has(plan.independent.slug) },
    };
  });
}

export function reviewList(l: Learner, limit = 6) {
  return reviewQueue(l.state)
    .slice(0, limit)
    .map((r) => {
      const practice = l.index.projects
        .filter((p) => p.skills.some((s) => s.slug === r.slug) && l.state.completed.has(p.slug))
        .sort((a, b) => a.difficulty - b.difficulty)[0];
      return { slug: r.slug, name: l.index.skills.get(r.slug)?.name ?? r.slug, overdueDays: r.overdueDays, practiceProject: practice ? { slug: practice.slug, code: practice.code, title: practice.title } : null };
    });
}

export async function challenge(userId: string, tier: ChallengeTier) {
  if (!CHALLENGE_TIERS.includes(tier)) throw Errors.invalid('Unknown challenge tier.');
  const l = await loadLearner(userId);
  const pick = pickChallenge(tier, l.index.projects, l.state);
  if (!pick) return null;
  await getDb()
    .insert(t.curriculumRecommendation)
    .values({ userId, kind: 'challenge', projectSlug: pick.project.slug, reason: pick.note, factors: { tier: CHALLENGE_TIERS.indexOf(tier) }, day: today() });
  return { project: { slug: pick.project.slug, code: pick.project.code, title: pick.project.title, difficulty: pick.project.difficulty, minutes: pick.project.minutes }, note: pick.note, tier };
}

/** Today's practice: one focus skill, one short exercise, one project. Stable for the day. */
export async function dailyPractice(userId: string, learner?: Learner) {
  const l = learner ?? (await loadLearner(userId));
  if (l.profile && !l.profile.dailyPractice) return null;
  const due = reviewQueue(l.state)[0]?.slug;
  const weak = weakSkills(l.state)[0];
  const recent = l.skills.filter((s) => s.practiceCount > 0).sort((a, b) => (b.lastPracticedAt?.getTime() ?? 0) - (a.lastPracticedAt?.getTime() ?? 0))[0]?.slug;
  const introducedNext = l.skills.find((s) => s.available && s.practiceCount === 0 && (s.state === 'learning' || s.state === 'locked'))?.slug;
  const focus = weak ?? due ?? recent ?? introducedNext ?? l.skills[0]?.slug;
  if (!focus) return null;
  const reason = weak === focus ? 'needs work' : due === focus ? 'due for review' : recent === focus ? 'recently practised' : 'coming up next';
  const next = recommendNext(l.index.projects, l.index.skills, l.state);
  const inProgress = l.state.inProgress[0];
  const projectSlug = inProgress?.slug ?? next?.project.slug ?? null;
  const project = projectSlug ? l.index.projectsBySlug.get(projectSlug) : undefined;
  return {
    day: today(),
    focus: { slug: focus, name: l.index.skills.get(focus)?.name ?? focus, reason },
    exerciseLesson: focus,
    project: project ? { slug: project.slug, code: project.code, title: project.title, continuing: Boolean(inProgress) } : null,
  };
}
