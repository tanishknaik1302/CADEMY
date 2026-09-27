import { z } from 'zod';
import { route } from '@/server/api/http';
import { setLessonStatus } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

const body = z.object({ status: z.enum(['started', 'completed']) });

export const POST = route<{ slug: string }, z.infer<typeof body>>({ body }, async ({ user, params, body }) => setLessonStatus(user.id, params.slug, body.status));
