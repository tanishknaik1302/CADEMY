import { route } from '@/server/api/http';
import { deletePersonalProject, getPersonalProject, personalProjectPatchSchema, updatePersonalProject } from '@/server/services/portfolio';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>({}, async ({ user, params }) => getPersonalProject(user.id, params.id));

export const PATCH = route<{ id: string }, typeof personalProjectPatchSchema._output>({ body: personalProjectPatchSchema }, async ({ user, params, body }) =>
  updatePersonalProject(user.id, params.id, body),
);

export const DELETE = route<{ id: string }>({}, async ({ user, params }) => deletePersonalProject(user.id, params.id));
