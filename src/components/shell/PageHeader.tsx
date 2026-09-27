import type { ReactNode } from 'react';
import s from './page.module.css';

/** Page header: a mono "drawing path" eyebrow, the title, an optional lede and actions. */
export function PageHeader({ eyebrow, title, lede, actions, children }: { eyebrow?: ReactNode; title: ReactNode; lede?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <header className={s.header}>
      <div className={s.titles}>
        {eyebrow ? <div className={s.eyebrow}>{eyebrow}</div> : null}
        <h1>{title}</h1>
        {lede ? <p className={s.lede}>{lede}</p> : null}
        {children}
      </div>
      {actions ? <div className={s.actions}>{actions}</div> : null}
    </header>
  );
}

export function PageBody({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={narrow ? s.bodyNarrow : s.body}>{children}</div>;
}
