import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ApiError } from '@/server/api/http';
import { requireUser } from '@/server/auth/session';
import { getContentIndex } from '@/server/services/content';
import { getPersonalProject } from '@/server/services/portfolio';
import { PortfolioEditor } from '../PortfolioEditor';

export const metadata: Metadata = { title: 'Portfolio entry' };

export default async function PortfolioEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/portfolio/${id}`);
  let entry: Awaited<ReturnType<typeof getPersonalProject>>;
  try {
    // Ownership is enforced in the service: another user's id is a 404.
    entry = await getPersonalProject(user.id, id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const index = await getContentIndex();
  const skills = [...index.skills.values()].map((sk) => ({ slug: sk.slug, name: sk.name, category: sk.categoryName }));

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/portfolio">Portfolio</Link>
            <span>/</span>
            <span>Entry</span>
          </>
        }
        title={entry.name}
      />
      <PageBody>
        <PortfolioEditor
          entry={{
            id: entry.id,
            name: entry.name,
            description: entry.description,
            onshapeUrl: entry.onshapeUrl,
            notes: entry.notes,
            status: entry.status,
            section: entry.section,
            skills: entry.skills,
            images: entry.images,
          }}
          skills={skills}
        />
      </PageBody>
    </>
  );
}
