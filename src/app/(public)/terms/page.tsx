import type { Metadata } from 'next';
import Link from 'next/link';
import { contactEmail, siteOwner } from '@/lib/contact';
import { LEGAL_UPDATED } from '@/lib/legal';
import s from '../legal.module.css';

export const metadata: Metadata = { title: 'Terms of Service', description: 'The terms for using CAD Academy.' };

export default function TermsPage() {
  const email = contactEmail();
  const owner = siteOwner();
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h1>Terms of Service</h1>
        <p className={s.meta}>Last updated {LEGAL_UPDATED}</p>
        <p className={s.summary}>
          CAD Academy is a free site for learning mechanical CAD in Onshape, run by {owner}. By creating an account you agree to these terms. Please also read the <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </header>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You must be at least 13 to create an account.</li>
          <li>Use your own email address and keep your password to yourself. You are responsible for what happens under your account.</li>
          <li>You can delete your account at any time in Settings.</li>
        </ul>
      </section>

      <section>
        <h2>The service</h2>
        <p>
          The site is free. It may change, be unavailable at times, or close. If it is going to close, we will try to give notice on the site so you can download your data first.
        </p>
      </section>

      <section>
        <h2>Learning content is not engineering advice</h2>
        <p>
          Projects, values, tolerances and rules of thumb are for learning CAD. They are checked carefully, but they are not a substitute for professional engineering judgement, a supplier&apos;s
          data or the standards that apply to a real product. Verify anything before you rely on it to build, sell or load something.
        </p>
        <p>
          The academy checks only the measurements you type in; it cannot see your Onshape documents, so a passed check is not a guarantee that a model is correct.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          Notes, portfolio entries, screenshots and links you add stay yours. You let us store them and show them back to you so the site can work. Only upload images you have the right to use,
          and nothing illegal or harmful.
        </p>
      </section>

      <section>
        <h2>Fair use</h2>
        <ul>
          <li>Do not try to break, overload or get around the security of the site, or access other people&apos;s accounts.</li>
          <li>Do not scrape or copy the curriculum in bulk to republish it.</li>
          <li>We may suspend or remove accounts that break these rules.</li>
        </ul>
      </section>

      <section>
        <h2>Trademarks</h2>
        <p>Onshape is a trademark of PTC Inc. This site is independent and is not affiliated with, endorsed by or sponsored by Onshape or PTC.</p>
      </section>

      <section>
        <h2>No warranty</h2>
        <p>
          The site is provided as it is, without warranties of any kind. As far as the law allows, we are not liable for losses arising from using it or relying on its content. Nothing in these
          terms limits rights you have that cannot be limited by law.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          If these terms change, the date at the top changes, and material changes are announced on the site before they apply. Questions: {owner}, <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </section>
    </article>
  );
}
