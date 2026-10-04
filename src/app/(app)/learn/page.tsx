import type { Metadata } from 'next';
import Link from 'next/link';
import { Stage, type StageItem } from '@/components/model3d/Stage';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ButtonLink } from '@/components/ui';
import { pickShowcase } from '@/curriculum/models';
import { requireUser } from '@/server/auth/session';
import { getCurriculumTree } from '@/server/services/catalog';
import { getPartModels } from '@/server/services/models';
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

  // each level floats as a platform carrying three of its parts
  const picks = levels.map(({ c }) => pickShowcase(c.modules.flatMap((m) => m.projects.map((p) => p.slug))));
  const models = await getPartModels(picks.flat());
  const stage: StageItem[] = levels.map(({ c, total, done, next }, i) => ({
    id: c.slug,
    title: `Level ${c.level}`,
    sub: `${c.title} · ${done} of ${total}`,
    note: c.level === current && next ? `Next: ${next.code} ${next.title}` : undefined,
    badge: total > 0 && done === total ? 'Complete' : undefined,
    href: `/learn/${c.slug}`,
    current: c.level === current && done < total,
    specs: picks[i]!.map((slug) => models[slug]).filter((m) => m !== undefined),
  }));

  return (
    <>
      <PageHeader
        title="Choose a level"
        lede={`From your first sketch to engineering capstones. ${allDone} of ${all} projects done.`}
        actions={<ButtonLink href="/search">Find a project</ButtonLink>}
      />
      <PageBody>
        {/* the floating levels are the menu; the cards stand in where 3D is unavailable */}
        <Stage
          tall
          items={stage}
          fallback={
            <div className={s.grid}>
              {levels.map(({ c, total, done, next }) => {
                const isCurrent = c.level === current;
                const complete = total > 0 && done === total;
                return (
                  <Link key={c.slug} href={`/learn/${c.slug}`} className={`${s.card} lift`} data-current={isCurrent} data-done={complete}>
                    <div className={s.cardTop}>
                      <span className={s.levelNo}>{c.level}</span>
                      {complete || isCurrent ? (
                        <span className={s.badge} data-tone={complete ? 'ok' : 'accent'}>
                          {complete ? 'Complete' : 'You are here'}
                        </span>
                      ) : null}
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
                        <span
                          style={{
                            width: `${total ? (done / total) * 100 : 0}%`,
                          }}
                        />
                      </span>
                      {c.modules.length} modules · {done} of {total}
                    </span>
                  </Link>
                );
              })}
            </div>
          }
        />
      </PageBody>
    </>
  );
}
