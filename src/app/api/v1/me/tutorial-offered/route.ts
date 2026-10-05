import { route } from '@/server/api/http';
import { markTutorialOffered } from '@/server/services/profile';

export const dynamic = 'force-dynamic';

/** Home calls this when it shows the tutorial offer, so the offer never appears again for this account. */
export const POST = route({}, async ({ user }) => ({ first: await markTutorialOffered(user.id) }));
