import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Panel } from '@/components/ui';
import { listLevelsAdmin } from '@/server/services/admin';
import { FieldsRow } from '../FieldsRow';

export const metadata: Metadata = { title: 'Admin: levels and modules' };
export const dynamic = 'force-dynamic';

export default async function AdminLevelsPage() {
  const levels = await listLevelsAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<span>Curriculum admin</span>}
        title="Levels and modules"
        lede="The names and descriptions learners see on Learn, the level pages and the landing page. Edits are kept when the curriculum is re-seeded."
      />
      <PageBody>
        {levels.length === 0 ? <EmptyState title="No levels">Seed the curriculum to load them.</EmptyState> : null}
        {levels.map((c) => (
          <Panel key={c.slug} title={`Level ${c.level}`} meta={c.adminEditedAt ? 'edited' : undefined}>
            <div className="stack" style={{ gap: 10 }}>
              <FieldsRow
                endpoint={`/api/v1/admin/courses/${c.slug}`}
                name={`level ${c.level}`}
                fields={[
                  { key: 'title', label: 'Title', value: c.title },
                  { key: 'subtitle', label: 'Subtitle', value: c.subtitle },
                  { key: 'description', label: 'Description', value: c.description, rows: 3 },
                ]}
              />
              {c.modules.map((m) => (
                <FieldsRow
                  key={m.slug}
                  endpoint={`/api/v1/admin/modules/${m.slug}`}
                  name={`module ${m.code}`}
                  fields={[
                    { key: 'title', label: `Module ${m.code} title`, value: m.title },
                    { key: 'summary', label: 'Summary', value: m.summary, rows: 2 },
                  ]}
                />
              ))}
            </div>
          </Panel>
        ))}
      </PageBody>
    </>
  );
}
