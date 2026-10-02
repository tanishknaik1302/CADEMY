import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL_UPDATED } from '@/lib/legal';
import s from '../legal.module.css';

export const metadata: Metadata = { title: 'Cookie Policy', description: 'The one cookie CAD Academy sets, and why there is no cookie banner.' };

export default function CookiesPage() {
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h1>Cookie Policy</h1>
        <p className={s.meta}>Last updated {LEGAL_UPDATED}</p>
        <p className={s.summary}>One cookie, only to keep you signed in. No analytics, advertising or third-party cookies, which is why there is no cookie banner to click through.</p>
      </header>

      <section>
        <h2>The cookie we set</h2>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Purpose</th>
                <th>Lasts</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>better-auth.session_token</td>
                <td>Keeps you signed in. It holds a random token, nothing about you, and is only sent to this site. On the live site the name starts with __Secure-.</td>
                <td>30 days, or until you sign out</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>It is strictly necessary: without it you could not stay signed in. It is set only when you sign in or create an account, and is removed when you sign out.</p>
      </section>

      <section>
        <h2>What we do not use</h2>
        <p>No analytics, advertising, social media or tracking cookies, and no similar storage in your browser. Fonts and images are served from this site, so no third party sees your visit.</p>
      </section>

      <section>
        <h2>Controlling cookies</h2>
        <p>You can delete or block cookies in your browser settings. If you block this one, you will not be able to sign in.</p>
      </section>

      <section>
        <h2>More</h2>
        <p>
          How we handle your data is described in the <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>
    </article>
  );
}
