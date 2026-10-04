'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { authClient } from '@/lib/auth-client';
import { ONSHAPE_DOCUMENTS_URL } from '@/lib/onshape-url';
import { IconAdmin, IconClose, IconCurriculum, IconDashboard, IconExternal, IconFlag, IconMenu, IconPortfolio, IconPractice, IconSearch, IconSettings, IconSignOut, IconSkills } from '../icons';
import { Wordmark } from './Logo';
import { NAV_SECTIONS, sectionFor, type NavSection } from './nav';
import { SectionTabs } from './SectionTabs';
import { ShellContext } from './shell-context';
import { SiteTourButton, TourButton, TourProvider } from '../tour/Tour';
import { ThemeToggle } from './ThemeToggle';
import s from './shell.module.css';

const ICONS: Record<NavSection['id'], (p: { size?: number }) => ReactNode> = {
  home: IconDashboard,
  learn: IconCurriculum,
  practice: IconPractice,
  progress: IconSkills,
  work: IconPortfolio,
};

export function AppShell({ children, userName, isAdmin }: { children: ReactNode; userName: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  // Home's full view: the 3D space covers the window and its floating tabs replace the sidebar
  const [immersive, setImmersive] = useState(false);
  const current = sectionFor(pathname);
  const onTabRoot = Boolean(current?.tabs?.some((t) => t.href === pathname));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable || target.tagName === 'SELECT');
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        router.push('/search');
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);

  async function signOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      router.push('/sign-in');
      router.refresh();
    }
  }

  const close = () => setOpen(false);
  const shellApi = useMemo(() => ({ setImmersive, userName, isAdmin, signOut: () => void signOut(), signingOut }), [userName, isAdmin, signingOut]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ShellContext.Provider value={shellApi}>
    <TourProvider setMenuOpen={setOpen}>
    <div className={s.shell} data-immersive={immersive || undefined}>
      <header className={s.mobileBar}>
        <Link href="/dashboard" aria-label="Home" onClick={close}>
          <Wordmark size={34} />
        </Link>
        <button type="button" className={s.menuButton} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="app-nav" aria-label={open ? 'Close navigation' : 'Open navigation'}>
          {open ? <IconClose /> : <IconMenu />}
        </button>
      </header>

      {immersive ? null : (
      <nav id="app-nav" className={s.sidebar} data-open={open} aria-label="Main">
        <Link href="/dashboard" className={s.brand} onClick={close}>
          <Wordmark />
        </Link>
        <ul className={s.primary} data-tour="nav">
          {NAV_SECTIONS.map((n) => {
            const Icon = ICONS[n.id];
            const active = current?.id === n.id;
            return (
              <li key={n.id} data-tour={`nav-${n.id}`}>
                <Link href={n.href} className={s.navItem} aria-current={active ? 'page' : undefined} onClick={close}>
                  <Icon size={18} />
                  <span>{n.label}</span>
                </Link>
              </li>
            );
          })}
          {/* Onshape itself, one click away: every project is modelled there, in another tab */}
          <li data-tour="nav-onshape">
            <a href={ONSHAPE_DOCUMENTS_URL} target="_blank" rel="noopener noreferrer" className={s.navItem} onClick={close}>
              <IconExternal size={18} />
              <span>Open Onshape</span>
              <span className="visually-hidden">(opens in a new tab)</span>
            </a>
          </li>
        </ul>
        <div className={s.navFoot}>
          <ul data-tour="nav-tools">
            <li>
              <Link href="/search" className={s.navItem} aria-current={pathname === '/search' ? 'page' : undefined} onClick={close}>
                <IconSearch size={17} />
                <span>Search</span>
                <kbd className={s.hotkey}>/</kbd>
              </Link>
            </li>
            <li>
              <Link href={`/report?from=${encodeURIComponent(pathname)}`} className={s.navItem} aria-current={pathname === '/report' ? 'page' : undefined} onClick={close}>
                <IconFlag size={17} />
                <span>Report a problem</span>
              </Link>
            </li>
            <li>
              <Link href="/settings" className={s.navItem} aria-current={pathname.startsWith('/settings') ? 'page' : undefined} onClick={close}>
                <IconSettings size={17} />
                <span>Settings</span>
              </Link>
            </li>
            <li>
              <TourButton className={s.navItem} onStart={close} />
            </li>
            <li>
              <SiteTourButton className={s.navItem} onStart={close} />
            </li>
            {isAdmin ? (
              <li>
                <Link href="/admin" className={s.navItem} aria-current={pathname.startsWith('/admin') ? 'page' : undefined} onClick={close}>
                  <IconAdmin size={17} />
                  <span>Admin</span>
                </Link>
              </li>
            ) : null}
          </ul>
          <div className={s.user}>
            <span className={s.userName} title={userName}>
              {userName}
            </span>
            <ThemeToggle className={s.iconButton} />
            <button type="button" className={s.iconButton} onClick={signOut} disabled={signingOut} aria-label="Sign out" title="Sign out">
              <IconSignOut size={16} />
            </button>
          </div>
          <p className={s.legal}>
            <Link href="/privacy" onClick={close}>
              Privacy Policy
            </Link>
            <Link href="/terms" onClick={close}>
              Terms of Service
            </Link>
          </p>
        </div>
      </nav>
      )}
      {open ? <div className={s.scrim} onClick={close} aria-hidden="true" /> : null}

      <main id="main" className={s.main} tabIndex={-1}>
        {onTabRoot && current ? (
          <div className={s.tabsRow}>
            <SectionTabs section={current.id} />
          </div>
        ) : null}
        <div key={pathname} className={s.page}>
          {children}
        </div>
      </main>
    </div>
    </TourProvider>
    </ShellContext.Provider>
  );
}
