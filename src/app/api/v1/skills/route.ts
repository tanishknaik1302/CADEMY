import { route } from '@/server/api/http';
import { getSkillTree } from '@/server/services/catalog';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => getSkillTree(user.id));
