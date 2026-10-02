/** Problem reports: learners describe something wrong; administrators read and resolve them. */
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { Errors } from '../api/http';
import { getDb } from '../db/client';
import * as t from '../db/schema';

export const reportSchema = z.object({
  page: z.string().trim().max(300).optional(),
  message: z.string().trim().min(10, 'Describe the problem in a sentence or two.').max(4000),
});

export const reportStatusSchema = z.object({ status: z.enum(['open', 'resolved']) });

export async function createReport(userId: string, input: z.infer<typeof reportSchema>) {
  const [row] = await getDb()
    .insert(t.problemReport)
    .values({ userId, page: input.page || null, message: input.message })
    .returning();
  return row!;
}

export async function listMyReports(userId: string) {
  return getDb().select().from(t.problemReport).where(eq(t.problemReport.userId, userId)).orderBy(desc(t.problemReport.createdAt));
}

/** All reports with the reporter's email, open ones first. Admin only. */
export async function listReports() {
  const rows = await getDb()
    .select({ id: t.problemReport.id, page: t.problemReport.page, message: t.problemReport.message, status: t.problemReport.status, createdAt: t.problemReport.createdAt, resolvedAt: t.problemReport.resolvedAt, email: t.user.email, name: t.user.name })
    .from(t.problemReport)
    .innerJoin(t.user, eq(t.user.id, t.problemReport.userId))
    .orderBy(desc(t.problemReport.createdAt));
  return rows.sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1));
}

export async function setReportStatus(id: string, status: 'open' | 'resolved') {
  if (!z.uuid().safeParse(id).success) throw Errors.notFound('Report');
  const [row] = await getDb()
    .update(t.problemReport)
    .set({ status, resolvedAt: status === 'resolved' ? new Date() : null })
    .where(eq(t.problemReport.id, id))
    .returning();
  if (!row) throw Errors.notFound('Report');
  return row;
}
