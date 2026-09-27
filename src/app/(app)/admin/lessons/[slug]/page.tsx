import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ApiError } from '@/server/api/http';
import { getLessonAdmin } from '@/server/services/admin';
import { LessonEditor } from './LessonEditor';

export const metadata: Metadata = { title: 'Admin: edit lesson' };
export const dynamic = 'force-dynamic';

export default async function AdminLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let lesson: Awaited<ReturnType<typeof getLessonAdmin>>;
  try {
    lesson = await getLessonAdmin(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/admin/lessons">Lessons</Link>
            <span>/</span>
            <span>{slug}</span>
          </>
        }
        title={lesson.title}
        actions={<Link href={`/lessons/${slug}`}>View as learner</Link>}
      />
      <PageBody narrow>
        <LessonEditor slug={slug} initial={{ title: lesson.title, summary: lesson.summary, estimatedMinutes: lesson.estimatedMinutes, content: lesson.content }} />
      </PageBody>
    </>
  );
}
