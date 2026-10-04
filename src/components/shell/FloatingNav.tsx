'use client';

/**
 * The menu as tabs floating at the top of a 3D space in full view (Home and the Learn pages): the same places as the
 * sidebar, as plain text that lights up on hover, with no boxes. It carries the same tour
 * markers as the sidebar (which is not shown meanwhile), so the tutorial can point at it.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ONSHAPE_DOCUMENTS_URL } from '@/lib/onshape-url';
import { IconAdmin, IconCurriculum, IconDashboard, IconExternal, IconFlag, IconPortfolio, IconPractice, IconSearch, IconSettings, IconSignOut, IconSkills } from '../icons';
import { SiteTourButton, TourButton } from '../tour/Tour';
import { Wordmark } from './Logo';
import { NAV_SECTIONS, sectionFor, type NavSection } from './nav';
import { useShell } from './shell-context';
import { ThemeToggle } from './ThemeToggle';
import s from './floatingNav.module.css';

const ICONS: Record<NavSection['id'], (p: { size?: number }) => ReactNode> = {
  home: IconDashboard,
  learn: IconCurriculum,
  practice: IconPractice,
  progress: IconSkills,
  work: IconPortfolio,
};

export function FloatingNav() {
  const pathname = usePathname();
  const shell = useShell();
  const current = sectionFor(pathname);
  return (
    <nav className={s.bar} aria-label="Main">
      <Link href="/dashboard" className={s.brand} aria-label="CADEMY Home">
        <Wordmark size={34} />
      </Link>
      <ul className={s.tabs} data-tour="nav">
        {NAV_SECTIONS.map((n) => {
          const Icon = ICONS[n.id];
          return (
            <li key={n.id} data-tour={`nav-${n.id}`}>
              <Link href={n.href} className={s.tab} aria-current={current?.id === n.id ? 'page' : undefined}>
                <Icon size={16} />
                <span>{n.label}</span>
              </Link>
            </li>
          );
        })}
        <li data-tour="nav-onshape">
          <a href={ONSHAPE_DOCUMENTS_URL} target="_blank" rel="noopener noreferrer" className={s.tab}>
            <IconExternal size={16} />
            <span>Open Onshape</span>
            <span className="visually-hidden">(opens in a new tab)</span>
          </a>
        </li>
        {shell?.isAdmin ? (
          <li>
            <Link href="/admin" className={s.tab} aria-current={pathname.startsWith('/admin') ? 'page' : undefined}>
              <IconAdmin size={16} />
              <span>Admin</span>
            </Link>
          </li>
        ) : null}
      </ul>
      <div className={s.tools} data-tour="nav-tools">
        <TourButton className={s.tab} />
        <SiteTourButton className={s.tab} />
        <Link href="/search" className={s.icon} aria-label="Search" title="Search (/)">
          <IconSearch size={17} />
        </Link>
        <Link href={`/report?from=${encodeURIComponent(pathname)}`} className={s.icon} aria-label="Report a problem" title="Report a problem">
          <IconFlag size={17} />
        </Link>
        <Link href="/settings" className={s.icon} aria-label="Settings" title="Settings">
          <IconSettings size={17} />
        </Link>
        <ThemeToggle className={s.icon} />
        <button type="button" className={s.icon} onClick={shell?.signOut} disabled={shell?.signingOut} aria-label="Sign out" title="Sign out">
          <IconSignOut size={16} />
        </button>
        <span className={s.legal}>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </span>
      </div>
    </nav>
  );
}
