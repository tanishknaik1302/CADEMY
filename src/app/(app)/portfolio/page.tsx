import type { Metadata } from 'next';
import Link from 'next/link';
import { IconPlus, IconPortfolio } from '@/components/icons';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ButtonLink, EmptyState, Tag } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { getContentIndex } from '@/server/services/content';
import { loadLearner } from '@/server/services/learner';
import { listPersonalProjects } from '@/server/services/portfolio';
import { SECTION_LABEL, STATUS_LABEL } from './labels';
import s from './portfolio.module.css';

export const metadata: Metadata = { title: 'Portfolio' };

export default async function PortfolioPage() {
  const user = await requireUser('/portfolio');
  const [projects, index, learner] = await Promise.all([listPersonalProjects(user.id), getContentIndex(), loadLearner(user.id)]);
  const skillName = (slug: string) => index.skills.get(slug)?.name ?? slug;
  const capstones = learner.completions
    .map((c) => ({ c, p: index.projectsBySlug.get(c.projectSlug) }))
    .filter((x) => x.p && ['challenge', 'capstone'].includes(x.p.independence))
    .filter((x, i, arr) => arr.findIndex((y) => y.p!.slug === x.p!.slug) === i);

  return (
    <>
      <PageHeader
        eyebrow={<span>Workshop</span>}
        title="Portfolio"
        lede="Your own CAD work alongside the curriculum: log personal projects with a link to the Onshape document, screenshots, the skills involved and notes. Everything here is private to your account."
        actions={
          <ButtonLink href="/portfolio/new" variant="primary">
            <IconPlus size={16} /> New entry
          </ButtonLink>
        }
      />
      <PageBody>
        {projects.length === 0 ? (
          <EmptyState icon={<IconPortfolio />} title="No entries yet" action={<ButtonLink href="/portfolio/new">Log your first project</ButtonLink>}>
            A good first entry: something you modelled for yourself after finishing Level 1, with a screenshot and a note on what you would change.
          </EmptyState>
        ) : (
          <ul className={s.grid}>
            {projects.map((p) => (
              <li key={p.id} className={s.card}>
                <Link href={`/portfolio/${p.id}`} className={s.thumb} aria-label={p.name}>
                  {p.images[0] ? (
                    // Owner-only media served by /api/v1/media; next/image would need a loader for authenticated URLs.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/v1/media/${p.images[0].mediaId}`} alt={p.images[0].caption || p.name} loading="lazy" />
                  ) : (
                    <span className={s.noImage}>no image</span>
                  )}
                </Link>
                <div className={s.cardBody}>
                  <Link href={`/portfolio/${p.id}`} className={s.cardTitle}>
                    {p.name}
                  </Link>
                  <div className="row" style={{ gap: 6 }}>
                    <Tag tone={p.status === 'done' ? 'ok' : p.status === 'active' ? 'accent' : undefined}>{STATUS_LABEL[p.status]}</Tag>
                    <Tag>{SECTION_LABEL[p.section]}</Tag>
                  </div>
                  {p.skills.length ? <p className={s.skills}>{p.skills.map(skillName).join(' · ')}</p> : null}
                  <span className="mono faint" style={{ fontSize: 12 }}>
                    updated {formatDate(p.updatedAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {capstones.length ? (
          <section className="stack" style={{ gap: 10 }} aria-labelledby="cap-h">
            <h2 id="cap-h" className="label">
              Curriculum capstones and challenges you completed
            </h2>
            <ul className={s.capstones}>
              {capstones.map(({ c, p }) => (
                <li key={p!.slug}>
                  <Link href={`/projects/${p!.slug}`}>
                    {p!.code} {p!.title}
                  </Link>
                  <span className="mono faint" style={{ fontSize: 12 }}>
                    {formatDate(c.completedAt)}
                  </span>
                  {c.onshapeUrl ? (
                    <a href={c.onshapeUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13 }}>
                      Onshape document
                    </a>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </PageBody>
    </>
  );
}
