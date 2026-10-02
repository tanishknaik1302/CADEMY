import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ButtonLink } from '@/components/ui';
import { requireUser } from '@/server/auth/session';
import { getCurriculumTree } from '@/server/services/catalog';
import s from './learn.module.css';

export const metadata: Metadata = { title: 'Learn' };

export default async function LearnPage() {
  const user = await requireUser('/learn');
  const tree = await getCurriculumTree(user.id);
  const levels = tree.map((c) => {
    const projects = c.modules.flatMap((m) => m.projects);
    const done = projects.filter((p) => p.status === 'completed').length;
    const next = projects.find((p) => p.status !== 'completed');
    return { c, total: projects.length, done, next };
  });
  const current = levels.find((l) => l.done < l.total)?.c.level ?? 1;
  const allDone = levels.reduce((a, l) => a + l.done, 0);
  const all = levels.reduce((a, l) => a + l.total, 0);

  return (
    <>
      <PageHeader
        eyebrow={<span>Learn</span>}
        title="Choose a level"
        lede={`Five levels, from your first sketch to engineering capstones. ${allDone} of ${all} projects done. Open a level to see its modules.`}
        actions={<ButtonLink href="/search">Find a project</ButtonLink>}
      />
      <PageBody>
        <div className={s.grid}>
          {levels.map(({ c, total, done, next }) => {
            const isCurrent = c.level === current;
            const complete = total > 0 && done === total;
            return (
              <Link key={c.slug} href={`/learn/${c.slug}`} className={`${s.card} lift ticks`} data-current={isCurrent} data-done={complete}>
                <div className={s.cardTop}>
                  <span className={s.levelNo}>{c.level}</span>
                  <span className={s.badge} data-tone={complete ? 'ok' : isCurrent ? 'accent' : undefined}>
                    {complete ? 'Complete' : isCurrent ? 'You are here' : done ? 'Started' : `${c.modules.length} modules`}
                  </span>
                </div>
                <span className={s.title}>{c.title}</span>
                <span className={s.sub}>{c.subtitle}</span>
                {isCurrent && next ? (
                  <span className={s.next}>
                    Next: <strong>{next.code}</strong> {next.title}
                  </span>
                ) : null}
                <span className={s.meta}>
                  <span className={s.bar} aria-hidden="true">
                    <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                  </span>
                  {done}/{total}
                </span>
              </Link>
            );
          })}
        </div>
      </PageBody>
    </>
  );
}
