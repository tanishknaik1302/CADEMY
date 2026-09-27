import { route } from '@/server/api/http';
import { createPersonalProject, listPersonalProjects, personalProjectSchema } from '@/server/services/portfolio';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => listPersonalProjects(user.id));

export const POST = route<Record<string, string>, typeof personalProjectSchema._output>(
  { body: personalProjectSchema, limit: { name: 'personal-create', max: 60, windowSeconds: 3600 } },
  async ({ user, body }) => createPersonalProject(user.id, body),
);
