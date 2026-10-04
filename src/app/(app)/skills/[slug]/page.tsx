import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IconCheck, IconLesson } from '@/components/icons';
import { BookmarkButton } from '@/components/learning/BookmarkButton';
import { NotesBox } from '@/components/learning/NotesBox';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ButtonLink, DifficultyGauge, KeyValues, Panel, STATE_LABEL, StateBadge, Tag } from '@/components/ui';
import { INDEPENDENCE_LABEL, formatDate } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { nextSkillState } from '@/server/engine/mastery';
import { isBookmarked } from '@/server/services/bookmarks';
import { getSkillDetail } from '@/server/services/catalog';
import { getContentIndex } from '@/server/services/content';
import { statsFromRow } from '@/server/services/learner';
import { getNote } from '@/server/services/notes';
import { getLessonStatus } from '@/server/services/progress';
import d from './skill.module.css';
import { PointList } from '@/components/PointList';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const skill = (await getContentIndex()).skills.get(slug);
  return skill ? { title: skill.name, description: skill.summary } : { title: 'Skill not found' };
}

const ROLE_TITLE: Record<string, string> = { introduces: 'Introduced in', practices: 'Practised in', applies: 'Applied in' };

export default async function SkillPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/skills/${slug}`);
  const detail = await getSkillDetail(user.id, slug);
  if (!detail) notFound();
  const [lessonStatus, note, bookmarked] = await Promise.all([getLessonStatus(user.id, slug), getNote(user.id, 'skill', slug), isBookmarked(user.id, 'skill', slug)]);
  const { skill, view, projects } = detail;
  const next = nextSkillState(
    { ...statsFromRow(undefined), evidence: view.evidence, independentCount: view.independentCount, bestDifficulty: view.bestDifficulty, struggle: view.struggle, practiceCount: view.practiceCount },
    view.state,
  );
  const byRole = (['introduces', 'practices', 'applies'] as const).map((role) => ({ role, items: projects.filter((p) => p.role === role) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/skills">Skills</Link>
            <span>/</span>
            <span>{skill.category}</span>
          </>
        }
        title={skill.name}
        lede={skill.summary}
        actions={
          <>
            <BookmarkButton targetType="skill" targetSlug={slug} initial={bookmarked} />
            <ButtonLink href={`/lessons/${slug}`} variant="primary">
              <IconLesson size={16} /> {lessonStatus === 'completed' ? 'Review the lesson' : 'Open the lesson'}
            </ButtonLink>
          </>
        }
      >
        <div className="row" style={{ gap: 12 }}>
          <StateBadge state={view.state} available={view.available} />
          <span className="num faint" style={{ fontSize: 12 }}>
            Tier {skill.tier} of 5
          </span>
          {view.weak ? <Tag tone="bad">needs work</Tag> : null}
          {view.due ? <Tag tone="amber">review due</Tag> : null}
        </div>
      </PageHeader>
      <PageBody>
        <div className={d.layout}>
          <div className="stack" style={{ gap: 16 }}>
            {byRole.length ? (
              byRole.map((g) => (
                <Panel key={g.role} title={ROLE_TITLE[g.role]} meta={`${g.items.filter((p) => p.completed).length}/${g.items.length} done`} flush>
                  <ul className={d.projects}>
                    {g.items.map((p) => (
                      <li key={p.slug}>
                        <span className={d.check}>{p.completed ? <IconCheck size={14} /> : null}</span>
                        <Link href={`/projects/${p.slug}`}>
                          <span className="num faint">{p.code}</span> {p.title}
                        </Link>
                        <span className="faint" style={{ fontSize: 13 }}>
                          {INDEPENDENCE_LABEL[p.independence]}
                        </span>
                        <DifficultyGauge value={p.difficulty} />
                      </li>
                    ))}
                  </ul>
                </Panel>
              ))
            ) : (
              <Panel title="Projects">
                <p className="faint">No published project uses this skill yet.</p>
              </Panel>
            )}
          </div>

          <aside className="stack" style={{ gap: 16 }}>
            <Panel title="Your record">
              <KeyValues
                items={[
                  ['Evidence', view.evidence.toFixed(1)],
                  ['Completions using it', view.practiceCount],
                  ['Independent completions', view.independentCount],
                  ['Hardest independent (difficulty)', view.bestDifficulty || '–'],
                  ['Last practised', view.lastPracticedAt ? formatDate(view.lastPracticedAt) : '–'],
                  ['Next review', view.nextReviewAt ? formatDate(view.nextReviewAt) : '–'],
                ]}
              />
            </Panel>
            {next ? (
              <Panel title={`To reach ${STATE_LABEL[next.state]}`}>
                <ul className={d.reqs}>
                  {next.requirements.map((r) => (
                    <li key={r.label} data-met={r.met}>
                      <span>{r.label}</span>
                      <span className="num">
                        {r.current} / {r.target}
                      </span>
                    </li>
                  ))}
                </ul>
                <PointList
                  className="faint"
                  style={{ fontSize: 13, marginTop: 10 }}
                  text="Evidence grows with each completion: more for harder projects, for projects that apply the skill rather than introduce it, and for work done without the solution. Repeating the same project counts for less each time."
                />
              </Panel>
            ) : (
              <Panel title="Mastered">
                <PointList className="muted" text="This skill is at the top state. Keep it there by passing its reviews." />
              </Panel>
            )}
            <Panel title="Notes">
              <NotesBox targetType="skill" targetSlug={slug} initial={note?.body ?? ''} rows={5} />
            </Panel>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
