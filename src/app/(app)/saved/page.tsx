import type { Metadata } from 'next';
import Link from 'next/link';
import { IconBookmark } from '@/components/icons';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Panel } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { listBookmarks } from '@/server/services/bookmarks';
import { RemoveBookmark } from './RemoveBookmark';
import s from '../workshop.module.css';

export const metadata: Metadata = { title: 'Saved' };

const GROUPS = [
  { type: 'project', title: 'Projects', href: (slug: string) => `/projects/${slug}` },
  { type: 'lesson', title: 'Lessons', href: (slug: string) => `/lessons/${slug}` },
  { type: 'skill', title: 'Skills', href: (slug: string) => `/skills/${slug}` },
] as const;

export default async function SavedPage() {
  const user = await requireUser('/saved');
  const items = await listBookmarks(user.id);

  return (
    <>
      <PageHeader eyebrow={<span>Workshop</span>} title="Saved" lede="Projects, lessons and skills you bookmarked. Use the Save button on any of them to add it here." />
      <PageBody>
        {items.length === 0 ? (
          <EmptyState icon={<IconBookmark />} title="Nothing saved yet">
            Save a project you want to come back to, a lesson you keep re-reading, or a skill you are working on.
          </EmptyState>
        ) : (
          GROUPS.map((g) => {
            const rows = items.filter((b) => b.targetType === g.type);
            if (!rows.length) return null;
            return (
              <Panel key={g.type} title={g.title} meta={`${rows.length}`} flush>
                <ul className={s.rows}>
                  {rows.map((b) => (
                    <li key={b.id}>
                      <Link href={g.href(b.targetSlug)}>{b.title}</Link>
                      <span className={s.rowMeta}>saved {formatDate(b.createdAt)}</span>
                      <RemoveBookmark targetType={b.targetType} targetSlug={b.targetSlug} />
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })
        )}
      </PageBody>
    </>
  );
}
