/**
 * Personal projects (the learner's own CAD log and private portfolio) and their
 * screenshots. Images are validated by content (magic bytes), capped in size
 * and count, stored in PostgreSQL and served only to their owner.
 */
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { isOnshapeDocumentUrl } from '@/lib/onshape-url';
import { Errors } from '../api/http';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { logActivity } from './activity';

const fields = {
  name: z.string().trim().min(1, 'Name is required.').max(120),
  description: z.string().trim().max(4000),
  onshapeUrl: z.union([z.string().trim().max(500), z.null()]).refine((v) => !v || isOnshapeDocumentUrl(v), 'Use a full Onshape document link (https://cad.onshape.com/documents/…).'),
  notes: z.string().max(20_000),
  status: z.enum(['planned', 'active', 'done', 'archived']),
  section: z.enum(['foundations', 'intermediate', 'advanced', 'engineering', 'capstone', 'personal']),
  skills: z.array(z.string().min(1).max(80)).max(30),
};

export const personalProjectSchema = z.object({
  name: fields.name,
  description: fields.description.default(''),
  onshapeUrl: fields.onshapeUrl.optional(),
  notes: fields.notes.default(''),
  status: fields.status.default('active'),
  section: fields.section.default('personal'),
  skills: fields.skills.default([]),
});

/**
 * Built from the bare fields, not personalProjectSchema.partial(): in Zod 4 a
 * partial of a defaulted field still fills in the default, which would reset
 * every field the PATCH did not mention.
 */
export const personalProjectPatchSchema = z.object(fields).partial();

export const MAX_IMAGE_BYTES = 1_500_000;
export const MAX_IMAGES_PER_PROJECT = 6;

export function sniffImageType(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

async function validSkillSlugs(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = await getDb().select({ slug: t.skill.slug }).from(t.skill).where(inArray(t.skill.slug, slugs));
  return rows.map((r) => r.slug);
}

async function owned(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) throw Errors.notFound('Project');
  const rows = await getDb()
    .select()
    .from(t.personalProject)
    .where(and(eq(t.personalProject.id, id), eq(t.personalProject.userId, userId)))
    .limit(1);
  if (!rows[0]) throw Errors.notFound('Project');
  return rows[0];
}

export async function listPersonalProjects(userId: string) {
  const db = getDb();
  const projects = await db.select().from(t.personalProject).where(eq(t.personalProject.userId, userId)).orderBy(desc(t.personalProject.updatedAt));
  if (!projects.length) return [];
  const ids = projects.map((p) => p.id);
  const [skills, images] = await Promise.all([
    db.select().from(t.personalProjectSkill).where(inArray(t.personalProjectSkill.personalProjectId, ids)),
    db.select({ id: t.personalProjectImage.id, projectId: t.personalProjectImage.personalProjectId, mediaId: t.personalProjectImage.mediaId, caption: t.personalProjectImage.caption }).from(t.personalProjectImage).where(inArray(t.personalProjectImage.personalProjectId, ids)).orderBy(asc(t.personalProjectImage.createdAt)),
  ]);
  return projects.map((p) => ({
    ...p,
    skills: skills.filter((s) => s.personalProjectId === p.id).map((s) => s.skillSlug),
    images: images.filter((i) => i.projectId === p.id).map((i) => ({ id: i.id, mediaId: i.mediaId, caption: i.caption })),
  }));
}

export async function getPersonalProject(userId: string, id: string) {
  const p = await owned(userId, id);
  const all = await listPersonalProjects(userId);
  return all.find((x) => x.id === p.id)!;
}

export async function createPersonalProject(userId: string, input: z.infer<typeof personalProjectSchema>) {
  const skills = await validSkillSlugs(input.skills);
  const created = await getDb().transaction(async (tx) => {
    const [row] = await tx
      .insert(t.personalProject)
      .values({ userId, name: input.name, description: input.description, onshapeUrl: input.onshapeUrl || null, notes: input.notes, status: input.status, section: input.section })
      .returning();
    if (skills.length) await tx.insert(t.personalProjectSkill).values(skills.map((skillSlug) => ({ personalProjectId: row!.id, skillSlug })));
    return row!;
  });
  await logActivity(userId, 'personal_project_created', { type: 'personal_project', slug: created.id });
  return getPersonalProject(userId, created.id);
}

