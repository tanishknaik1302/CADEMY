import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL_UPDATED } from '@/lib/legal';
import s from '../legal.module.css';

export const metadata: Metadata = { title: 'Cookie Policy', description: 'The one cookie CADEMY sets, the two settings kept in your browser, and why there is no cookie banner.' };

export default function CookiesPage() {
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h1>Cookie Policy</h1>
        <p className={s.meta}>Last updated {LEGAL_UPDATED}</p>
        <ul className={s.summary}>
          <li>One cookie, only to keep you signed in.</li>
          <li>No analytics, advertising or third-party cookies, which is why there is no cookie banner to click through.</li>
        </ul>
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
        <ul>
          <li>It is strictly necessary: without it you could not stay signed in.</li>
          <li>It is set only when you sign in or create an account, and is removed when you sign out.</li>
        </ul>
      </section>

      <section>
        <h2>Two settings kept in your browser</h2>
        <ul>
          <li>
            <code>theme</code>: your light or dark choice, so the site looks the same next time. Removed when you pick &quot;Match device&quot; in Settings.
          </li>
          <li>
            <code>cademy-tutorial-offered</code>: notes that the tutorial was offered on Home, so the offer does not appear again. You can still start the tutorial from the sidebar or Settings.
          </li>
          <li>Both are in your browser&apos;s local storage: they are not cookies and are never sent to the site.</li>
          <li>They stay on that device until you clear the site&apos;s data in your browser.</li>
        </ul>
      </section>

      <section>
        <h2>What we do not use</h2>
        <ul>
          <li>No analytics, advertising, social media or tracking cookies, and no other storage in your browser.</li>
          <li>Fonts and images are served from this site, so no third party sees your visit.</li>
        </ul>
      </section>

      <section>
        <h2>Controlling cookies</h2>
        <ul>
          <li>You can delete or block cookies in your browser settings.</li>
          <li>If you block this one, you will not be able to sign in.</li>
        </ul>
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
