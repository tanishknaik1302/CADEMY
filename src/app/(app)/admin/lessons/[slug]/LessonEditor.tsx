'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel } from '@/components/ui';
import { ApiClientError, api, errorMessage } from '@/lib/api-client';
import s from '../../admin.module.css';

interface LessonDraft {
  title: string;
  summary: string;
  estimatedMinutes: number;
  content: {
    explanation: string;
    why: string;
    whenToUse: string;
    whenNotToUse: string;
    commonMistakes: string[];
    miniExercise: string;
    guidedExample: string[];
    advancedApplication: string;
    onshapeLocation: string;
  };
}

const TEXT_FIELDS: { key: Exclude<keyof LessonDraft['content'], 'commonMistakes' | 'guidedExample'>; label: string; rows: number }[] = [
  { key: 'onshapeLocation', label: 'Where in Onshape', rows: 2 },
  { key: 'explanation', label: 'What it is', rows: 5 },
  { key: 'why', label: 'Why it matters', rows: 3 },
  { key: 'whenToUse', label: 'When to use it', rows: 3 },
  { key: 'whenNotToUse', label: 'When not to use it', rows: 3 },
  { key: 'miniExercise', label: 'Mini exercise', rows: 3 },
  { key: 'advancedApplication', label: 'Advanced application', rows: 3 },
];

const toLines = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

export function LessonEditor({ slug, initial }: { slug: string; initial: LessonDraft }) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [example, setExample] = useState(initial.content.guidedExample.join('\n'));
  const [mistakes, setMistakes] = useState(initial.content.commonMistakes.join('\n'));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string; issues?: string[] } | null>(null);
  const setContent = (k: keyof LessonDraft['content'], v: string | string[]) => setD((prev) => ({ ...prev, content: { ...prev.content, [k]: v } }));

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await api(`/api/v1/admin/lessons/${slug}`, { method: 'PUT', json: { ...d, content: { ...d.content, guidedExample: toLines(example), commonMistakes: toLines(mistakes) } } });
      setStatus({ tone: 'ok', text: 'Saved.' });
      router.refresh();
    } catch (err) {
      const issues = err instanceof ApiClientError && Array.isArray(err.details) ? (err.details as { path: string; message: string }[]).map((x) => `${x.path}: ${x.message}`) : undefined;
      setStatus({ tone: 'error', text: errorMessage(err), issues });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.editor} onSubmit={save} noValidate>
      <Panel title="Lesson">
        <div className="stack">
          <Field label="Title" htmlFor="l-title">
            <input id="l-title" type="text" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
          </Field>
          <Field label="Summary" htmlFor="l-summary">
            <textarea id="l-summary" rows={2} value={d.summary} onChange={(e) => setD({ ...d, summary: e.target.value })} />
          </Field>
          <Field label="Minutes" htmlFor="l-min">
            <input id="l-min" type="number" min={1} max={120} value={d.estimatedMinutes} onChange={(e) => setD({ ...d, estimatedMinutes: Number(e.target.value) })} />
          </Field>
        </div>
      </Panel>
      <Panel title="Content" meta="**bold**, [[Key]] and {{skill:slug}} markup">
        <div className="stack">
          {TEXT_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} htmlFor={`l-${f.key}`}>
              <textarea id={`l-${f.key}`} rows={f.rows} value={d.content[f.key]} onChange={(e) => setContent(f.key, e.target.value)} />
            </Field>
          ))}
          <Field label="Guided example" htmlFor="l-example" hint="One step per line.">
            <textarea id="l-example" rows={6} value={example} onChange={(e) => setExample(e.target.value)} />
          </Field>
          <Field label="Common mistakes" htmlFor="l-mistakes" hint="One per line.">
            <textarea id="l-mistakes" rows={4} value={mistakes} onChange={(e) => setMistakes(e.target.value)} />
          </Field>
        </div>
      </Panel>
      <div className={s.sticky}>
        <Button type="submit" variant="primary" busy={busy}>
          Save lesson
        </Button>
        {status ? (
          <div style={{ flex: 1, minWidth: 240 }}>
            <Alert tone={status.tone}>
              <div>
                {status.text}
                {status.issues?.length ? (
                  <ul className={s.issueList}>
                    {status.issues.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </Alert>
          </div>
        ) : null}
      </div>
    </form>
  );
}
