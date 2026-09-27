import { z } from 'zod';
import { route } from '@/server/api/http';
import { revealHint } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

const body = z.object({ level: z.number().int().min(1).max(5) });

/** Reveals the next hint (1–4) or the full solution (5). Hints are never sent before they are revealed. */
export const POST = route<{ slug: string }, z.infer<typeof body>>({ body }, async ({ user, params, body }) => revealHint(user.id, params.slug, body.level));
