import type { Metadata } from 'next';
import Link from 'next/link';
import { IconNotes } from '@/components/icons';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Tag } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { listNotes } from '@/server/services/notes';
import s from '../workshop.module.css';

export const metadata: Metadata = { title: 'Notes' };

const HREF: Record<string, (slug: string) => string> = {
  project: (slug) => `/projects/${slug}`,
  lesson: (slug) => `/lessons/${slug}`,
  skill: (slug) => `/skills/${slug}`,
};

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ type?: string; q?: string }> }) {
  const user = await requireUser('/notes');
  const { type, q } = await searchParams;
  const all = await listNotes(user.id);
  const needle = (q ?? '').trim().toLowerCase();
  const notes = all.filter((n) => (!type || n.targetType === type) && (!needle || n.body.toLowerCase().includes(needle) || n.title.toLowerCase().includes(needle)));

  return (
    <>
      <PageHeader eyebrow={<span>Workshop</span>} title="Notes" lede="Everything you have written on projects, lessons and skills, newest first. Edit a note from its page; it saves as you type." />
      <PageBody>
        <form className={s.filters} role="search" action="/notes">
          <input type="search" name="q" defaultValue={q ?? ''} placeholder="Search your notes" aria-label="Search your notes" style={{ maxWidth: 320 }} />
          <select name="type" defaultValue={type ?? ''} aria-label="Filter by type" style={{ width: 'auto' }}>
            <option value="">All</option>
            <option value="project">Projects</option>
            <option value="lesson">Lessons</option>
            <option value="skill">Skills</option>
          </select>
          <button type="submit" className="visually-hidden">
            Filter
          </button>
          <span className="mono faint" style={{ fontSize: 12.5 }}>
            {notes.length} of {all.length}
          </span>
        </form>
        {all.length === 0 ? (
          <EmptyState icon={<IconNotes />} title="No notes yet">
            Every project, lesson and skill page has a notes box. Good notes record what tripped you up and what you would do differently next time.
          </EmptyState>
        ) : notes.length === 0 ? (
          <EmptyState title="No notes match">Try a different word or clear the filter.</EmptyState>
        ) : (
          <div className={s.notes}>
            {notes.map((n) => (
              <article key={n.id} className={s.note}>
                <div className={s.noteHead}>
                  <Link href={HREF[n.targetType]!(n.targetSlug)}>{n.title}</Link>
                  <span className="row" style={{ gap: 8 }}>
                    <Tag>{n.targetType}</Tag>
                    <span className="mono faint" style={{ fontSize: 12 }}>
                      {timeAgo(n.updatedAt)}
                    </span>
                  </span>
                </div>
                <div className={s.noteBody}>{n.body}</div>
              </article>
            ))}
          </div>
        )}
      </PageBody>
    </>
  );
}
