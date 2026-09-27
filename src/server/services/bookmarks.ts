import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { assertTargetExists, targetTitles, targetTypes, type TargetType } from './notes';

export const bookmarkSchema = z.object({ targetType: z.enum(targetTypes), targetSlug: z.string().min(1).max(120) });

export async function addBookmark(userId: string, input: z.infer<typeof bookmarkSchema>) {
  await assertTargetExists(input.targetType, input.targetSlug);
  await getDb().insert(t.bookmark).values({ userId, ...input }).onConflictDoNothing();
  return { saved: true };
}

export async function removeBookmark(userId: string, input: z.infer<typeof bookmarkSchema>) {
  await getDb()
    .delete(t.bookmark)
    .where(and(eq(t.bookmark.userId, userId), eq(t.bookmark.targetType, input.targetType), eq(t.bookmark.targetSlug, input.targetSlug)));
  return { saved: false };
}

export async function isBookmarked(userId: string, type: TargetType, slug: string) {
  const rows = await getDb()
    .select({ id: t.bookmark.id })
    .from(t.bookmark)
    .where(and(eq(t.bookmark.userId, userId), eq(t.bookmark.targetType, type), eq(t.bookmark.targetSlug, slug)))
    .limit(1);
  return Boolean(rows[0]);
}

export async function listBookmarks(userId: string) {
  const rows = await getDb().select().from(t.bookmark).where(eq(t.bookmark.userId, userId)).orderBy(desc(t.bookmark.createdAt));
  const titles = await targetTitles(rows.map((r) => ({ type: r.targetType, slug: r.targetSlug })));
  return rows.map((r) => ({ id: r.id, targetType: r.targetType, targetSlug: r.targetSlug, title: titles.get(`${r.targetType}:${r.targetSlug}`) ?? r.targetSlug, createdAt: r.createdAt }));
}
