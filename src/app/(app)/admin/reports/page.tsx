import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Panel, Tag } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { listReports } from '@/server/services/reports';
import s from '../admin.module.css';
import { ReportStatusButton } from './ReportStatusButton';

export const metadata: Metadata = { title: 'Admin: problem reports' };
export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const reports = await listReports();
  const open = reports.filter((r) => r.status === 'open').length;
  return (
    <>
      <PageHeader eyebrow={<span>Admin</span>} title="Problem reports" lede={`${open} open, ${reports.length - open} fixed. Open reports come first.`} />
      <PageBody>
        <Panel title="Reports" meta={`${reports.length}`} flush>
          {reports.length ? (
            <div className={s.scroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Report</th>
                    <th>From</th>
                    <th>Sent</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Tag tone={r.status === 'resolved' ? 'ok' : 'amber'}>{r.status === 'resolved' ? 'Fixed' : 'Open'}</Tag>
                      </td>
                      <td style={{ minWidth: 320 }}>
                        {r.page ? <div className="mono faint" style={{ fontSize: 12, marginBottom: 4 }}>{r.page}</div> : null}
                        <div style={{ whiteSpace: 'pre-wrap' }}>{r.message}</div>
                      </td>
                      <td className={s.email}>{r.email}</td>
                      <td className={s.when}>{formatDate(r.createdAt)}</td>
                      <td>
                        <ReportStatusButton id={r.id} status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="faint" style={{ padding: 14 }}>
              No reports yet.
            </p>
          )}
        </Panel>
      </PageBody>
    </>
  );
}
