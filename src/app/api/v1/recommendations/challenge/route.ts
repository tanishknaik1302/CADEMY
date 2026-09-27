import { z } from 'zod';
import { Errors, route } from '@/server/api/http';
import { CHALLENGE_TIERS } from '@/server/engine/recommend';
import { challenge } from '@/server/services/recommendations';

export const dynamic = 'force-dynamic';

const body = z.object({ tier: z.enum(CHALLENGE_TIERS) });

export const POST = route<Record<string, string>, z.infer<typeof body>>({ body }, async ({ user, body }) => {
  const result = await challenge(user.id, body.tier);
  if (!result) throw Errors.notFound('Matching project');
  return result;
});
