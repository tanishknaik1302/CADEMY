'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel, Segmented } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import s from './onboarding.module.css';

export interface OnboardingValues {
  displayName: string;
  units: 'metric' | 'imperial';
  sessionMinutes: number;
  dailyPractice: boolean;
}

/** Only what the app uses: the name it shows, display units and session length for recommendations. */
export function OnboardingForm({ initial }: { initial: OnboardingValues }) {
  const router = useRouter();
  const [v, setV] = useState<OnboardingValues>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof OnboardingValues>(k: K, value: OnboardingValues[K]) => setV((prev) => ({ ...prev, [k]: value }));

  async function save(then: 'placement' | 'start') {
    setError(null);
    if (!v.displayName.trim()) return setError('Add a display name.');
    setBusy(true);
    try {
      await api('/api/v1/me/onboarding', { method: 'POST', json: { ...v, displayName: v.displayName.trim() } });
      router.push(then === 'placement' ? '/placement' : '/dashboard');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="stack"
      style={{ gap: 18 }}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void save('start');
      }}
    >
      {error ? <Alert>{error}</Alert> : null}
      <Panel title="You">
        <div className="stack">
          <Field label="Display name" htmlFor="displayName" hint="Shown on your dashboard only.">
            <input id="displayName" type="text" maxLength={60} value={v.displayName} onChange={(e) => set('displayName', e.target.value)} />
          </Field>
          <div className="stack" style={{ gap: 6 }}>
            <span className={s.q}>Display units</span>
            <Segmented
              label="Units"
              value={v.units}
              options={[
                { value: 'metric', label: 'Metric (mm)' },
                { value: 'imperial', label: 'Imperial (in)' },
              ]}
              onChange={(x) => set('units', x)}
            />
            <span className="faint" style={{ fontSize: 13 }}>
              Projects are designed in millimetres. Imperial display converts every value and keeps the exact metric value alongside.
            </span>
          </div>
          <Field label="Typical session (minutes)" htmlFor="session" hint="Recommendations prefer projects that fit.">
            <input id="session" type="number" min={10} max={480} step={5} value={v.sessionMinutes} onChange={(e) => set('sessionMinutes', Math.max(10, Number(e.target.value || 45)))} />
          </Field>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={v.dailyPractice} onChange={(e) => set('dailyPractice', e.target.checked)} />
            Show a daily practice plan on my dashboard
          </label>
        </div>
      </Panel>

      <div className={s.actions}>
        <Button type="submit" variant="primary" busy={busy}>
          Save and start with P-001
        </Button>
        <Button onClick={() => void save('placement')} disabled={busy}>
          Save and take the placement test
        </Button>
      </div>
    </form>
  );
}
