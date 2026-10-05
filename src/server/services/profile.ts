import { and, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/client';
import { profile, user } from '../db/schema';
import { adminEmails } from './admin-access';

export type Profile = typeof profile.$inferSelect;

export const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Display name is required.').max(60),
    units: z.enum(['metric', 'imperial']),
    sessionMinutes: z.number().int().min(10).max(480),
    dailyPractice: z.boolean(),
    remindUnfinished: z.boolean(),
    remindReview: z.boolean(),
  })
  .partial();

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

/** Returns the learner's profile, creating it with defaults on first access. */
export async function ensureProfile(u: { id: string; email: string; name: string }): Promise<Profile> {
  const db = getDb();
  const existing = await db.select().from(profile).where(eq(profile.userId, u.id)).limit(1);
  if (existing[0]) return existing[0];
  const role = adminEmails().has(u.email.toLowerCase()) ? 'admin' : 'learner';
  const inserted = await db
    .insert(profile)
    .values({ userId: u.id, displayName: u.name?.trim() || u.email.split('@')[0] || 'Learner', role })
    .onConflictDoNothing()
    .returning();
  if (inserted[0]) return inserted[0];
  const again = await db.select().from(profile).where(eq(profile.userId, u.id)).limit(1);
  return again[0]!;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const rows = await getDb().select().from(profile).where(eq(profile.userId, userId)).limit(1);
  return rows[0] ?? null;
}

export async function updateProfile(u: { id: string; email: string; name: string }, patch: ProfileUpdate): Promise<Profile> {
  const current = await ensureProfile(u);
  if (Object.keys(patch).length === 0) return current;
  const rows = await getDb().update(profile).set(patch).where(eq(profile.userId, u.id)).returning();
  if (patch.displayName) await getDb().update(user).set({ name: patch.displayName }).where(eq(user.id, u.id));
  return rows[0]!;
}

export const onboardingSchema = profileUpdateSchema.required({
  displayName: true,
  units: true,
  sessionMinutes: true,
});

/** Finishes setup with the defaults, so the learner can go straight to the dashboard. Everything stays editable in Settings. */
export async function skipOnboarding(u: { id: string; email: string; name: string }): Promise<Profile> {
  const current = await ensureProfile(u);
  if (current.onboardedAt) return current;
  const rows = await getDb().update(profile).set({ onboardedAt: new Date() }).where(eq(profile.userId, u.id)).returning();
  return rows[0]!;
}

/** Records that the tutorial was offered on Home. True only the first time: it is offered once per account. */
export async function markTutorialOffered(userId: string): Promise<boolean> {
  const rows = await getDb()
    .update(profile)
    .set({ tutorialOfferedAt: new Date() })
    .where(and(eq(profile.userId, userId), isNull(profile.tutorialOfferedAt)))
    .returning({ userId: profile.userId });
  return rows.length > 0;
}

export async function completeOnboarding(u: { id: string; email: string; name: string }, data: z.infer<typeof onboardingSchema>): Promise<Profile> {
  await ensureProfile(u);
  const rows = await getDb()
    .update(profile)
    .set({ ...data, onboardedAt: new Date() })
    .where(eq(profile.userId, u.id))
    .returning();
  await getDb().update(user).set({ name: data.displayName }).where(eq(user.id, u.id));
  return rows[0]!;
}
