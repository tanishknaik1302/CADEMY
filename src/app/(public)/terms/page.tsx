import type { Metadata } from 'next';
import Link from 'next/link';
import { contactEmail, siteOwner } from '@/lib/contact';
import { LEGAL_UPDATED } from '@/lib/legal';
import s from '../legal.module.css';

export const metadata: Metadata = { title: 'Terms of Service', description: 'The terms for using CADEMY.' };

export default function TermsPage() {
  const email = contactEmail();
  const owner = siteOwner();
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h1>Terms of Service</h1>
        <p className={s.meta}>Last updated {LEGAL_UPDATED}</p>
        <p className={s.summary}>
          CADEMY is a free site for learning mechanical CAD in Onshape, run by {owner}. By creating an account you agree to these terms. Please also read the{' '}
          <Link href="/privacy">Privacy Policy</Link>.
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
        <ul>
          <li>The site is free.</li>
          <li>It may change, be unavailable at times, or close.</li>
          <li>If it is going to close, we will try to give notice on the site so you can download your data first.</li>
        </ul>
      </section>

      <section>
        <h2>Learning content is not engineering advice</h2>
        <ul>
          <li>Projects, values, tolerances and rules of thumb are for learning CAD.</li>
          <li>They are checked carefully, but they are not a substitute for professional engineering judgement, a supplier&apos;s data or the standards that apply to a real product.</li>
          <li>Verify anything before you rely on it to build, sell or load something.</li>
          <li>CADEMY checks only the measurements you type in. It cannot see your Onshape documents, so a passed check is not a guarantee that a model is correct.</li>
          <li>3D models on the site are built from each project&apos;s dimensions to help you picture the part. Your own model in Onshape is the one that counts.</li>
        </ul>
      </section>

      <section>
        <h2>Your content</h2>
        <ul>
          <li>Notes, portfolio entries, screenshots and links you add stay yours.</li>
          <li>You let us store them and show them back to you so the site can work.</li>
          <li>Only upload images you have the right to use, and nothing illegal or harmful.</li>
        </ul>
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
        <ul>
          <li>Onshape is a trademark of PTC Inc.</li>
          <li>This site is independent and is not affiliated with, endorsed by or sponsored by Onshape or PTC.</li>
        </ul>
      </section>

      <section>
        <h2>No warranty</h2>
        <ul>
          <li>The site is provided as it is, without warranties of any kind.</li>
          <li>As far as the law allows, we are not liable for losses arising from using it or relying on its content.</li>
          <li>Nothing in these terms limits rights you have that cannot be limited by law.</li>
        </ul>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <ul>
          <li>If these terms change, the date at the top changes.</li>
          <li>Material changes are announced on the site before they apply.</li>
          <li>
            Questions: {owner}, {email ? <a href={`mailto:${email}`}>{email}</a> : <Link href="/report">Report a problem</Link>}.
          </li>
        </ul>
      </section>
    </article>
  );
}
