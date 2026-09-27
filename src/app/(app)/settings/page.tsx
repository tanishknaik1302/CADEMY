import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { requireUser } from '@/server/auth/session';
import { ensureProfile } from '@/server/services/profile';
import { AccountSection } from './AccountSection';
import { SettingsForm } from './SettingsForm';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const user = await requireUser('/settings');
  const profile = await ensureProfile(user);
  return (
    <>
      <PageHeader eyebrow={<span>Account</span>} title="Settings" lede={`Signed in as ${user.email}.`} />
      <PageBody narrow>
        <SettingsForm
          initial={{
            displayName: profile.displayName,
            experienceLevel: profile.experienceLevel,
            cadExperience: profile.cadExperience,
            onshapeExperience: profile.onshapeExperience,
            goals: profile.goals,
            units: profile.units,
            weeklyTargetMinutes: profile.weeklyTargetMinutes,
            sessionMinutes: profile.sessionMinutes,
            dailyPractice: profile.dailyPractice,
            remindUnfinished: profile.remindUnfinished,
            remindReview: profile.remindReview,
          }}
        />
        <AccountSection email={user.email} />
      </PageBody>
    </>
  );
}
