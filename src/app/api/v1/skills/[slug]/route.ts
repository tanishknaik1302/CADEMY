import { Errors, route } from '@/server/api/http';
import { isBookmarked } from '@/server/services/bookmarks';
import { getSkillDetail } from '@/server/services/catalog';
import { getNote } from '@/server/services/notes';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }>({}, async ({ user, params }) => {
  const detail = await getSkillDetail(user.id, params.slug);
  if (!detail) throw Errors.notFound('Skill');
  const [note, bookmarked] = await Promise.all([getNote(user.id, 'skill', params.slug), isBookmarked(user.id, 'skill', params.slug)]);
  return { ...detail, note: note?.body ?? '', bookmarked };
});
