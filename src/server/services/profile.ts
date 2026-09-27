import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/client';
import { profile, user } from '../db/schema';
import { adminEmails } from './admin-access';

export type Profile = typeof profile.$inferSelect;

export const experienceValues = ['none', 'some', 'regular', 'professional'] as const;

export const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Display name is required.').max(60),
    experienceLevel: z.enum(experienceValues),
    cadExperience: z.enum(experienceValues),
    onshapeExperience: z.enum(experienceValues),
    interests: z.array(z.string().trim().min(1).max(40)).max(12),
    goals: z.string().trim().max(600),
    units: z.enum(['metric', 'imperial']),
    weeklyTargetMinutes: z.number().int().min(0).max(40 * 60),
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
  experienceLevel: true,
  cadExperience: true,
  onshapeExperience: true,
  units: true,
  weeklyTargetMinutes: true,
  sessionMinutes: true,
});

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
