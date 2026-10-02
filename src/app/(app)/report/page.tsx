import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Panel, Tag } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { listMyReports } from '@/server/services/reports';
import { ReportForm } from './ReportForm';

export const metadata: Metadata = { title: 'Report a problem' };
export const dynamic = 'force-dynamic';

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const user = await requireUser('/report');
  const { from } = await searchParams;
  const mine = await listMyReports(user.id);
  return (
    <>
      <PageHeader
        title="Report a problem"
        lede="A wrong dimension, a step that does not match Onshape, a broken page, a typo. Say what you saw and where; the site owner reads every report."
      />
      <PageBody narrow>
        <ReportForm initialPage={(from ?? '').slice(0, 300)} />
        {mine.length ? (
          <Panel title="Your reports" meta={`${mine.length}`} flush>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {mine.map((r) => (
                <li key={r.id} style={{ padding: '12px 14px', borderTop: '2px solid var(--line-2)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="row" style={{ gap: 8 }}>
                    <Tag tone={r.status === 'resolved' ? 'ok' : undefined}>{r.status === 'resolved' ? 'Fixed' : 'Open'}</Tag>
                    <span className="faint" style={{ fontSize: 13 }}>
                      {formatDate(r.createdAt)}
                      {r.page ? ` · ${r.page}` : ''}
                    </span>
                  </span>
                  <span style={{ whiteSpace: 'pre-wrap' }}>{r.message}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </PageBody>
    </>
  );
}
