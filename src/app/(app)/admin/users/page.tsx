import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Button, ButtonLink, Panel, Tag } from '@/components/ui';
import { formatDate, timeAgo } from '@/lib/format';
import { accountsOverview } from '@/server/services/accounts';
import s from '../admin.module.css';

export const metadata: Metadata = { title: 'Admin: accounts' };
export const dynamic = 'force-dynamic';

export default async function AdminAccountsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const overview = await accountsOverview();
  const all = overview.rows;
  const asOf = new Date(overview.asOf);
  const needle = q.trim().toLowerCase();
  const rows = needle ? all.filter((a) => a.email.toLowerCase().includes(needle) || a.name.toLowerCase().includes(needle)) : all;

  return (
    <>
      <PageHeader
        eyebrow={<span>Admin</span>}
        title="Accounts"
        lede="Everyone with an account, most recent sign-in first. Only administrators can see this page."
        actions={
          <ButtonLink href="/api/v1/admin/users?format=csv" size="sm" download>
            Download CSV
          </ButtonLink>
        }
      />
      <PageBody>
        <div className="grid-3">
          <Panel title="Accounts">
            <div className={`${s.stat} num`}>{all.length}</div>
          </Panel>
          <Panel title="Signed in, last 7 days">
            <div className={`${s.stat} num`}>{overview.signedInLast7Days}</div>
          </Panel>
          <Panel title="Signed in, last 30 days">
            <div className={`${s.stat} num`}>{overview.signedInLast30Days}</div>
          </Panel>
        </div>

        <Panel title="All accounts" meta={needle ? `${rows.length} of ${all.length}` : `${all.length}`} flush>
          <form className={s.search} role="search" action="/admin/users">
            <input type="search" name="q" defaultValue={q} placeholder="Filter by email or name" aria-label="Filter accounts by email or name" />
            <Button type="submit" size="sm">
              Filter
            </Button>
          </form>
          {rows.length ? (
            <div className={s.scroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Name</th>
                    <th>Joined</th>
                    <th>Last sign-in</th>
                    <th>Sign-ins</th>
                    <th>Projects done</th>
                    <th>Setup</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td className={s.email}>
                        {a.email} {a.admin ? <Tag>Admin</Tag> : null}
                      </td>
                      <td>{a.name}</td>
                      <td className={s.when}>{formatDate(a.joinedAt)}</td>
                      <td className={s.when}>
                        {a.lastSignInAt ? (
                          <>
                            {formatDate(a.lastSignInAt)}
                            {a.signedInLast30Days ? <small>{timeAgo(a.lastSignInAt, asOf)}</small> : null}
                          </>
                        ) : (
                          <span className="faint">never</span>
                        )}
                      </td>
                      <td className="mono num">{a.signIns}</td>
                      <td className="mono num">{a.projectsCompleted}</td>
                      <td>{a.setupDone ? 'Done' : <span className="faint">Not yet</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="faint" style={{ padding: 14 }}>
              {needle ? 'No accounts match that filter.' : 'No accounts yet.'}
            </p>
          )}
        </Panel>
        <p className="faint" style={{ fontSize: 13 }}>
          Sign-ins are counted from when sign-in recording was added; older accounts show their newest saved session instead. Learners are told on the sign-up page that their email and sign-in
          dates are visible to administrators.
        </p>
      </PageBody>
    </>
  );
}
