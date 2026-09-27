import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Panel } from '@/components/ui';
import { listSkillsAdmin } from '@/server/services/admin';
import { SkillRow } from './SkillRow';

export const metadata: Metadata = { title: 'Admin: skills' };
export const dynamic = 'force-dynamic';

export default async function AdminSkillsPage() {
  const skills = await listSkillsAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<span>Curriculum admin</span>}
        title="Skills"
        lede="Names, summaries and tiers. The tier (1 foundational to 5 expert) weights the skill in the overall mastery score."
      />
      <PageBody>
        <Panel title="All skills" meta={`${skills.length}`}>
          <div className="stack" style={{ gap: 0 }}>
            {skills.map((sk) => (
              <SkillRow key={sk.slug} skill={{ slug: sk.slug, name: sk.name, summary: sk.summary, tier: sk.tier, category: sk.categorySlug, published: sk.published }} />
            ))}
          </div>
        </Panel>
      </PageBody>
    </>
  );
}
