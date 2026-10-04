import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ThemeSetting } from '@/components/shell/ThemeToggle';
import { Panel } from '@/components/ui';
import { requireUser } from '@/server/auth/session';
import { ensureProfile } from '@/server/services/profile';
import { AccountSection } from './AccountSection';
import { HelpSection } from './HelpSection';
import { SettingsForm } from './SettingsForm';
import { PointList } from '@/components/PointList';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const user = await requireUser('/settings');
  const profile = await ensureProfile(user);
  return (
    <>
      <PageHeader title="Settings" lede={`Signed in as ${user.email}.`} />
      <PageBody narrow>
        <SettingsForm
          initial={{
            displayName: profile.displayName,
            units: profile.units,
            sessionMinutes: profile.sessionMinutes,
            dailyPractice: profile.dailyPractice,
            remindUnfinished: profile.remindUnfinished,
            remindReview: profile.remindReview,
          }}
        />
        {/* Kept in this browser only (see lib/theme.ts), so it changes at once and needs no Save. */}
        <Panel title="Appearance">
          <div className="stack" style={{ gap: 8 }}>
            <ThemeSetting />
            <PointList className="faint" style={{ fontSize: 14 }} text="Applies straight away and is remembered on this device. The switch next to your name does the same." />
          </div>
        </Panel>
        <HelpSection />
        <AccountSection email={user.email} />
      </PageBody>
    </>
  );
}
