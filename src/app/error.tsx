'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import s from './status.module.css';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className={s.page}>
      <div className={s.box}>
        <span className={s.code}>Error</span>
        <h1>Something failed to load</h1>
        <p>Your saved work is not affected. Try again; if it keeps happening, the database may be unreachable.</p>
        {error.digest ? <p className={s.digest}>Reference: {error.digest}</p> : null}
        <div className="row" style={{ gap: 16 }}>
          <button type="button" className={`${s.retry} drafted drafted-fill`} onClick={reset}>
            Try again
          </button>
          <Link href="/dashboard">Dashboard</Link>
        </div>
      </div>
    </main>
  );
}
