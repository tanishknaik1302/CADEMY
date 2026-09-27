import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ApiError } from '@/server/api/http';
import { requireUser } from '@/server/auth/session';
import { getQuiz } from '@/server/services/assessments';
import { QuizRunner } from './QuizRunner';

async function load(slug: string) {
  try {
    return await getQuiz(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const quiz = await load((await params).slug);
  return { title: quiz ? quiz.title : 'Quiz not found' };
}

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireUser(`/quizzes/${slug}`);
  const quiz = await load(slug);
  if (!quiz) notFound();

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/quizzes">Quizzes</Link>
            <span>/</span>
            <span>Level {quiz.level}</span>
          </>
        }
        title={quiz.title}
        lede={quiz.description}
      />
      <PageBody narrow>
        <QuizRunner slug={quiz.slug} questions={quiz.questions.map((q) => ({ id: q.id, prompt: q.prompt, choices: q.choices }))} />
      </PageBody>
    </>
  );
}
