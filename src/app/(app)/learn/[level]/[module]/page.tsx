import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { DifficultyGauge, Tag } from '@/components/ui';
import { INDEPENDENCE_LABEL, TYPE_LABEL, formatMinutes } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { getContentIndex } from '@/server/services/content';
import { getCurriculumTree } from '@/server/services/catalog';
import s from '../../learn.module.css';

export async function generateMetadata({ params }: { params: Promise<{ level: string; module: string }> }): Promise<Metadata> {
  const { module } = await params;
  const mod = (await getContentIndex()).modules.find((m) => m.slug === module);
  return { title: mod ? `${mod.code} ${mod.title}` : 'Module not found' };
}

const STATUS_LABEL = { completed: 'Done', in_progress: 'In progress', not_started: '' } as const;

export default async function ModulePage({ params }: { params: Promise<{ level: string; module: string }> }) {
  const { level, module } = await params;
  const user = await requireUser(`/learn/${level}/${module}`);
  const tree = await getCurriculumTree(user.id);
  const course = tree.find((c) => c.slug === level);
  const mi = course?.modules.findIndex((m) => m.slug === module) ?? -1;
  const mod = course?.modules[mi];
  if (!course || !mod) notFound();
  // Previous/next module across level boundaries, so the path continues.
  const flat = tree.flatMap((c) => c.modules.map((m) => ({ course: c, m })));
  const fi = flat.findIndex((x) => x.m.slug === mod.slug);
  const prev = flat[fi - 1];
  const next = flat[fi + 1];
  const nextProject = mod.projects.find((p) => p.status !== 'completed');
  const done = mod.projects.filter((p) => p.status === 'completed').length;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/learn">Learn</Link>
            <span>/</span>
            <Link href={`/learn/${course.slug}`}>
              Level {course.level} {course.title}
            </Link>
            <span>/</span>
            <span>{mod.code}</span>
          </>
        }
        title={`${mod.code} ${mod.title}`}
        lede={`${mod.summary} ${done} of ${mod.projects.length} done.`}
      />
      <PageBody>
        <section className={s.section} aria-labelledby="projects-h">
          <div className={s.sectionHead}>
            <h2 id="projects-h" className="label">
              Projects
            </h2>
          </div>
          <div className={s.grid}>
            {mod.projects.map((p) => {
              const isNext = p.slug === nextProject?.slug;
              return (
                <Link key={p.slug} href={`/projects/${p.slug}`} className={`${s.card} lift ticks`} data-current={isNext} data-done={p.status === 'completed'}>
                  <div className={s.pTop}>
                    <span className={s.mark} data-status={p.status} aria-hidden="true" />
                    <span className={s.code}>{p.code}</span>
                    <span style={{ marginLeft: 'auto' }}>
                      {isNext ? (
                        <span className={s.badge} data-tone="accent">
                          {p.status === 'in_progress' ? 'Continue' : 'Next'}
                        </span>
                      ) : STATUS_LABEL[p.status] ? (
                        <span className={s.badge} data-tone={p.status === 'completed' ? 'ok' : 'accent'}>
                          {STATUS_LABEL[p.status]}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <span className={s.pTitle}>{p.title}</span>
                  {p.introduces.length ? <span className={s.intro}>New: {p.introduces.join(', ')}</span> : null}
                  <span className={s.tags}>
                    <Tag tone={p.independence === 'capstone' || p.independence === 'challenge' ? 'amber' : undefined}>{INDEPENDENCE_LABEL[p.independence]}</Tag>
                    {p.type !== 'part' ? <Tag>{TYPE_LABEL[p.type]}</Tag> : null}
                  </span>
                  <span className={s.meta}>
                    <DifficultyGauge value={p.difficulty} />
                    <span style={{ marginLeft: 'auto' }}>{formatMinutes(p.minutes)}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {mod.lessons.length ? (
          <section className={s.section} aria-labelledby="lessons-h">
            <div className={s.sectionHead}>
              <h2 id="lessons-h" className="label">
                Lessons for this module
              </h2>
              <span className="faint" style={{ fontSize: 13 }}>
                5-minute reads with a mini exercise
              </span>
            </div>
            <div className={s.lessons}>
              {mod.lessons.map((l) => (
                <Link key={l.slug} href={`/lessons/${l.slug}`} className={s.lesson} data-done={l.completed}>
                  {l.title}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <nav className={s.pager} aria-label="Other modules">
          {prev ? (
            <Link href={`/learn/${prev.course.slug}/${prev.m.slug}`} className={`${s.pagerLink} lift ticks`}>
              <span className="label">Previous module</span>
              <span>
                ← {prev.m.code} {prev.m.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/learn/${next.course.slug}/${next.m.slug}`} className={`${s.pagerLink} ${s.pagerNext} lift ticks`}>
              <span className="label">Next module</span>
              <span>
                {next.m.code} {next.m.title} →
              </span>
            </Link>
          ) : null}
        </nav>
      </PageBody>
    </>
  );
}
