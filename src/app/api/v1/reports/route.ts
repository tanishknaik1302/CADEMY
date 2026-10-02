import { route } from '@/server/api/http';
import { createReport, listMyReports, reportSchema } from '@/server/services/reports';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => listMyReports(user.id));

export const POST = route<Record<string, string>, typeof reportSchema._output>(
  { body: reportSchema, limit: { name: 'reports', max: 20, windowSeconds: 3600 } },
  async ({ user, body }) => createReport(user.id, body),
);
