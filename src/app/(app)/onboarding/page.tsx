import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { requireUser } from '@/server/auth/session';
import { ensureProfile } from '@/server/services/profile';
import { OnboardingForm } from './OnboardingForm';
import { SkipSetup } from './SkipSetup';

export const metadata: Metadata = { title: 'Set up your profile' };

export default async function OnboardingPage() {
  const user = await requireUser('/onboarding');
  const profile = await ensureProfile(user);
  return (
    <>
      <PageHeader
        eyebrow="Setup · 1 of 2"
        title="Set up your profile"
        lede="Your name, units and session length. Skipping keeps the defaults (millimetres, 45-minute sessions); you can change them any time in Settings."
        actions={<SkipSetup />}
      />
      <PageBody narrow>
        <OnboardingForm
          initial={{
            displayName: profile.displayName,
            units: profile.units,
            sessionMinutes: profile.sessionMinutes,
            dailyPractice: profile.dailyPractice,
          }}
        />
      </PageBody>
    </>
  );
}
