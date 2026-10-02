import { z } from 'zod';
import { LEGAL_VERSION } from '@/lib/legal';
import { route } from '@/server/api/http';
import { logActivity } from '@/server/services/activity';

export const dynamic = 'force-dynamic';

const body = z.object({ version: z.literal(LEGAL_VERSION) });

/** Records that the signed-in user accepted the current terms and privacy policy (sent right after sign-up). */
export const POST = route<Record<string, string>, z.infer<typeof body>>({ body }, async ({ user, body }) => {
  await logActivity(user.id, 'terms_accepted', undefined, { version: body.version });
  return { recorded: true, version: body.version };
});
