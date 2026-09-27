import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { requireUser } from '@/server/auth/session';
import { ensureProfile } from '@/server/services/profile';
import { OnboardingForm } from './OnboardingForm';

export const metadata: Metadata = { title: 'Set up your profile' };

export default async function OnboardingPage() {
  const user = await requireUser('/onboarding');
  const profile = await ensureProfile(user);
  return (
    <>
      <PageHeader eyebrow="Setup · 1 of 2" title="Set up your profile" lede="A few questions. They set your units and session length, and decide whether you start at P-001 or with the placement test. Nothing here is shared." />
      <PageBody narrow>
        <OnboardingForm
          initial={{
            displayName: profile.displayName,
            experienceLevel: profile.experienceLevel,
            cadExperience: profile.cadExperience,
            onshapeExperience: profile.onshapeExperience,
            interests: profile.interests,
            goals: profile.goals,
            units: profile.units,
            weeklyTargetMinutes: profile.weeklyTargetMinutes,
            sessionMinutes: profile.sessionMinutes,
            dailyPractice: profile.dailyPractice,
          }}
        />
      </PageBody>
    </>
  );
}
