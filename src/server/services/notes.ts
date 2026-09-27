import { and, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { Errors } from '../api/http';
import { getDb } from '../db/client';
import * as t from '../db/schema';

export const targetTypes = ['project', 'lesson', 'skill'] as const;
export type TargetType = (typeof targetTypes)[number];

export const noteSchema = z.object({
  targetType: z.enum(targetTypes),
  targetSlug: z.string().min(1).max(120),
  body: z.string().max(20_000),
});

/** Confirms the target exists and is published before attaching user data to it. */
export async function assertTargetExists(type: TargetType, slug: string) {
  const db = getDb();
  const table = type === 'project' ? t.project : type === 'lesson' ? t.lesson : t.skill;
  const rows = await db.select({ slug: table.slug }).from(table).where(and(eq(table.slug, slug), eq(table.published, true))).limit(1);
  if (!rows[0]) throw Errors.notFound(type[0]!.toUpperCase() + type.slice(1));
}

export async function getNote(userId: string, type: TargetType, slug: string) {
  const rows = await getDb()
    .select()
    .from(t.note)
    .where(and(eq(t.note.userId, userId), eq(t.note.targetType, type), eq(t.note.targetSlug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

/** Saves (or clears, when empty) the learner's note on a target. */
export async function saveNote(userId: string, input: z.infer<typeof noteSchema>) {
  await assertTargetExists(input.targetType, input.targetSlug);
  const db = getDb();
  if (!input.body.trim()) {
    await db.delete(t.note).where(and(eq(t.note.userId, userId), eq(t.note.targetType, input.targetType), eq(t.note.targetSlug, input.targetSlug)));
    return null;
  }
  const [row] = await db
    .insert(t.note)
    .values({ userId, targetType: input.targetType, targetSlug: input.targetSlug, body: input.body })
    .onConflictDoUpdate({ target: [t.note.userId, t.note.targetType, t.note.targetSlug], set: { body: input.body, updatedAt: new Date() } })
    .returning();
  return row!;
}

export async function listNotes(userId: string) {
  const db = getDb();
  const rows = await db.select().from(t.note).where(eq(t.note.userId, userId)).orderBy(desc(t.note.updatedAt));
  const titles = await targetTitles(rows.map((r) => ({ type: r.targetType, slug: r.targetSlug })));
  return rows.map((r) => ({ ...r, title: titles.get(`${r.targetType}:${r.targetSlug}`) ?? r.targetSlug }));
}

export async function targetTitles(targets: { type: string; slug: string }[]) {
  const db = getDb();
  const out = new Map<string, string>();
  const bySlug = (type: string) => targets.filter((x) => x.type === type).map((x) => x.slug);
  const projects = bySlug('project');
  const lessons = bySlug('lesson');
  const skills = bySlug('skill');
  if (projects.length) for (const r of await db.select({ slug: t.project.slug, title: t.project.title, code: t.project.code }).from(t.project).where(inArray(t.project.slug, projects))) out.set(`project:${r.slug}`, `${r.code} ${r.title}`);
  if (lessons.length) for (const r of await db.select({ slug: t.lesson.slug, title: t.lesson.title }).from(t.lesson).where(inArray(t.lesson.slug, lessons))) out.set(`lesson:${r.slug}`, r.title);
  if (skills.length) for (const r of await db.select({ slug: t.skill.slug, name: t.skill.name }).from(t.skill).where(inArray(t.skill.slug, skills))) out.set(`skill:${r.slug}`, r.name);
  return out;
}
