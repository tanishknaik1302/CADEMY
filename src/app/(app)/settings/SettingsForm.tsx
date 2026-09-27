'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel, Segmented } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';

type Exp = 'none' | 'some' | 'regular' | 'professional';

interface Values {
  displayName: string;
  experienceLevel: Exp;
  cadExperience: Exp;
  onshapeExperience: Exp;
  goals: string;
  units: 'metric' | 'imperial';
  weeklyTargetMinutes: number;
  sessionMinutes: number;
  dailyPractice: boolean;
  remindUnfinished: boolean;
  remindReview: boolean;
}

const EXP: { value: Exp; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'some', label: 'A little' },
  { value: 'regular', label: 'Regular' },
  { value: 'professional', label: 'Professional' },
];

export function SettingsForm({ initial }: { initial: Values }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Values>(k: K, value: Values[K]) => {
    setV((prev) => ({ ...prev, [k]: value }));
    setStatus(null);
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!v.displayName.trim()) {
      setStatus({ tone: 'error', text: 'Add a display name.' });
      return;
    }
    setBusy(true);
    try {
      await api('/api/v1/me', { method: 'PATCH', json: { ...v, displayName: v.displayName.trim(), goals: v.goals.trim() } });
      setStatus({ tone: 'ok', text: 'Settings saved.' });
      router.refresh();
    } catch (err) {
      setStatus({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" style={{ gap: 18 }} onSubmit={save} noValidate>
      <Panel title="Profile">
        <div className="stack">
          <Field label="Display name" htmlFor="displayName">
            <input id="displayName" type="text" maxLength={60} value={v.displayName} onChange={(e) => set('displayName', e.target.value)} />
          </Field>
          <div className="stack" style={{ gap: 6 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Engineering or design experience</span>
            <Segmented label="General experience" value={v.experienceLevel} options={EXP} onChange={(x) => set('experienceLevel', x)} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>CAD experience</span>
            <Segmented label="CAD experience" value={v.cadExperience} options={EXP} onChange={(x) => set('cadExperience', x)} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Onshape experience</span>
            <Segmented label="Onshape experience" value={v.onshapeExperience} options={EXP} onChange={(x) => set('onshapeExperience', x)} />
          </div>
          <Field label="Goals" htmlFor="goals">
            <textarea id="goals" maxLength={600} rows={3} value={v.goals} onChange={(e) => set('goals', e.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel title="Units">
        <div className="stack" style={{ gap: 8 }}>
          <Segmented
            label="Display units"
            value={v.units}
            options={[
              { value: 'metric', label: 'Metric (mm)' },
              { value: 'imperial', label: 'Imperial (in)' },
            ]}
            onChange={(x) => set('units', x)}
          />
          <p className="faint" style={{ fontSize: 13 }}>
            Every project is specified in millimetres. Imperial display converts drawings and dimension tables to inches (three decimals) and keeps the exact metric value beside it in the
            text. Measurements you report are always entered in millimetres, as Onshape shows them in a metric document.
          </p>
        </div>
      </Panel>

      <Panel title="Pace and dashboard">
        <div className="stack">
          <div className="grid-2">
            <Field label="Weekly target (hours)" htmlFor="weekly">
              <input id="weekly" type="number" min={0} max={40} step={0.5} value={v.weeklyTargetMinutes / 60} onChange={(e) => set('weeklyTargetMinutes', Math.max(0, Math.min(2400, Math.round(Number(e.target.value || 0) * 60))))} />
            </Field>
            <Field label="Typical session (minutes)" htmlFor="session" hint="Recommendations prefer projects that fit in one session.">
              <input id="session" type="number" min={10} max={480} step={5} value={v.sessionMinutes} onChange={(e) => set('sessionMinutes', Math.max(10, Math.min(480, Number(e.target.value || 45))))} />
            </Field>
          </div>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={v.dailyPractice} onChange={(e) => set('dailyPractice', e.target.checked)} />
            Daily practice plan on the dashboard and practice page
          </label>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={v.remindUnfinished} onChange={(e) => set('remindUnfinished', e.target.checked)} />
            List other unfinished projects on the dashboard
          </label>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={v.remindReview} onChange={(e) => set('remindReview', e.target.checked)} />
            Show skills due for review on the dashboard
          </label>
          <p className="faint" style={{ fontSize: 13 }}>The academy does not send reminder emails. These settings only change what the dashboard shows.</p>
        </div>
      </Panel>

      {status ? <Alert tone={status.tone}>{status.text}</Alert> : null}
      <div>
        <Button type="submit" variant="primary" busy={busy}>
          Save settings
        </Button>
      </div>
    </form>
  );
}
