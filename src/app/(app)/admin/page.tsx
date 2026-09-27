import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Alert, KeyValues, Panel } from '@/components/ui';
import { consistencyReport } from '@/server/services/admin';
import s from './admin.module.css';

export const metadata: Metadata = { title: 'Curriculum admin' };
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const report = await consistencyReport();
  return (
    <>
      <PageHeader
        eyebrow={<span>Curriculum admin</span>}
        title="Consistency"
        lede="The published curriculum, re-validated from the database with the same rules the build uses. Edits made here are validated before they save; this report catches anything else, such as content unpublished from the source."
      />
      <PageBody>
        <div className="grid-3">
          <Panel title="Published">
            <KeyValues
              items={[
                ['Projects', report.counts.projects],
                ['Skills', report.counts.skills],
                ['Quizzes', report.counts.quizzes],
              ]}
            />
          </Panel>
          <Panel title="Errors">
            <div className="mono" style={{ fontSize: 28, color: report.errors.length ? 'var(--bad)' : 'var(--ok)' }}>
              {report.errors.length}
            </div>
          </Panel>
          <Panel title="Warnings">
            <div className="mono" style={{ fontSize: 28, color: report.warnings.length ? 'var(--hi)' : 'var(--ok)' }}>
              {report.warnings.length}
            </div>
          </Panel>
        </div>
        {report.errors.length === 0 ? <Alert tone="ok">No consistency errors in the published curriculum.</Alert> : null}
        {report.errors.length ? (
          <Panel title="Errors" flush>
            <ul className={s.issues}>
              {report.errors.map((e, i) => (
                <li key={i}>
                  <span className={s.where}>{e.where}</span>
                  <span>{e.message}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
        {report.warnings.length ? (
          <Panel title="Warnings" flush>
            <ul className={s.issues}>
              {report.warnings.map((e, i) => (
                <li key={i}>
                  <span className={s.where}>{e.where}</span>
                  <span>{e.message}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </PageBody>
    </>
  );
}
