import Link from 'next/link';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/shell/Logo';
import { ThemeToggle } from '@/components/shell/ThemeToggle';
import { ButtonLink } from '@/components/ui';
import { getCurrentUser } from '@/server/auth/session';
import s from './public.module.css';

async function signedIn() {
  try {
    return Boolean(await getCurrentUser());
  } catch {
    // Public pages still render when the database is unreachable.
    return false;
  }
}

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const authed = await signedIn();
  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link href="/" className={s.brand} aria-label="CADEMY home">
          <Wordmark />
        </Link>
        <nav className={s.topNav} aria-label="Site">
          <ThemeToggle className={s.themeButton} />
          <Link href="/curriculum" className={`${s.navLink} ${s.wideOnly}`}>
            Curriculum
          </Link>
          {authed ? (
            <ButtonLink href="/dashboard" variant="primary" size="sm">
              Open dashboard
            </ButtonLink>
          ) : (
            <>
              <Link href="/sign-in" className={s.navLink}>
                Sign in
              </Link>
              <ButtonLink href="/sign-up" variant="primary" size="sm">
                Create account
              </ButtonLink>
            </>
          )}
        </nav>
      </header>
      <main id="main" className={s.main}>
        {children}
      </main>
      <footer className={s.footer}>
        <span>Independent learning platform. Not affiliated with, or endorsed by, Onshape or PTC. Onshape is a trademark of PTC Inc.</span>
        <span className="row" style={{ gap: 14 }}>
          <Link href="/curriculum">Curriculum</Link>
          <Link href="/sign-in">Sign in</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/cookies">Cookies</Link>
        </span>
      </footer>
    </div>
  );
}
