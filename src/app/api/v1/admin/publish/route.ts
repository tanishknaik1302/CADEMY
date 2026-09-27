import { z } from 'zod';
import { route } from '@/server/api/http';
import { setPublished } from '@/server/services/admin';

export const dynamic = 'force-dynamic';

const body = z.object({ kind: z.enum(['project', 'lesson', 'skill', 'quiz']), slug: z.string().min(1).max(120), published: z.boolean() });

export const POST = route<Record<string, string>, z.infer<typeof body>, undefined, 'admin'>({ auth: 'admin', body }, async ({ body }) => setPublished(body.kind, body.slug, body.published));
