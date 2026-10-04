'use client';

import { useState } from 'react';
import { Alert, Button, Field } from '@/components/ui';
import { ApiClientError, api, errorMessage } from '@/lib/api-client';
import s from '../admin.module.css';

interface Question {
  id: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  skillSlug: string;
  /** 1–5: difficulty for a quiz question, the level it tests for a placement question. */
  difficulty: number;
}

export function QuestionEditor({ question, index, skills, kind = 'quiz' }: { question: Question; index: number; skills: { slug: string; name: string }[]; kind?: 'quiz' | 'placement' }) {
  const [q, setQ] = useState(question);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const { id: _id, difficulty, ...rest } = q;
      const body = kind === 'placement' ? { ...rest, level: difficulty } : { ...rest, difficulty };
      await api(kind === 'placement' ? `/api/v1/admin/placement-questions/${q.id}` : `/api/v1/admin/questions/${q.id}`, { method: 'PUT', json: body });
      setStatus({ tone: 'ok', text: 'Saved.' });
    } catch (e) {
      const details = e instanceof ApiClientError && Array.isArray(e.details) ? ` ${(e.details as { message: string }[]).map((d) => d.message).join(' ')}` : '';
      setStatus({ tone: 'error', text: errorMessage(e) + details });
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className={s.question}>
      <summary>
        <span className="num faint" style={{ fontSize: 12 }}>
          {String(index + 1).padStart(2, '0')}
        </span>
        <span>{q.prompt}</span>
      </summary>
      <div className={`${s.questionBody} stack`}>
        <Field label="Prompt" htmlFor={`q-${q.id}-prompt`}>
          <textarea id={`q-${q.id}-prompt`} rows={2} value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} />
        </Field>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
          <legend style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Choices (select the correct one)</legend>
          {q.choices.map((c, i) => (
            <div key={i} className="row" style={{ flexWrap: 'nowrap' }}>
              <input type="radio" name={`q-${q.id}-answer`} checked={q.answerIndex === i} onChange={() => setQ({ ...q, answerIndex: i })} aria-label={`Choice ${i + 1} is correct`} />
              <input type="text" aria-label={`Choice ${i + 1}`} value={c} onChange={(e) => setQ({ ...q, choices: q.choices.map((x, j) => (j === i ? e.target.value : x)) })} />
            </div>
          ))}
        </fieldset>
        <Field label="Explanation" htmlFor={`q-${q.id}-exp`}>
          <textarea id={`q-${q.id}-exp`} rows={3} value={q.explanation} onChange={(e) => setQ({ ...q, explanation: e.target.value })} />
        </Field>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <select aria-label="Skill" value={q.skillSlug} onChange={(e) => setQ({ ...q, skillSlug: e.target.value })}>
            {skills.map((sk) => (
              <option key={sk.slug} value={sk.slug}>
                {sk.name}
              </option>
            ))}
          </select>
          <select aria-label={kind === 'placement' ? 'Level' : 'Difficulty'} value={q.difficulty} onChange={(e) => setQ({ ...q, difficulty: Number(e.target.value) })} style={{ width: 120 }}>
            {[1, 2, 3, 4, 5].map((d) => (
              <option key={d} value={d}>
                {kind === 'placement' ? 'level' : 'difficulty'} {d}
              </option>
            ))}
          </select>
        </div>
        {status ? <Alert tone={status.tone}>{status.text}</Alert> : null}
        <div>
          <Button size="sm" variant="primary" onClick={save} busy={busy}>
            Save question
          </Button>
        </div>
      </div>
    </details>
  );
}
