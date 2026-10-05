import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { IconArrowRight } from '@/components/icons';
import { PageBody } from '@/components/shell/PageHeader';
import { ButtonLink, DifficultyGauge, ProgressRule } from '@/components/ui';
import type { WorkspaceData } from '@/components/workspace/types';
import { Workspace } from '@/components/workspace/Workspace';
import { formatMinutes, timeAgo } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { getDashboard } from '@/server/services/dashboard';
import s from './dashboard.module.css';

export const metadata: Metadata = { title: 'Home' };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ tour?: string; tutorial?: string }> }) {
  const user = await requireUser('/dashboard');
  const { tour, tutorial } = await searchParams;
  const d = await getDashboard(user.id);
  if (d.profile && !d.profile.onboarded) redirect('/onboarding');

  const name = d.profile?.displayName?.split(' ')[0] ?? 'there';
  const newcomer = d.completedTotal === 0 && !d.continue && !d.profile?.placementDone;
  const pos = d.position;
  const nextReq = d.mastery.next?.requirements ?? [];
  const metReq = nextReq.filter((r) => r.met).length;
  const reviewCount = d.review.length;
  const weakCount = d.weak.length;

  // the project the workspace's centre part (and the tutorial's last step) opens
  const focus = d.continue
    ? { code: d.continue.code, title: d.continue.title, slug: d.continue.slug, label: 'Continue' }
    : d.next
      ? { code: d.next.code, title: d.next.title, slug: d.next.slug, label: newcomer ? 'Your first project' : 'Next project' }
      : null;
  const workspace: WorkspaceData = {
    title: d.completedTotal ? `Welcome back, ${name}` : `Welcome, ${name}`,
    lede: pos
      ? `Level ${pos.level} · ${pos.levelTitle}. ${pos.moduleCode} ${pos.moduleTitle}: ${pos.remaining === 0 ? 'every project done' : `${pos.remaining} of ${pos.total} projects left`}.`
      : 'Every published project is complete.',
    parts: [
      focus
        ? { id: 'next', name: focus.label, description: 'Open the project: its steps, drawing, hints and checks.', stat: `${focus.code} ${focus.title}`, href: `/projects/${focus.slug}` }
        : { id: 'next', name: 'Curriculum complete', description: 'Every project is done. Rebuild capstones, or log your own designs in My work.', stat: 'Open the curriculum', href: '/learn' },
      { id: 'learn', name: 'Learn', description: 'Every project in order, from easy to hard.', stat: pos ? `Level ${pos.level} · ${pos.levelTitle}` : 'Every level complete', href: '/learn' },
      {
        id: 'practice',
        name: 'Practice',
        description: 'Quizzes, quick exercises and the placement test.',
        stat: reviewCount ? `${reviewCount} skill${reviewCount === 1 ? '' : 's'} due for review` : 'Quizzes and exercises',
        href: '/practice',
      },
      { id: 'progress', name: 'Progress', description: 'The skills you have learned and everything you have finished.', stat: `${d.completedTotal} of ${d.projectTotal} projects done`, href: '/skills' },
      { id: 'work', name: 'My work', description: 'Your own designs, the projects you save and your notes.', stat: 'Portfolio, saved and notes', href: '/portfolio' },
    ],
    levels: d.byLevel.map((l) => ({ level: l.level, title: l.title, completed: l.completed, total: l.total })),
    currentLevel: pos?.level ?? null,
    projectTotal: d.projectTotal,
    next: focus ? { code: focus.code, title: focus.title, href: `/projects/${focus.slug}` } : null,
  };

  // one root element: Next.js scrolls a page's root elements into view on navigation, and with
  // two it scrolled Home past the workspace
  return (
    <div>
      {/* Arriving from setup (?tour=1) offers the tutorial, once per account; ?tutorial=1 (from the menu on another page) starts it. */}
      <Workspace data={workspace} autoOffer={tour === '1' && !d.profile?.tutorialOffered} autoTutorial={tutorial === '1'} />
      <PageBody>
        {/* ───── the one main action ───── */}
        {d.continue ? (
          <section className={s.hero} aria-labelledby="hero-h" data-tour="home-next">
            <span className={s.kicker}>Continue where you left off · {timeAgo(d.continue.lastActivityAt)}</span>
            <h2 id="hero-h" className={s.heroTitle}>
              <span className={s.code}>{d.continue.code}</span> {d.continue.title}
            </h2>
            <ProgressRule value={d.continue.percent} label={`${d.continue.title} progress`} />
            <div className={s.heroFoot}>
              <p className="muted">{d.continue.nextAction ? <>Next: {d.continue.nextAction}</> : 'All steps and checks ticked: verify and complete it.'}</p>
              <ButtonLink href={`/projects/${d.continue.slug}`} variant="primary">
                Resume <IconArrowRight size={16} />
              </ButtonLink>
            </div>
            {d.profile?.remindUnfinished !== false && d.unfinished.length ? (
              <p className={s.also}>
                Also in progress:{' '}
                {d.unfinished.map((u, i) => (
                  <span key={u.slug}>
                    {i > 0 ? ', ' : ''}
                    <Link href={`/projects/${u.slug}`}>{u.code}</Link>
                  </span>
                ))}
              </p>
            ) : null}
          </section>
        ) : newcomer ? (
          // One clear first step: the first project. The placement test is one link away.
          <section className={s.hero} aria-labelledby="hero-h" data-tour="home-next">
            <span className={s.kicker}>Your first project</span>
            <h2 id="hero-h" className={s.heroTitle}>
              <span className={s.code}>{d.next?.code ?? 'P-001'}</span> {d.next?.title ?? 'Keychain Tag'}
            </h2>
            <p className={s.reason}>About {formatMinutes(d.next?.minutes ?? 20)}. Every click is explained, so it is the right place to start.</p>
            <div className={s.heroFoot}>
              <p className={s.also}>
                Used CAD before? <Link href="/placement">Take the placement test</Link> to start further on.
              </p>
              <ButtonLink href={`/projects/${d.next?.slug ?? 'keychain-tag'}`} variant="primary">
                Start {d.next?.code ?? 'P-001'} <IconArrowRight size={16} />
              </ButtonLink>
            </div>
          </section>
        ) : d.next ? (
          <section className={s.hero} aria-labelledby="hero-h" data-tour="home-next">
            <span className={s.kicker}>Up next · {formatMinutes(d.next.minutes)}</span>
            <h2 id="hero-h" className={s.heroTitle}>
              <span className={s.code}>{d.next.code}</span> {d.next.title}
            </h2>
            <p className={s.reason}>{d.next.reason}</p>
            <div className={s.heroFoot}>
              <DifficultyGauge value={d.next.difficulty} />
              <ButtonLink href={`/projects/${d.next.slug}`} variant="primary">
                Open project <IconArrowRight size={16} />
              </ButtonLink>
            </div>
          </section>
        ) : (
          <section className={s.hero} data-tour="home-next">
            <span className={s.kicker}>Curriculum complete</span>
            <h2 className={s.heroTitle}>Every project is done.</h2>
            <p className="muted">Rebuild capstones with Blind rebuild on, or log your own designs in My work.</p>
          </section>
        )}

        {d.continue && d.next ? (
          <Link href={`/projects/${d.next.slug}`} className={s.upNext}>
            <span className="label">Then</span>
            <span>
              {d.next.code} {d.next.title}
            </span>
            <IconArrowRight size={14} />
          </Link>
        ) : null}

        {/* ───── at a glance: today, reviews, level (after the first completed project) ───── */}
        {d.completedTotal > 0 ? (
        <nav className={s.glance} aria-label="At a glance">
          {d.daily ? (
            <Link href={`/lessons/${d.daily.exerciseLesson}#exercise`} className={s.tile}>
              <span className="label">Today</span>
              <strong>{d.daily.focus.name}</strong>
              <span className="faint">2-minute exercise · {d.daily.focus.reason}</span>
            </Link>
          ) : (
            <Link href="/settings" className={s.tile}>
              <span className="label">Today</span>
              <strong>Daily practice is off</strong>
              <span className="faint">Turn it on in settings</span>
            </Link>
          )}
          <Link href="/practice" className={s.tile}>
            <span className="label">Reviews</span>
            <strong>{reviewCount ? `${reviewCount} skill${reviewCount === 1 ? '' : 's'} due` : 'Nothing due'}</strong>
            <span className="faint">{weakCount ? `${weakCount} skill${weakCount === 1 ? '' : 's'} need${weakCount === 1 ? 's' : ''} work` : 'No weak skills flagged'}</span>
          </Link>
          <Link href="/skills" className={s.tile}>
            <span className="label">Your level</span>
            <strong>{d.mastery.level}</strong>
            <span className="faint">{d.mastery.next ? `${metReq} of ${nextReq.length} requirements for ${d.mastery.next.level}` : 'Highest level reached'}</span>
          </Link>
        </nav>
        ) : null}

        {/* ───── the path ───── */}
        <section className={s.path} aria-labelledby="path-h" data-tour="home-path">
          <div className="spread">
            <h2 id="path-h" className={s.pathTitle}>
              Your path <span className="faint">· {d.completedTotal} of {d.projectTotal} projects</span>
            </h2>
            <Link href="/learn" className={s.more}>
              Open the curriculum →
            </Link>
          </div>
          <ol className={s.levels}>
            {d.byLevel.map((l) => {
              const pct = l.total ? (l.completed / l.total) * 100 : 0;
              return (
                <li key={l.level} data-current={pos?.level === l.level}>
                  <Link href={`/learn/${l.slug}`} className={s.levelLink}>
                    <span className={s.levelNo}>{l.level}</span>
                    <span className={s.levelTitle}>{l.title}</span>
                    <span className={s.levelBar} aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                    <span className={`${s.levelCount} num`}>
                      {l.completed} of {l.total} done
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      </PageBody>
    </div>
  );
}
