import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { requireUser } from '@/server/auth/session';
import { getContentIndex } from '@/server/services/content';
import { getCurriculumTree } from '@/server/services/catalog';
import s from '../learn.module.css';

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }): Promise<Metadata> {
  const { level } = await params;
  const course = (await getContentIndex()).courses.find((c) => c.slug === level);
  return { title: course ? `Level ${course.level}: ${course.title}` : 'Level not found' };
}

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const { level } = await params;
  const user = await requireUser(`/learn/${level}`);
  const tree = await getCurriculumTree(user.id);
  const index = tree.findIndex((c) => c.slug === level);
  const course = tree[index];
  if (!course) notFound();
  const prev = tree[index - 1];
  const next = tree[index + 1];
  const modules = course.modules.map((m) => {
    const done = m.projects.filter((p) => p.status === 'completed').length;
    return { m, done, total: m.projects.length, nextProject: m.projects.find((p) => p.status !== 'completed') };
  });
  const current = modules.find((x) => x.done < x.total)?.m.slug;
  const done = modules.reduce((a, x) => a + x.done, 0);
  const total = modules.reduce((a, x) => a + x.total, 0);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/learn">Learn</Link>
            <span>/</span>
            <span>Level {course.level}</span>
          </>
        }
        title={`Level ${course.level}: ${course.title}`}
        lede={`${course.description} ${done} of ${total} projects done.`}
      />
      <PageBody>
        <div className={s.gridWide}>
          {modules.map(({ m, done: md, total: mt, nextProject }) => {
            const isCurrent = m.slug === current;
            const complete = mt > 0 && md === mt;
            return (
              <Link key={m.slug} href={`/learn/${course.slug}/${m.slug}`} className={`${s.card} lift ticks`} data-current={isCurrent} data-done={complete}>
                <div className={s.cardTop}>
                  <span className={s.code}>Module {m.code}</span>
                  <span className={s.badge} data-tone={complete ? 'ok' : isCurrent ? 'accent' : undefined}>
                    {complete ? 'Complete' : isCurrent ? 'Continue here' : `${mt} projects`}
                  </span>
                </div>
                <span className={s.title}>{m.title}</span>
                <span className={s.sub}>{m.summary}</span>
                {isCurrent && nextProject ? (
                  <span className={s.next}>
                    Next: <strong>{nextProject.code}</strong> {nextProject.title}
                  </span>
                ) : null}
                <span className={s.meta}>
                  <span className={s.bar} aria-hidden="true">
                    <span style={{ width: `${mt ? (md / mt) * 100 : 0}%` }} />
                  </span>
                  {md}/{mt}
                </span>
              </Link>
            );
          })}
        </div>

        <nav className={s.pager} aria-label="Other levels">
          {prev ? (
            <Link href={`/learn/${prev.slug}`} className={`${s.pagerLink} lift ticks`}>
              <span className="label">Previous level</span>
              <span>
                ← Level {prev.level}: {prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/learn/${next.slug}`} className={`${s.pagerLink} ${s.pagerNext} lift ticks`}>
              <span className="label">Next level</span>
              <span>
                Level {next.level}: {next.title} →
              </span>
            </Link>
          ) : null}
        </nav>
      </PageBody>
    </>
  );
}
