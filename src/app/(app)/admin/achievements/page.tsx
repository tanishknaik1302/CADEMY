import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Panel } from '@/components/ui';
import { listAchievementsAdmin } from '@/server/services/admin';
import { FieldsRow } from '../FieldsRow';

export const metadata: Metadata = { title: 'Admin: achievements' };
export const dynamic = 'force-dynamic';

export default async function AdminAchievementsPage() {
  const achievements = await listAchievementsAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<span>Curriculum admin</span>}
        title="Achievements"
        lede="The milestone names and descriptions learners see in Progress and History. When each one is earned is set by the app, not here."
      />
      <PageBody>
        {achievements.length === 0 ? <EmptyState title="No achievements">Seed the curriculum to load them.</EmptyState> : null}
        <Panel title="Achievements" meta={`${achievements.length}`}>
          <div className="stack" style={{ gap: 10 }}>
            {achievements.map((a) => (
              <FieldsRow
                key={a.slug}
                endpoint={`/api/v1/admin/achievements/${a.slug}`}
                name={a.slug}
                fields={[
                  { key: 'title', label: 'Title', value: a.title },
                  { key: 'description', label: 'Description', value: a.description, rows: 2 },
                ]}
              />
            ))}
          </div>
        </Panel>
      </PageBody>
    </>
  );
}
