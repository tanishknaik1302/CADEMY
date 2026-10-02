import type { Metadata } from 'next';
import Link from 'next/link';
import { contactEmail, siteOwner } from '@/lib/contact';
import { LEGAL_UPDATED } from '@/lib/legal';
import s from '../legal.module.css';

export const metadata: Metadata = { title: 'Privacy Policy', description: 'What the CAD Academy stores about you, why, who can see it, and how to get it or delete it.' };

export default function PrivacyPage() {
  const email = contactEmail();
  const owner = siteOwner();
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h1>Privacy Policy</h1>
        <p className={s.meta}>Last updated {LEGAL_UPDATED}</p>
        <p className={s.summary}>
          In short: we store your account and your learning progress so the site works, nothing else. No analytics, no advertising, no tracking, and nothing is sold or shared for marketing. You can
          download or delete everything at any time.
        </p>
      </header>

      <section>
        <h2>Who runs this site</h2>
        <p>
          CAD Academy is an independent learning site, not affiliated with Onshape or PTC. It is run by <strong>{owner}</strong>, who is responsible for your data and can be reached at{' '}
          <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </section>

      <section>
        <h2>What we store</h2>
        <ul>
          <li>
            <strong>Your account:</strong> the name and email address you sign up with, and your password, which is stored only as a one-way hash and cannot be read back.
          </li>
          <li>
            <strong>Sign-in sessions:</strong> a random session token, when it was created and when it expires. We do not store your IP address or browser details with it.
          </li>
          <li>
            <strong>Settings:</strong> display name, units, typical session length and which items you want on your dashboard.
          </li>
          <li>
            <strong>Learning records:</strong> the projects you start and complete, steps and checklist items you tick, measurements you enter, hints and solutions you open, quiz and placement
            answers, skill progress and achievements.
          </li>
          <li>
            <strong>Things you add:</strong> notes, bookmarks, Onshape document links you paste, portfolio entries with any screenshots you upload, and problem reports you send.
          </li>
          <li>
            <strong>An activity log:</strong> what you did and when, including when you signed in and when you accepted these terms.
          </li>
        </ul>
        <p>
          We ask only for what the site uses. To stop abuse, the site counts requests per account, or per network address for sign-in attempts and signed-out requests. Each counter holds only
          that key, a number and a time, restarts after at most an hour, and is not linked to your learning records.
        </p>
      </section>

      <section>
        <h2>What we do not do</h2>
        <ul>
          <li>No analytics or tracking scripts, no advertising, no third-party cookies.</li>
          <li>No marketing email. The only email the site can send is a password reset you ask for.</li>
          <li>We never connect to your Onshape account or open your documents; we only keep links you paste.</li>
          <li>We do not sell or rent your data, or share it for anyone else&apos;s marketing.</li>
        </ul>
      </section>

      <section>
        <h2>Why we use it</h2>
        <p>
          To provide the service you sign up for: keeping you signed in, saving your progress, recommending what to do next and showing your history. Rate limiting and sign-in records are kept to
          protect accounts and the site from abuse.
        </p>
      </section>

      <section>
        <h2>Who can see it</h2>
        <ul>
          <li>You, when signed in.</li>
          <li>
            The site administrator can see a list of accounts with each email address, name, join date, last sign-in, number of sign-ins, number of projects completed and whether setup was
            finished. The administrator also reads problem reports you send, with your email so they can follow up, but does not see your notes, answers or portfolio through the site.
          </li>
          <li>
            The companies that host the site and its database store the data on our behalf, and, if password reset by email is switched on, an email delivery service receives your address to
            send the reset link. They may not use it for anything else.
          </li>
          <li>Anyone else only if the law requires it.</li>
        </ul>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          For as long as you have an account. Deleting your account removes everything listed above from the live database straight away; copies in the hosting provider&apos;s backups expire
          on their normal schedule. Sessions end after 30 days, and password reset links after one hour.
        </p>
      </section>

      <section>
        <h2>Your choices and rights</h2>
        <ul>
          <li>
            <strong>Get a copy:</strong> Settings → Your data → Download my data. It is a JSON file of your account, settings, learning records, activity, notes, bookmarks and portfolio
            entries; screenshots are listed by caption and id, and you can save the images themselves from your portfolio.
          </li>
          <li>
            <strong>Correct it:</strong> change your name, units and preferences in Settings.
          </li>
          <li>
            <strong>Delete it:</strong> Settings → Delete account. It takes effect immediately and cannot be undone.
          </li>
          <li>
            For anything else, such as objecting to a use of your data, contact {owner} at <a href={`mailto:${email}`}>{email}</a>. Depending on where you live, you can
            also complain to your data protection authority.
          </li>
        </ul>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          The site uses a single cookie that keeps you signed in. See the <Link href="/cookies">Cookie Policy</Link>.
        </p>
      </section>

      <section>
        <h2>Age</h2>
        <p>You must be at least 13 to create an account. If you are under the age where you can consent to this yourself in your country, ask a parent or guardian first.</p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If this policy changes, the date at the top changes too. If a change affects what we store or who sees it, we will say so on the site before it applies.</p>
      </section>
    </article>
  );
}
