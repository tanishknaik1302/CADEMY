import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ButtonLink, EmptyState, Panel, Tag, Why } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { listAchievements } from '@/server/services/achievements';
import { getHistory } from '@/server/services/history';
import s from '../workshop.module.css';
import { PointList } from '@/components/PointList';

export const metadata: Metadata = { title: 'History' };

const HELP = ['none', 'hint 1', 'hints 1–2', 'hints 1–3', 'all hints'];

export default async function HistoryPage() {
  const user = await requireUser('/history');
  const [h, achievements] = await Promise.all([getHistory(user.id), listAchievements(user.id)]);
  const earned = achievements.filter((a) => a.earnedAt);
  const abandoned = h.attempts.filter((a) => a.outcome === 'abandoned');

  return (
    <>
      <PageHeader
        title="History"
        lede="Every completion with the help it took, your quiz and placement results, and your milestones."
        actions={
          <ButtonLink href="/api/v1/me/export" download size="sm" variant="ghost">
            Download my data
          </ButtonLink>
        }
      >
        <Why label="What does the independence score mean?">
          100 % means no hints, no solution and full confidence. A completion counts as independent at 85 % or more. Below that, the skills involved come back for review sooner, so the
          schedule follows what you can actually do unaided.
        </Why>
      </PageHeader>
      <PageBody>
        <Panel title="Completions" meta={`${h.completions.length}`} flush>
          {h.completions.length ? (
            <div className={s.tableScroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Project</th>
                    <th>Help used</th>
                    <th>Confidence</th>
                    <th className={s.right}>Independence</th>
                  </tr>
                </thead>
                <tbody>
                  {h.completions.map((c) => (
                    <tr key={c.id}>
                      <td className="num faint" style={{ whiteSpace: 'nowrap' }}>
                        {formatDate(c.completedAt)}
                      </td>
                      <td>
                        <Link href={`/projects/${c.projectSlug}`}>{c.title}</Link>
                      </td>
                      <td>{c.solutionViewed ? <Tag tone="amber">Solution</Tag> : HELP[c.hintsUsed] ?? `${c.hintsUsed} hints`}</td>
                      <td className="num">{c.confidence}/5</td>
                      <td className={`${s.right} num`}>{c.independent ? <Tag tone="ok">Independent</Tag> : `${Math.round(c.performance * 100)}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: 14 }}>
              <EmptyState title="No completions yet">Completed projects are listed here with the help each one needed.</EmptyState>
            </div>
          )}
        </Panel>

        <div className="grid-2">
          <Panel title="Where hints were needed">
            {h.hintUsageBySkill.length ? (
              <ul className={s.rows} style={{ margin: '-14px' }}>
                {h.hintUsageBySkill.map((x) => (
                  <li key={x.slug}>
                    <Link href={`/skills/${x.slug}`}>{x.name}</Link>
                    <span className={s.rowMeta}>
                      {x.count} hint{x.count === 1 ? '' : 's'}
                    </span>
                    <Link href={`/lessons/${x.slug}`} style={{ fontSize: 13 }}>
                      lesson
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="faint" style={{ fontSize: 14 }}>
                No hints used yet.
              </p>
            )}
          </Panel>
          <Panel title="Quizzes and assessments">
            {h.quizzes.length || h.assessments.length ? (
              <ul className={s.rows} style={{ margin: '-14px' }}>
                {h.assessments.map((a) => (
                  <li key={a.id}>
                    <Link href="/placement">{a.title}</Link>
                    <span className={s.rowMeta}>{formatDate(a.completedAt)}</span>
                    <span className="num">
                      L{a.result.level} · {a.score}/{a.total}
                    </span>
                  </li>
                ))}
                {h.quizzes.map((q) => (
                  <li key={q.id}>
                    <Link href={`/quizzes/${q.quizSlug}`}>{q.title}</Link>
                    <span className={s.rowMeta}>{formatDate(q.completedAt)}</span>
                    <span className="num">
                      {q.score}/{q.total}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="faint" style={{ fontSize: 14 }}>
                No quizzes taken yet.
              </p>
            )}
          </Panel>
        </div>

        <Panel title="Milestones" meta={`${earned.length} of ${achievements.length}`}>
          <div className="stack" style={{ gap: 12 }}>
            {earned.length ? (
              <ul className={s.achievements}>
                {earned.map((a) => (
                  <li key={a.slug} className={s.achievement} data-earned="true">
                    <strong>{a.title}</strong>
                    <span>{a.description}</span>
                    <span className="faint" style={{ fontSize: 13 }}>
                      {formatDate(a.earnedAt!)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <PointList className="faint" style={{ fontSize: 14 }} text="None earned yet. Milestones come from completed projects." />
            )}
            {earned.length < achievements.length ? (
              <details className={s.fold}>
                <summary>
                  Still to earn <span className="faint">({achievements.length - earned.length})</span>
                </summary>
                <ul className={s.toEarn}>
                  {achievements
                    .filter((a) => !a.earnedAt)
                    .map((a) => (
                      <li key={a.slug}>
                        <strong>{a.title}</strong> <span className="faint">{a.description}</span>
                      </li>
                    ))}
                </ul>
              </details>
            ) : null}
          </div>
        </Panel>

        {abandoned.length ? (
          <Panel title="Restarted attempts" meta={`${abandoned.length}`} flush>
            <ul className={s.rows}>
              {abandoned.slice(0, 30).map((a) => (
                <li key={a.id}>
                  <Link href={`/projects/${a.projectSlug}`}>{a.title}</Link>
                  <span className={s.rowMeta}>{formatDate(a.startedAt)}</span>
                  <span className="faint" style={{ fontSize: 13 }}>
                    {a.solutionViewed ? 'solution viewed' : `${a.hintsUsed} hint${a.hintsUsed === 1 ? '' : 's'}`}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </PageBody>
    </>
  );
}
