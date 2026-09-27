import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Panel, Tag } from '@/components/ui';
import { INDEPENDENCE_LABEL, TYPE_LABEL, formatDate } from '@/lib/format';
import { listProjectsAdmin } from '@/server/services/admin';
import { PublishToggle } from '../PublishToggle';
import s from '../admin.module.css';

export const metadata: Metadata = { title: 'Admin: projects' };
export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage() {
  const projects = await listProjectsAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<span>Curriculum admin</span>}
        title="Projects"
        lede="Edit text, steps, hints, skills and prerequisites. Dimensions, drawings and measurement checks are engineering data: change them in the TypeScript source so the build can verify them."
      />
      <PageBody>
        <Panel title="All projects" meta={`${projects.length}`} flush>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Title</th>
                  <th>Level</th>
                  <th>Diff.</th>
                  <th>Kind</th>
                  <th>Rev</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.slug}>
                    <td className="mono faint">{p.code}</td>
                    <td>
                      <Link href={`/admin/projects/${p.slug}`}>{p.title}</Link>
                      {p.adminEditedAt ? (
                        <span className="faint" style={{ fontSize: 12 }}>
                          {' '}
                          · edited {formatDate(p.adminEditedAt)}
                        </span>
                      ) : null}
                    </td>
                    <td className="mono">{p.level}</td>
                    <td className="mono">{p.difficulty}</td>
                    <td>
                      <span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                        <Tag>{INDEPENDENCE_LABEL[p.independence]}</Tag>
                        {p.projectType !== 'part' ? <Tag>{TYPE_LABEL[p.projectType]}</Tag> : null}
                      </span>
                    </td>
                    <td className="mono">{p.revision}</td>
                    <td>
                      <PublishToggle kind="project" slug={p.slug} published={p.published} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </PageBody>
    </>
  );
}
