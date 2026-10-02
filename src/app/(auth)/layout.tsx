import Link from 'next/link';
import type { ReactNode } from 'react';
import { DrawingSheet } from '@/components/drawing/DrawingSheet';
import { Wordmark } from '@/components/shell/Logo';
import { projects } from '@/curriculum';
import s from './auth.module.css';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const sample = projects.find((p) => p.slug === 'l-bracket');
  return (
    <div className={s.page}>
      <div className={s.formCol}>
        <Link href="/" className={s.brand}>
          <Wordmark />
        </Link>
        <main id="main" className={s.form}>
          {children}
        </main>
        <p className={s.legal}>
          Independent learning platform. Not affiliated with Onshape or PTC. <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · <Link href="/cookies">Cookies</Link>
        </p>
      </div>
      {sample?.drawing ? (
        <aside className={s.visual} aria-label="Sample project drawing">
          <div className={s.visualLabel}>
            {sample.code} · {sample.title} · Level {sample.level}
          </div>
          <DrawingSheet drawing={sample.drawing} dims={sample.dimensions} units="metric" code={sample.code} title={sample.title} compact />
        </aside>
      ) : null}
    </div>
  );
}
