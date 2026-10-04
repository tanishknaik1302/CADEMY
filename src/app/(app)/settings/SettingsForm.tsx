'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel, Segmented, Why } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { PointList } from '@/components/PointList';

interface Values {
  displayName: string;
  units: 'metric' | 'imperial';
  sessionMinutes: number;
  dailyPractice: boolean;
  remindUnfinished: boolean;
  remindReview: boolean;
}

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
      await api('/api/v1/me', { method: 'PATCH', json: { ...v, displayName: v.displayName.trim() } });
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
          <PointList className="faint" style={{ fontSize: 14 }} text="Imperial converts drawings and dimension tables to inches. Measurements you report are always entered in millimetres." />
          <Why label="Why millimetres for measurements?">
            Every project is designed in millimetres and its Onshape document is set to millimetres, so the values Onshape&apos;s Measure and Mass properties tools show you match the drawing
            exactly. Converting them by hand would only add rounding.
          </Why>
        </div>
      </Panel>

      <Panel title="Pace and dashboard">
        <div className="stack">
          <Field label="Typical session (minutes)" htmlFor="session" hint="Recommendations prefer projects that fit in one session.">
            <input id="session" type="number" min={10} max={480} step={5} value={v.sessionMinutes} onChange={(e) => set('sessionMinutes', Math.max(10, Math.min(480, Number(e.target.value || 45))))} />
          </Field>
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
          <p className="faint" style={{ fontSize: 13 }}>CADEMY does not send reminder emails. These settings only change what the dashboard shows.</p>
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
