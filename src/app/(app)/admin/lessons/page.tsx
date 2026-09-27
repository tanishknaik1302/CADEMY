import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { Panel } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { listLessonsAdmin } from '@/server/services/admin';
import { PublishToggle } from '../PublishToggle';
import s from '../admin.module.css';

export const metadata: Metadata = { title: 'Admin: lessons' };
export const dynamic = 'force-dynamic';

export default async function AdminLessonsPage() {
  const lessons = await listLessonsAdmin();
  return (
    <>
      <PageHeader eyebrow={<span>Curriculum admin</span>} title="Lessons" lede="One lesson per skill. Edits here are marked as admin edits and are not overwritten by re-seeding unless the seed is forced." />
      <PageBody>
        <Panel title="All lessons" meta={`${lessons.length}`} flush>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Lesson</th>
                  <th>Module</th>
                  <th>Edited</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((l) => (
                  <tr key={l.slug}>
                    <td>
                      <Link href={`/admin/lessons/${l.slug}`}>{l.title}</Link>
                    </td>
                    <td className="mono faint">{l.moduleSlug}</td>
                    <td className="mono faint">{l.adminEditedAt ? formatDate(l.adminEditedAt) : '–'}</td>
                    <td>
                      <PublishToggle kind="lesson" slug={l.slug} published={l.published} />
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
