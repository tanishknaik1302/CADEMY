import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { requireUser } from '@/server/auth/session';
import { getContentIndex } from '@/server/services/content';
import { PortfolioEditor } from '../PortfolioEditor';

export const metadata: Metadata = { title: 'New portfolio entry' };

export default async function NewPortfolioEntryPage() {
  await requireUser('/portfolio/new');
  const index = await getContentIndex();
  const skills = [...index.skills.values()].map((sk) => ({ slug: sk.slug, name: sk.name, category: sk.categoryName }));
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/portfolio">Portfolio</Link>
            <span>/</span>
            <span>New</span>
          </>
        }
        title="New portfolio entry"
      />
      <PageBody>
        <PortfolioEditor entry={null} skills={skills} />
      </PageBody>
    </>
  );
}
