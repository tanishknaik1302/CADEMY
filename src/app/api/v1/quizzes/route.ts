import { route } from '@/server/api/http';
import { listQuizzes } from '@/server/services/assessments';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => listQuizzes(user.id));
