'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isTabActive, NAV_SECTIONS, type NavSection } from './nav';
import s from './tabs.module.css';

/** Tabs for the pages inside one sidebar section (e.g. Practice · Quizzes · Placement test). */
export function SectionTabs({ section }: { section: NavSection['id'] }) {
  const pathname = usePathname();
  const tabs = NAV_SECTIONS.find((x) => x.id === section)?.tabs ?? [];
  if (tabs.length < 2) return null;
  return (
    <nav className={s.tabs} aria-label="Section">
      {tabs.map((t) => {
        const active = isTabActive(pathname, t.href);
        return (
          <Link key={t.href} href={t.href} className={s.tab} aria-current={active ? 'page' : undefined}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
