import { route } from '@/server/api/http';
import { getCurriculumTree } from '@/server/services/catalog';

export const dynamic = 'force-dynamic';

export const GET = route({ auth: 'optional' }, async ({ user }) => getCurriculumTree(user?.id ?? null));
