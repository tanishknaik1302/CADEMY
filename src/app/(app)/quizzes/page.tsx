import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Tag } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { listQuizzes } from '@/server/services/assessments';
import s from './quizzes.module.css';

export const metadata: Metadata = { title: 'Quizzes' };

export default async function QuizzesPage() {
  const user = await requireUser('/quizzes');
  const quizzes = await listQuizzes(user.id);
  const levels = [...new Set(quizzes.map((q) => q.level))].sort((a, b) => a - b);

  return (
    <>
      <PageHeader
        title="Quizzes"
        lede="Short multiple-choice checks on the thinking behind the tools. Every answer is explained, and your best score is kept."
      />
      <PageBody>
        {quizzes.length === 0 ? (
          <EmptyState title="No quizzes published">Quizzes appear here once the curriculum has been seeded.</EmptyState>
        ) : (
          levels.map((level) => (
            <section key={level} className="stack" style={{ gap: 10 }} aria-labelledby={`ql-${level}`}>
              <h2 id={`ql-${level}`} className="label">
                Level {level}
              </h2>
              <ul className={s.grid}>
                {quizzes
                  .filter((q) => q.level === level)
                  .map((q) => (
                    <li key={q.slug} className={s.card}>
                      <Link href={`/quizzes/${q.slug}`} className={s.title}>
                        {q.title}
                      </Link>
                      <p className="muted" style={{ fontSize: 14 }}>
                        {q.description}
                      </p>
                      <div className={s.meta}>
                        <span>{q.questions} questions</span>
                        {q.best !== null ? (
                          <Tag tone={q.best === q.questions ? 'ok' : undefined}>
                            best {q.best}/{q.questions}
                          </Tag>
                        ) : (
                          null
                        )}
                        {q.lastAttemptAt ? <span>{timeAgo(q.lastAttemptAt)}</span> : null}
                      </div>
                    </li>
                  ))}
              </ul>
            </section>
          ))
        )}
      </PageBody>
    </>
  );
}
