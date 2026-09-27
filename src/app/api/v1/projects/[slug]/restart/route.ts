import { route } from '@/server/api/http';
import { restartProject } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

export const POST = route<{ slug: string }>({}, async ({ user, params }) => restartProject(user.id, params.slug));
