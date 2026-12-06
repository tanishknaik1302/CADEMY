import type { Metadata } from 'next';
import Link from 'next/link';
import { contactEmail, siteOwner } from '@/lib/contact';
import { LEGAL_UPDATED } from '@/lib/legal';
import s from '../legal.module.css';

export const metadata: Metadata = { title: 'Privacy Policy', description: 'What CADEMY stores about you, why, who can see it, and how to get it or delete it.' };

export default function PrivacyPage() {
  const email = contactEmail();
  const owner = siteOwner();
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h1>Privacy Policy</h1>
        <p className={s.meta}>Last updated {LEGAL_UPDATED}</p>
        <ul className={s.summary}>
          <li>We store your account and your learning progress so the site works, nothing else.</li>
          <li>No analytics, no advertising, no tracking, and nothing is sold or shared for marketing.</li>
          <li>You can download or delete everything at any time.</li>
        </ul>
      </header>

      <section>
        <h2>Who runs this site</h2>
        <ul>
          <li>CADEMY is an independent learning site, not affiliated with Onshape or PTC.</li>
          <li>
            It is run by <strong>{owner}</strong>, who is responsible for your data and can be reached {email ? 'at ' : 'through '}
            {email ? <a href={`mailto:${email}`}>{email}</a> : <Link href="/report">Report a problem</Link>}.
          </li>
        </ul>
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
            <strong>Settings:</strong> display name, units, typical session length, which items you want on your dashboard, and whether you have finished setup and been offered the tutorial (so it is
            offered only once).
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
        <ul>
          <li>We ask only for what the site uses.</li>
          <li>To stop abuse, the site counts requests per account, or per network address for sign-in attempts and signed-out requests.</li>
          <li>Each counter holds only that key, a number and a time, restarts after at most an hour, and is not linked to your learning records.</li>
        </ul>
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
        <ul>
          <li>To provide the service you sign up for: keeping you signed in, saving your progress, recommending what to do next and showing your history.</li>
          <li>Rate limiting and sign-in records are kept to protect accounts and the site from abuse.</li>
        </ul>
      </section>

      <section>
        <h2>Who can see it</h2>
        <ul>
          <li>You, when signed in.</li>
          <li>
            The site administrator can see a list of accounts with each email address, name, join date, last sign-in, number of sign-ins, number of projects completed and whether setup was finished.
            The administrator also reads problem reports you send, with your email so they can follow up, but does not see your notes, answers or portfolio through the site.
          </li>
          <li>
            The administrator also sees site-wide totals worked out from everyone&apos;s activity, such as sign-ups and active learners per day, projects started and completed, average quiz scores and
            placement results by level. These are counts and averages; they do not name anyone.
          </li>
          <li>
            The companies that host the site and its database store the data on our behalf, and, if password reset by email is switched on, an email delivery service receives your address to send the
            reset code. They may not use it for anything else.
          </li>
          <li>Anyone else only if the law requires it.</li>
        </ul>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <ul>
          <li>For as long as you have an account.</li>
          <li>Deleting your account removes everything listed above from the live database straight away.</li>
          <li>Copies in the hosting provider&apos;s backups expire on their normal schedule.</li>
          <li>Sessions end after 30 days, and password reset codes after 10 minutes.</li>
        </ul>
      </section>

      <section>
        <h2>Your choices and rights</h2>
        <ul>
          <li>
            <strong>Get a copy:</strong> Settings → Your data → Download my data. It is a JSON file of your account, settings, learning records, activity, notes, bookmarks and portfolio entries;
            screenshots are listed by caption and id, and you can save the images themselves from your portfolio.
          </li>
          <li>
            <strong>Correct it:</strong> change your name, units and preferences in Settings.
          </li>
          <li>
            <strong>Delete it:</strong> Settings → Delete account. It takes effect immediately and cannot be undone.
          </li>
          <li>
            For anything else, such as objecting to a use of your data, contact {owner} {email ? 'at ' : 'through '}
            {email ? <a href={`mailto:${email}`}>{email}</a> : <Link href="/report">Report a problem</Link>}. Depending on where you live, you can also complain to your data protection authority.
          </li>
        </ul>
      </section>

      <section>
        <h2>Cookies</h2>
        <ul>
          <li>The site uses a single cookie that keeps you signed in.</li>
          <li>One small setting stays in your browser only: your light or dark choice.</li>
          <li>
            Details are in the <Link href="/cookies">Cookie Policy</Link>.
          </li>
        </ul>
      </section>

      <section>
        <h2>Age</h2>
        <ul>
          <li>You must be at least 13 to create an account.</li>
          <li>If you are under the age where you can consent to this yourself in your country, ask a parent or guardian first.</li>
        </ul>
      </section>

      <section>
        <h2>Changes</h2>
        <ul>
          <li>If this policy changes, the date at the top changes too.</li>
          <li>If a change affects what we store or who sees it, we will say so on the site before it applies.</li>
        </ul>
      </section>
    </article>
  );
}