export async function updatePersonalProject(userId: string, id: string, patch: z.infer<typeof personalProjectPatchSchema>) {
  await owned(userId, id);
  const { skills, ...fields } = patch;
  await getDb().transaction(async (tx) => {
    if (Object.keys(fields).length) {
      await tx
        .update(t.personalProject)
        .set({ ...fields, ...(fields.onshapeUrl !== undefined ? { onshapeUrl: fields.onshapeUrl || null } : {}), updatedAt: new Date() })
        .where(and(eq(t.personalProject.id, id), eq(t.personalProject.userId, userId)));
    }
    if (skills) {
      const valid = await validSkillSlugs(skills);
      await tx.delete(t.personalProjectSkill).where(eq(t.personalProjectSkill.personalProjectId, id));
      if (valid.length) await tx.insert(t.personalProjectSkill).values(valid.map((skillSlug) => ({ personalProjectId: id, skillSlug })));
    }
  });
  return getPersonalProject(userId, id);
}

export async function deletePersonalProject(userId: string, id: string) {
  await owned(userId, id);
  const db = getDb();
  const images = await db.select({ mediaId: t.personalProjectImage.mediaId }).from(t.personalProjectImage).where(eq(t.personalProjectImage.personalProjectId, id));
  await db.transaction(async (tx) => {
    await tx.delete(t.personalProject).where(and(eq(t.personalProject.id, id), eq(t.personalProject.userId, userId)));
    if (images.length) await tx.delete(t.media).where(and(inArray(t.media.id, images.map((i) => i.mediaId)), eq(t.media.userId, userId)));
  });
  return { deleted: true };
}

export async function addImage(userId: string, projectId: string, file: { bytes: Uint8Array; caption: string }) {
  await owned(userId, projectId);
  if (file.bytes.length === 0) throw Errors.invalid('The file is empty.');
  if (file.bytes.length > MAX_IMAGE_BYTES) throw Errors.invalid(`Images must be under ${(MAX_IMAGE_BYTES / 1_000_000).toFixed(1)} MB.`);
  const mime = sniffImageType(file.bytes);
  if (!mime) throw Errors.invalid('Only PNG, JPEG or WebP images are accepted.');
  const db = getDb();
  const count = await db.select({ id: t.personalProjectImage.id }).from(t.personalProjectImage).where(eq(t.personalProjectImage.personalProjectId, projectId));
  if (count.length >= MAX_IMAGES_PER_PROJECT) throw Errors.invalid(`A project can hold up to ${MAX_IMAGES_PER_PROJECT} images.`);
  await db.transaction(async (tx) => {
    const [m] = await tx.insert(t.media).values({ userId, mimeType: mime, byteSize: file.bytes.length, data: Buffer.from(file.bytes) }).returning({ id: t.media.id });
    await tx.insert(t.personalProjectImage).values({ personalProjectId: projectId, mediaId: m!.id, caption: file.caption.slice(0, 200) });
    await tx.update(t.personalProject).set({ updatedAt: new Date() }).where(eq(t.personalProject.id, projectId));
  });
  return getPersonalProject(userId, projectId);
}

export async function removeImage(userId: string, projectId: string, imageId: string) {
  await owned(userId, projectId);
  if (!z.uuid().safeParse(imageId).success) throw Errors.notFound('Image');
  const db = getDb();
  const rows = await db.select().from(t.personalProjectImage).where(and(eq(t.personalProjectImage.id, imageId), eq(t.personalProjectImage.personalProjectId, projectId))).limit(1);
  if (!rows[0]) throw Errors.notFound('Image');
  await db.delete(t.media).where(and(eq(t.media.id, rows[0].mediaId), eq(t.media.userId, userId)));
  return getPersonalProject(userId, projectId);
}

/** Returns media bytes only to their owner. */
export async function getMedia(userId: string, mediaId: string) {
  if (!z.uuid().safeParse(mediaId).success) throw Errors.notFound('Image');
  const rows = await getDb().select().from(t.media).where(and(eq(t.media.id, mediaId), eq(t.media.userId, userId))).limit(1);
  if (!rows[0]) throw Errors.notFound('Image');
  return rows[0];
}
