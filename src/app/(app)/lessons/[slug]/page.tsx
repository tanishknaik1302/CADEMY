import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { BookmarkButton } from '@/components/learning/BookmarkButton';
import { NotesBox } from '@/components/learning/NotesBox';
import { Points, renderProse } from '@/components/Prose';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { DifficultyGauge, Panel, StateBadge, Tag } from '@/components/ui';
import { INDEPENDENCE_LABEL, formatMinutes } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { isBookmarked } from '@/server/services/bookmarks';
import { getContentIndex, getLesson, projectsForSkill } from '@/server/services/content';
import { loadLearner } from '@/server/services/learner';
import { getNote } from '@/server/services/notes';
import { getLessonStatus } from '@/server/services/progress';
import { LessonActions } from './LessonActions';
import s from './lesson.module.css';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await getLesson(slug);
  return lesson ? { title: lesson.lesson.title, description: lesson.lesson.summary } : { title: 'Lesson not found' };
}

const ROLE_LABEL: Record<string, string> = { introduces: 'Introduces it', practices: 'Practises it', applies: 'Applies it' };

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/lessons/${slug}`);
  const found = await getLesson(slug);
  if (!found) notFound();
  const { lesson, moduleCode, moduleTitle, skillName } = found;
  const [status, note, bookmarked, projects, learner, index] = await Promise.all([
    getLessonStatus(user.id, slug),
    getNote(user.id, 'lesson', slug),
    isBookmarked(user.id, 'lesson', slug),
    projectsForSkill(lesson.skillSlug),
    loadLearner(user.id),
    getContentIndex(),
  ]);
  const view = learner.skills.find((x) => x.slug === lesson.skillSlug);
  const skillNames = Object.fromEntries([...index.skills.values()].map((sk) => [sk.slug, sk.name]));
  const P = (text: string, key: string) => renderProse(text, { skillNames }, key);
  /** Explanations in point form, one sentence per bullet. */
  const Pts = (text: string) => <Points text={text} skillNames={skillNames} />;
  const c = lesson.content;
  const done = (slugX: string) => learner.state.completed.has(slugX);
  const courseSlug = index.modules.find((m) => m.slug === lesson.moduleSlug)?.courseSlug;
  const moduleHref = courseSlug ? `/learn/${courseSlug}/${lesson.moduleSlug}` : '/learn';

  const sections: { id: string; title: string; body: ReactNode }[] = [
    { id: 'what', title: 'What it is', body: Pts(c.explanation) },
    { id: 'why', title: 'Why it matters', body: Pts(c.why) },
    {
      id: 'when',
      title: 'When to use it, and when not to',
      body: (
        <div className={s.whenGrid}>
          <div>
            <span className="label">Use it</span>
            {Pts(c.whenToUse)}
          </div>
          <div>
            <span className="label">Avoid it</span>
            {Pts(c.whenNotToUse)}
          </div>
        </div>
      ),
    },
    {
      id: 'example',
      title: 'Guided example',
      body: (
        <ol className={s.example}>
          {c.guidedExample.map((step, i) => (
            <li key={i}>{P(step, `ge${i}`)}</li>
          ))}
        </ol>
      ),
    },
    {
      id: 'mistakes',
      title: 'Common mistakes',
      body: (
        <ul className={s.mistakes}>
          {c.commonMistakes.map((m, i) => (
            <li key={i}>{P(m, `cm${i}`)}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'exercise',
      title: 'Mini exercise',
      body: (
        <div className={s.exercise}>
          {Pts(c.miniExercise)}
          <ul className="points faint" style={{ fontSize: 13 }}>
            <li>About two minutes, in a scratch Part Studio.</li>
            <li>Nothing to submit: the aim is to feel the tool before you use it in a project.</li>
          </ul>
        </div>
      ),
    },
    { id: 'advanced', title: 'Advanced application', body: Pts(c.advancedApplication) },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/learn">Learn</Link>
            <span>/</span>
            <Link href={moduleHref}>
              {moduleCode} {moduleTitle}
            </Link>
            <span>/</span>
            <Link href={`/skills/${lesson.skillSlug}`}>{skillName}</Link>
          </>
        }
        title={lesson.title}
        lede={lesson.summary}
        actions={<BookmarkButton targetType="lesson" targetSlug={slug} initial={bookmarked} />}
      >
        <div className="row" style={{ gap: 12 }}>
          <span className="num faint" style={{ fontSize: 13 }}>
            {formatMinutes(lesson.estimatedMinutes)}
          </span>
          {view ? <StateBadge state={view.state} available={view.available} /> : null}
        </div>
      </PageHeader>
      <PageBody>
        <div className={s.layout}>
          <article className={s.article}>
            <div className={s.location}>
              <span className="label">Where in Onshape</span>
              <p>{P(c.onshapeLocation, 'loc')}</p>
            </div>
            {sections.map((sec, i) => (
              <section key={sec.id} id={sec.id} className={s.section} aria-labelledby={`${sec.id}-h`}>
                <h2 id={`${sec.id}-h`}>
                  <span className={s.secNo}>{String(i + 1).padStart(2, '0')}</span> {sec.title}
                </h2>
                <div className={s.secBody}>{sec.body}</div>
              </section>
            ))}
            <LessonActions slug={slug} initialStatus={status} nextProject={projects.find((p) => !done(p.slug)) ?? null} />
          </article>

          <aside className={s.aside}>
            <Panel title="Practise it in" meta={`${projects.length} project${projects.length === 1 ? '' : 's'}`}>
              {projects.length ? (
                <ul className={s.projects}>
                  {projects.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/projects/${p.slug}`}>
                        <span className="num faint">{p.code}</span> {p.title}
                      </Link>
                      <span className={s.projMeta}>
                        <span>{ROLE_LABEL[p.role]}</span>
                        <span>·</span>
                        <span>{INDEPENDENCE_LABEL[p.independence]}</span>
                        <DifficultyGauge value={p.difficulty} />
                        {done(p.slug) ? <Tag tone="ok">done</Tag> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="faint">No published project uses this skill yet.</p>
              )}
            </Panel>
            <Panel title="Your notes">
              <NotesBox targetType="lesson" targetSlug={slug} initial={note?.body ?? ''} />
            </Panel>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
