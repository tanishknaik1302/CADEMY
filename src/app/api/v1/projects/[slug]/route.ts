import { Errors, route } from '@/server/api/http';
import { isBookmarked } from '@/server/services/bookmarks';
import { getProjectDetail } from '@/server/services/content';
import { getNote } from '@/server/services/notes';
import { getProjectProgress } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }>({}, async ({ user, params }) => {
  const detail = await getProjectDetail(params.slug);
  if (!detail) throw Errors.notFound('Project');
  const [progress, note, bookmarked] = await Promise.all([getProjectProgress(user.id, params.slug), getNote(user.id, 'project', params.slug), isBookmarked(user.id, 'project', params.slug)]);
  return { ...detail, progress, note: note?.body ?? '', bookmarked };
});
