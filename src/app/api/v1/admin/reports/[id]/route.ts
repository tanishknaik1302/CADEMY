import { route } from '@/server/api/http';
import { reportStatusSchema, setReportStatus } from '@/server/services/reports';

export const dynamic = 'force-dynamic';

export const PATCH = route<{ id: string }, typeof reportStatusSchema._output, undefined, 'admin'>({ auth: 'admin', body: reportStatusSchema }, async ({ params, body }) =>
  setReportStatus(params.id, body.status),
);
