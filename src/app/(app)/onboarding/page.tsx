import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth/session';
import { ensureProfile } from '@/server/services/profile';
import { PlacementChoice } from './PlacementChoice';
import s from './onboarding.module.css';
import { PointList } from '@/components/PointList';

export const metadata: Metadata = { title: 'Welcome' };

export default async function OnboardingPage() {
  const user = await requireUser('/onboarding');
  const profile = await ensureProfile(user);
  // setup is asked once: an account that has answered goes Home
  if (profile.onboardedAt) redirect('/dashboard');
  const firstName = profile.displayName.split(' ')[0] || 'there';
  return (
    <div className={s.wrap}>
      <section className={s.card} aria-labelledby="welcome-h">
        <h1 id="welcome-h">Welcome, {firstName}!</h1>
        <p className={s.question}>Do you want to take the placement test?</p>
        <PointList
          className={s.explain}
          text="It is 25 questions and takes about 15 minutes. It finds the right level for you, so you can skip what you already know. If you are new to CAD, choose No and start at the beginning."
        />
        <PlacementChoice />
        <p className={s.note}>Your name, units and other preferences can be changed any time in Settings.</p>
      </section>
    </div>
  );
}
