import { route } from '@/server/api/http';
import { getQuiz } from '@/server/services/assessments';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }>({}, async ({ params }) => getQuiz(params.slug));
