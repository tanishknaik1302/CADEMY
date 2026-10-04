import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Panel } from '@/components/ui';
import { requireUser } from '@/server/auth/session';
import { currentDifficulty } from '@/server/engine/recommend';
import { loadLearner } from '@/server/services/learner';
import { dailyPractice, practicePlans, reviewList } from '@/server/services/recommendations';
import { ChallengePicker } from './ChallengePicker';
import s from './practice.module.css';

export const metadata: Metadata = { title: 'Practice' };

export default async function PracticePage() {
  const user = await requireUser('/practice');
  const l = await loadLearner(user.id);
  const [daily, plans, review] = [await dailyPractice(user.id, l), practicePlans(l), reviewList(l, 12)];
  const level = currentDifficulty(l.state);

  return (
    <>
      <PageHeader title="Practice" lede="Short practice outside the main sequence: today's plan, a random challenge, and skills due for review." />
      <PageBody>
        {daily ? (
          <ol className={s.today} aria-label="Today's practice">
            <li className="lift">
              <span className="label">1 · Focus</span>
              <Link href={`/skills/${daily.focus.slug}`}>{daily.focus.name}</Link>
              <span className="faint">{daily.focus.reason}</span>
            </li>
            <li className="lift">
              <span className="label">2 · Two minutes</span>
              <Link href={`/lessons/${daily.exerciseLesson}#exercise`}>Mini exercise</Link>
              <span className="faint">in a scratch Part Studio</span>
            </li>
            <li className="lift">
              <span className="label">3 · {daily.project?.continuing ? 'Continue' : 'Project'}</span>
              {daily.project ? (
                <Link href={`/projects/${daily.project.slug}`}>
                  {daily.project.code} {daily.project.title}
                </Link>
              ) : (
                <span className="faint">All done</span>
              )}
              <span className="faint">{daily.day}</span>
            </li>
          </ol>
        ) : null}

        <Panel title="Random challenge" meta={`working difficulty ${level}/10`}>
          <ChallengePicker />
        </Panel>

        <div className="grid-2">
          <Panel title="Due for review" meta={review.length ? `${review.length}` : undefined}>
            {review.length ? (
              <ul className={s.list}>
                {review.map((r) => (
                  <li key={r.slug}>
                    <div>
                      <Link href={`/skills/${r.slug}`}>{r.name}</Link>
                      <div className="faint" style={{ fontSize: 13 }}>
                        {r.overdueDays > 0 ? `due ${r.overdueDays} day${r.overdueDays === 1 ? '' : 's'} ago` : 'due today'}
                      </div>
                    </div>
                    {r.practiceProject ? (
                      <Link href={`/projects/${r.practiceProject.slug}`} style={{ fontSize: 14 }}>
                        Rebuild {r.practiceProject.code}
                      </Link>
                    ) : (
                      <Link href={`/lessons/${r.slug}#exercise`} style={{ fontSize: 14 }}>
                        Exercise
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nothing due">Skills come back here a few days after you practise them, sooner after a struggle.</EmptyState>
            )}
          </Panel>

          <Panel title="Needs work">
            {plans.length ? (
              <div className="stack" style={{ gap: 14 }}>
                {plans.map((p) => (
                  <div key={p.skill.slug} className={s.plan}>
                    <Link href={`/skills/${p.skill.slug}`} className={s.planTitle}>
                      {p.skill.name}
                    </Link>
                    <ol className={s.planSteps}>
                      <li>
                        <Link href={`/lessons/${p.lesson}`}>Refresher lesson</Link>
                      </li>
                      {p.guided ? (
                        <li data-done={p.guided.done}>
                          <Link href={`/projects/${p.guided.slug}`}>{p.guided.code}</Link> <span className="faint">guided</span>
                        </li>
                      ) : null}
                      {p.medium ? (
                        <li data-done={p.medium.done}>
                          <Link href={`/projects/${p.medium.slug}`}>{p.medium.code}</Link> <span className="faint">medium</span>
                        </li>
                      ) : null}
                      {p.independent ? (
                        <li data-done={p.independent.done}>
                          <Link href={`/projects/${p.independent.slug}`}>{p.independent.code}</Link> <span className="faint">independent</span>
                        </li>
                      ) : null}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No weak skills">A skill shows up here when completions keep needing late hints or the solution, with a short plan to fix it.</EmptyState>
            )}
          </Panel>
        </div>
      </PageBody>
    </>
  );
}
