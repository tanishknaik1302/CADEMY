import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Panel } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { siteAnalytics } from '@/server/services/analytics';
import s from '../admin.module.css';

export const metadata: Metadata = { title: 'Admin: analytics' };
export const dynamic = 'force-dynamic';

/** A small bar chart of one value per day; the busiest day is labelled. */
function Daily({ data, label }: { data: { day: string; n: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  const total = data.reduce((a, d) => a + d.n, 0);
  const w = 600;
  const h = 120;
  const bw = w / data.length;
  return (
    <figure className={s.chart}>
      <svg viewBox={`0 0 ${w} ${h + 18}`} role="img" aria-label={`${label}: ${total} in the last ${data.length} days`}>
        {data.map((d, i) => {
          const bh = (d.n / max) * h;
          return (
            <rect key={d.day} x={i * bw + 2} y={h - bh} width={bw - 4} height={Math.max(bh, d.n ? 2 : 0)} rx="2">
              <title>{`${d.day}: ${d.n}`}</title>
            </rect>
          );
        })}
        <line x1="0" x2={w} y1={h} y2={h} />
        <text x="0" y={h + 14}>
          {data[0]?.day}
        </text>
        <text x={w} y={h + 14} textAnchor="end">
          {data[data.length - 1]?.day}
        </text>
      </svg>
      <figcaption>
        {total} in the last {data.length} days · busiest day {max === 1 && total === 0 ? 0 : max}
      </figcaption>
    </figure>
  );
}

export default async function AdminAnalyticsPage() {
  const a = await siteAnalytics();
  const percent = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)} %` : '–');
  return (
    <>
      <PageHeader
        eyebrow={<span>Admin</span>}
        title="Analytics"
        lede={`Totals from the site's own records, as of ${formatDate(a.asOf)}. Counts only: no one's answers, notes or portfolio, and no outside analytics service.`}
      />
      <PageBody>
        <div className="grid-3">
          <Panel title="Accounts">
            <div className={`${s.stat} num`}>{a.accounts.total}</div>
            <p className="faint">
              {a.accounts.new7} new this week · {a.accounts.new30} in 30 days
            </p>
          </Panel>
          <Panel title="Active learners">
            <div className={`${s.stat} num`}>{a.accounts.active7}</div>
            <p className="faint">signed in this week · {a.accounts.active30} in 30 days</p>
          </Panel>
          <Panel title="Projects completed">
            <div className={`${s.stat} num`}>{a.learning.projectsCompleted}</div>
            <p className="faint">
              by {a.learning.learnersWithACompletion} learners · {a.learning.projectsStarted} started
            </p>
          </Panel>
        </div>

        <div className="grid-3">
          <Panel title="Sign-ups per day">
            <Daily data={a.daily.signUps} label="Sign-ups" />
          </Panel>
          <Panel title="Learners signing in per day">
            <Daily data={a.daily.activeLearners} label="Learners signing in" />
          </Panel>
          <Panel title="Projects completed per day">
            <Daily data={a.daily.completions} label="Projects completed" />
          </Panel>
        </div>

        <div className="grid-3">
          <Panel title="How projects are done">
            <dl className={s.facts}>
              <dt>Done without help</dt>
              <dd className="num">
                {a.learning.independentCompletions} ({percent(a.learning.independentCompletions, a.learning.projectsCompleted)})
              </dd>
              <dt>Solution viewed</dt>
              <dd className="num">
                {a.learning.solutionsViewed} ({percent(a.learning.solutionsViewed, a.learning.projectsCompleted)})
              </dd>
              <dt>Hints opened</dt>
              <dd className="num">{a.learning.hintsOpened}</dd>
              <dt>Lessons completed</dt>
              <dd className="num">{a.learning.lessonsCompleted}</dd>
            </dl>
          </Panel>
          <Panel title="Quizzes and placement">
            <dl className={s.facts}>
              <dt>Quiz attempts</dt>
              <dd className="num">{a.quizzes.attempts}</dd>
              <dt>Average quiz score</dt>
              <dd className="num">{a.quizzes.averagePercent === null ? '–' : `${a.quizzes.averagePercent} %`}</dd>
              <dt>Placement tests</dt>
              <dd className="num">{a.placement.attempts}</dd>
              {a.placement.byLevel.map((p) => (
                <span key={p.level} style={{ display: 'contents' }}>
                  <dt>Placed at level {p.level}</dt>
                  <dd className="num">{p.n}</dd>
                </span>
              ))}
            </dl>
          </Panel>
          <Panel title="Problem reports">
            <dl className={s.facts}>
              <dt>Open</dt>
              <dd className="num">{a.reports.open}</dd>
              <dt>Resolved</dt>
              <dd className="num">{a.reports.resolved}</dd>
            </dl>
            <p>
              <Link href="/admin/reports">Read the reports</Link>
            </p>
          </Panel>
        </div>

        <div className="grid-2">
          <Panel title="Completions by level">
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Level</th>
                  <th className="num">Completions</th>
                </tr>
              </thead>
              <tbody>
                {a.byLevel.map((l) => (
                  <tr key={l.level}>
                    <td>
                      {l.level} · {l.title}
                    </td>
                    <td className="num">{l.completions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel title="Most completed projects">
            {a.topProjects.length ? (
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Project</th>
                    <th className="num">Completions</th>
                  </tr>
                </thead>
                <tbody>
                  {a.topProjects.map((p) => (
                    <tr key={p.slug}>
                      <td>
                        <Link href={`/admin/projects/${p.slug}`}>
                          {p.code} {p.title}
                        </Link>
                      </td>
                      <td className="num">{p.completions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="faint">No completed projects yet.</p>
            )}
          </Panel>
        </div>
      </PageBody>
    </>
  );
}
