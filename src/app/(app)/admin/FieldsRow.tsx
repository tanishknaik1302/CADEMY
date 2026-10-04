'use client';

/** A small editor for a few text fields of one item (a level, module, quiz or achievement), saved with PUT. */
import { useState } from 'react';
import { Button } from '@/components/ui';
import { ApiClientError, api, errorMessage } from '@/lib/api-client';
import s from './admin.module.css';

export interface FieldSpec {
  key: string;
  label: string;
  value: string;
  /** Lines for a text area; omitted for a one-line input. */
  rows?: number;
}

export function FieldsRow({ endpoint, name, fields }: { endpoint: string; name: string; fields: FieldSpec[] }) {
  const initial = Object.fromEntries(fields.map((f) => [f.key, f.value]));
  const [v, setV] = useState<Record<string, string>>(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = fields.some((f) => v[f.key] !== saved[f.key]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      await api(endpoint, { method: 'PUT', json: v });
      setSaved(v);
      setMsg('Saved');
    } catch (e) {
      const details = e instanceof ApiClientError && Array.isArray(e.details) ? ` ${(e.details as { path?: string; message: string }[]).map((d) => (d.path ? `${d.path}: ${d.message}` : d.message)).join(' ')}` : '';
      setMsg(errorMessage(e) + details);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.listRow}>
      <div className={s.listFields}>
        {fields.map((f) => (
          <label key={f.key} className={s.fieldLabel}>
            <span>{f.label}</span>
            {f.rows ? (
              <textarea rows={f.rows} value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} aria-label={`${f.label} of ${name}`} style={{ minHeight: 0 }} />
            ) : (
              <input type="text" value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} aria-label={`${f.label} of ${name}`} />
            )}
          </label>
        ))}
      </div>
      <div className="stack" style={{ gap: 6, alignItems: 'flex-end' }}>
        <Button size="sm" onClick={save} busy={busy} disabled={!dirty}>
          Save
        </Button>
        {msg ? (
          <span style={{ fontSize: 12, maxWidth: 220 }} className="faint" role="status">
            {msg}
          </span>
        ) : null}
      </div>
    </div>
  );
}
