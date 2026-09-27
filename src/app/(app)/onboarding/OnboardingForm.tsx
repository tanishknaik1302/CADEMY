'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel, Segmented } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import s from './onboarding.module.css';

type Exp = 'none' | 'some' | 'regular' | 'professional';

export interface OnboardingValues {
  displayName: string;
  experienceLevel: Exp;
  cadExperience: Exp;
  onshapeExperience: Exp;
  interests: string[];
  goals: string;
  units: 'metric' | 'imperial';
  weeklyTargetMinutes: number;
  sessionMinutes: number;
  dailyPractice: boolean;
}

const EXP_OPTIONS: { value: Exp; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'some', label: 'A little' },
  { value: 'regular', label: 'Regular user' },
  { value: 'professional', label: 'Professional' },
];

const INTERESTS = ['3D printing', 'Robotics', 'Mechanisms', 'Product design', 'Machining', 'Sheet metal', 'Surface modeling', 'Engineering drawings', 'Automotive', 'Aerospace', 'Furniture and woodwork', 'Electronics enclosures'];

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
      await api('/api/v1/me/onboarding', { method: 'POST', json: { ...v, displayName: v.displayName.trim(), goals: v.goals.trim() } });
      router.push(then === 'placement' ? '/placement' : '/dashboard');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const beginner = v.cadExperience === 'none' && v.onshapeExperience === 'none';

  return (
    <form
      className="stack"
      style={{ gap: 18 }}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void save(beginner ? 'start' : 'placement');
      }}
    >
      {error ? <Alert>{error}</Alert> : null}
      <Panel title="You">
        <div className="stack">
          <Field label="Display name" htmlFor="displayName">
            <input id="displayName" type="text" maxLength={60} value={v.displayName} onChange={(e) => set('displayName', e.target.value)} />
          </Field>
          <div className="stack" style={{ gap: 6 }}>
            <span className={s.q}>General engineering or design experience</span>
            <Segmented label="General experience" value={v.experienceLevel} options={EXP_OPTIONS} onChange={(x) => set('experienceLevel', x)} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className={s.q}>Any CAD software (SolidWorks, Fusion, Inventor, FreeCAD…)</span>
            <Segmented label="CAD experience" value={v.cadExperience} options={EXP_OPTIONS} onChange={(x) => set('cadExperience', x)} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className={s.q}>Onshape specifically</span>
            <Segmented label="Onshape experience" value={v.onshapeExperience} options={EXP_OPTIONS} onChange={(x) => set('onshapeExperience', x)} />
          </div>
        </div>
      </Panel>

      <Panel title="Interests and goals" meta="optional">
        <div className="stack">
          <fieldset className={s.chips}>
            <legend className="visually-hidden">Engineering interests</legend>
            {INTERESTS.map((interest) => {
              const on = v.interests.includes(interest);
              return (
                <label key={interest} className={s.chip} data-on={on}>
                  <input type="checkbox" checked={on} onChange={() => set('interests', on ? v.interests.filter((x) => x !== interest) : [...v.interests, interest])} />
                  {interest}
                </label>
              );
            })}
          </fieldset>
          <Field label="What do you want to be able to do?" htmlFor="goals" hint="For example: design parts for my robotics team, or model products for 3D printing.">
            <textarea id="goals" maxLength={600} rows={3} value={v.goals} onChange={(e) => set('goals', e.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel title="Units and pace">
        <div className="stack">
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
          <div className="grid-2">
            <Field label="Weekly target (hours)" htmlFor="weekly">
              <input id="weekly" type="number" min={0} max={40} step={0.5} value={v.weeklyTargetMinutes / 60} onChange={(e) => set('weeklyTargetMinutes', Math.round(Number(e.target.value || 0) * 60))} />
            </Field>
            <Field label="Typical session (minutes)" htmlFor="session" hint="Recommendations prefer projects that fit.">
              <input id="session" type="number" min={10} max={480} step={5} value={v.sessionMinutes} onChange={(e) => set('sessionMinutes', Math.max(10, Number(e.target.value || 45)))} />
            </Field>
          </div>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={v.dailyPractice} onChange={(e) => set('dailyPractice', e.target.checked)} />
            Show a daily practice plan on my dashboard
          </label>
        </div>
      </Panel>

      <div className={s.actions}>
        {beginner ? (
          <>
            <Button type="submit" variant="primary" busy={busy}>
              Save and start with P-001
            </Button>
            <Button onClick={() => void save('placement')} disabled={busy}>
              Take the placement test instead
            </Button>
          </>
        ) : (
          <>
            <Button type="submit" variant="primary" busy={busy}>
              Save and take the placement test
            </Button>
            <Button onClick={() => void save('start')} disabled={busy}>
              Skip it and start from Level 1
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
