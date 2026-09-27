import { route } from '@/server/api/http';
import { startProject } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

export const POST = route<{ slug: string }>({}, async ({ user, params }) => startProject(user.id, params.slug));
