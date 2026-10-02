'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import s from './admin.module.css';

const ITEMS = [
  { href: '/admin', label: 'Consistency' },
  { href: '/admin/users', label: 'Accounts' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/projects', label: 'Projects' },
  { href: '/admin/lessons', label: 'Lessons' },
  { href: '/admin/skills', label: 'Skills' },
  { href: '/admin/questions', label: 'Quiz questions' },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className={s.nav} aria-label="Admin">
      <span className={s.navLabel}>Admin</span>
      {ITEMS.map((i) => {
        const active = i.href === '/admin' ? pathname === '/admin' : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? 'page' : undefined}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
