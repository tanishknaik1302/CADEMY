import { Errors, route } from '@/server/api/http';
import { isBookmarked } from '@/server/services/bookmarks';
import { getLesson, projectsForSkill } from '@/server/services/content';
import { getNote } from '@/server/services/notes';
import { getLessonStatus } from '@/server/services/progress';

export const dynamic = 'force-dynamic';

export const GET = route<{ slug: string }>({}, async ({ user, params }) => {
  const lesson = await getLesson(params.slug);
  if (!lesson) throw Errors.notFound('Lesson');
  const [status, note, bookmarked, projects] = await Promise.all([
    getLessonStatus(user.id, params.slug),
    getNote(user.id, 'lesson', params.slug),
    isBookmarked(user.id, 'lesson', params.slug),
    projectsForSkill(lesson.lesson.skillSlug),
  ]);
  return { ...lesson, status, note: note?.body ?? '', bookmarked, projects };
});
