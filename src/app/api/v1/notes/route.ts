import { z } from 'zod';
import { route } from '@/server/api/http';
import { getNote, listNotes, noteSchema, saveNote, targetTypes } from '@/server/services/notes';

export const dynamic = 'force-dynamic';

const query = z.object({ targetType: z.enum(targetTypes).optional(), targetSlug: z.string().min(1).max(120).optional() });

export const GET = route<Record<string, string>, undefined, z.infer<typeof query>>({ query }, async ({ user, query }) => {
  if (query.targetType && query.targetSlug) return getNote(user.id, query.targetType, query.targetSlug);
  return listNotes(user.id);
});

export const PUT = route<Record<string, string>, typeof noteSchema._output>({ body: noteSchema, limit: { name: 'notes', max: 600, windowSeconds: 3600 } }, async ({ user, body }) => saveNote(user.id, body));
