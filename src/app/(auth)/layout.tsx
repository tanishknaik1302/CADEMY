import Link from 'next/link';
import type { ReactNode } from 'react';
import { JetShowcase } from '@/components/model3d/Stage';
import { LogoMark, Wordmark } from '@/components/shell/Logo';
import s from './auth.module.css';

export default function AuthLayout({ children }: { children: ReactNode }) {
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
      <aside className={s.visual} aria-label="The CADEMY jet">
        <JetShowcase
          stageClassName={s.visualStage}
          fallback={<LogoMark size={320} className={s.visualLogo} />}
          caption={
            <ul className={s.visualList}>
              <li>The jet from our logo, modelled with the features you will learn</li>
              <li>A revolved fuselage, extruded wings and fins, joined with booleans</li>
              <li className="faint">Drag to turn it</li>
            </ul>
          }
        />
      </aside>
    </div>
  );
}
