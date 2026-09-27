import { desc, eq } from 'drizzle-orm';
import { getDb, type Database } from '../db/client';
import { activity } from '../db/schema';

export type ActivityType =
  | 'lesson_started'
  | 'lesson_completed'
  | 'project_started'
  | 'project_restarted'
  | 'project_completed'
  | 'hint_revealed'
  | 'solution_viewed'
  | 'quiz_completed'
  | 'assessment_completed'
  | 'achievement_earned'
  | 'personal_project_created';

export async function logActivity(
  userId: string,
  type: ActivityType,
  target?: { type: string; slug: string },
  meta: Record<string, unknown> = {},
  db: Pick<Database, 'insert'> = getDb(),
) {
  await db.insert(activity).values({ userId, type, targetType: target?.type ?? null, targetSlug: target?.slug ?? null, meta });
}

export async function recentActivity(userId: string, limit = 20) {
  return getDb().select().from(activity).where(eq(activity.userId, userId)).orderBy(desc(activity.createdAt)).limit(limit);
}
