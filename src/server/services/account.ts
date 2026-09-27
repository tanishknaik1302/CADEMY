/** Data export. Account deletion is handled by Better Auth (/api/auth/delete-user) and cascades through every user-owned table. */
import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { listPersonalProjects } from './portfolio';

export async function exportUserData(userId: string) {
  const db = getDb();
  const [u, profile, lessons, progress, attempts, completions, hints, skills, quizzes, assessments, notes, bookmarks, achievements, recommendations, activity] = await Promise.all([
    db.select({ id: t.user.id, name: t.user.name, email: t.user.email, createdAt: t.user.createdAt }).from(t.user).where(eq(t.user.id, userId)),
    db.select().from(t.profile).where(eq(t.profile.userId, userId)),
    db.select().from(t.userLessonProgress).where(eq(t.userLessonProgress.userId, userId)),
    db.select().from(t.userProjectProgress).where(eq(t.userProjectProgress.userId, userId)),
    db.select().from(t.projectAttempt).where(eq(t.projectAttempt.userId, userId)),
    db.select().from(t.projectCompletion).where(eq(t.projectCompletion.userId, userId)),
    db.select().from(t.userHint).where(eq(t.userHint.userId, userId)),
    db.select().from(t.userSkill).where(eq(t.userSkill.userId, userId)),
    db.select().from(t.quizAttempt).where(eq(t.quizAttempt.userId, userId)),
    db.select().from(t.assessmentAttempt).where(eq(t.assessmentAttempt.userId, userId)),
    db.select().from(t.note).where(eq(t.note.userId, userId)),
    db.select().from(t.bookmark).where(eq(t.bookmark.userId, userId)),
    db.select().from(t.userAchievement).where(eq(t.userAchievement.userId, userId)),
    db.select().from(t.curriculumRecommendation).where(eq(t.curriculumRecommendation.userId, userId)),
    db.select().from(t.activity).where(eq(t.activity.userId, userId)),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    format: 'onshape-cad-academy-export/1',
    account: u[0] ?? null,
    profile: profile[0] ?? null,
    lessonProgress: lessons,
    projectProgress: progress,
    projectAttempts: attempts,
    projectCompletions: completions,
    hintsRevealed: hints,
    skills,
    quizAttempts: quizzes,
    assessmentAttempts: assessments,
    notes,
    bookmarks,
    achievements,
    recommendations,
    activity,
    personalProjects: (await listPersonalProjects(userId)).map((p) => ({ ...p, images: p.images.map((i) => ({ caption: i.caption, mediaId: i.mediaId })) })),
  };
}
