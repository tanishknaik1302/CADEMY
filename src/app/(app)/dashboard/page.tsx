import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { IconArrowRight, IconLesson, IconPractice, IconSkills } from '@/components/icons';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ButtonLink, DifficultyGauge, ProgressRule } from '@/components/ui';
import { formatMinutes, timeAgo } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { getDashboard } from '@/server/services/dashboard';
import s from './dashboard.module.css';

export const metadata: Metadata = { title: 'Home' };

export default async function DashboardPage() {
  const user = await requireUser('/dashboard');
  const d = await getDashboard(user.id);
  if (d.profile && !d.profile.onboarded) redirect('/onboarding');

  const name = d.profile?.displayName?.split(' ')[0] ?? 'there';
  const newcomer = d.completedTotal === 0 && !d.continue && !d.profile?.placementDone;
  const pos = d.position;
  const nextReq = d.mastery.next?.requirements ?? [];
  const metReq = nextReq.filter((r) => r.met).length;
  const reviewCount = d.review.length;
  const weakCount = d.weak.length;

  return (
    <>
      <PageHeader
        eyebrow={<span>Home</span>}
        title={d.completedTotal ? `Welcome back, ${name}` : `Welcome, ${name}`}
        lede={
          pos
            ? `Level ${pos.level} · ${pos.levelTitle}. ${pos.moduleCode} ${pos.moduleTitle}: ${pos.remaining === 0 ? 'every project done' : `${pos.remaining} of ${pos.total} projects left`}.`
            : 'Every published project is complete.'
        }
      />
      <PageBody>
        {/* ───── the one main action ───── */}
        {d.continue ? (
          <section className={s.hero} aria-labelledby="hero-h">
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
          <section className={s.hero} aria-labelledby="hero-h">
            <span className={s.kicker}>Start here</span>
            <h2 id="hero-h" className={s.heroTitle}>
              Where do you want to begin?
            </h2>
            <div className={s.choices}>
              <Link href="/projects/keychain-tag" className={`${s.choice} lift`}>
                <strong>I am new to CAD</strong>
                <span>P-001 walks through the Onshape workspace, your first sketch and first extrude, one click at a time.</span>
                <span className={s.choiceGo}>
                  Start P-001 <IconArrowRight size={14} />
                </span>
              </Link>
              <Link href="/placement" className={`${s.choice} lift`}>
                <strong>I have used CAD before</strong>
                <span>The placement test finds your starting level and the gaps worth filling first.</span>
                <span className={s.choiceGo}>
                  Take the placement test <IconArrowRight size={14} />
                </span>
              </Link>
            </div>
          </section>
        ) : d.next ? (
          <section className={s.hero} aria-labelledby="hero-h">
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
          <section className={s.hero}>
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

        {/* ───── three small tiles ───── */}
        <div className={s.tiles}>
          {d.daily ? (
            <Link href={`/lessons/${d.daily.exerciseLesson}#exercise`} className={`${s.tile} lift`}>
              <span className={s.tileIcon}>
                <IconLesson size={18} />
              </span>
              <span className="label">Today</span>
              <strong>{d.daily.focus.name}</strong>
              <span className="faint">2-minute exercise · {d.daily.focus.reason}</span>
            </Link>
          ) : (
            <Link href="/settings" className={`${s.tile} lift`}>
              <span className={s.tileIcon}>
                <IconLesson size={18} />
              </span>
              <span className="label">Today</span>
              <strong>Daily practice is off</strong>
              <span className="faint">Turn it on in settings</span>
            </Link>
          )}
          <Link href="/practice" className={`${s.tile} lift`}>
            <span className={s.tileIcon}>
              <IconPractice size={18} />
            </span>
            <span className="label">Reviews</span>
            <strong>{reviewCount ? `${reviewCount} skill${reviewCount === 1 ? '' : 's'} due` : 'Nothing due'}</strong>
            <span className="faint">{weakCount ? `${weakCount} skill${weakCount === 1 ? '' : 's'} need${weakCount === 1 ? 's' : ''} work` : 'No weak skills flagged'}</span>
          </Link>
          <Link href="/skills" className={`${s.tile} lift`}>
            <span className={s.tileIcon}>
              <IconSkills size={18} />
            </span>
            <span className="label">Your level</span>
            <strong>{d.mastery.level}</strong>
            <span className="faint">{d.mastery.next ? `${metReq} of ${nextReq.length} requirements for ${d.mastery.next.level}` : 'Highest level reached'}</span>
          </Link>
        </div>

        {/* ───── the path ───── */}
        <section className={s.path} aria-labelledby="path-h">
          <div className="spread">
            <h2 id="path-h" className="label">
              Your path · {d.completedTotal} of {d.projectTotal} projects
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
                  <Link href={`/learn/${l.slug}`} className={`${s.levelLink} lift`}>
                    <span className={s.levelNo}>{l.level}</span>
                    <span className={s.levelTitle}>{l.title}</span>
                    <span className={s.levelBar} aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                    <span className="mono num faint" style={{ fontSize: 12 }}>
                      {l.completed}/{l.total}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      </PageBody>
    </>
  );
}
