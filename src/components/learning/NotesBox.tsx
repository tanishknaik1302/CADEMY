'use client';

import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '@/lib/api-client';
import s from './learning.module.css';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Auto-saving note for a project, lesson or skill (saved 800 ms after typing stops). */
export function NotesBox({ targetType, targetSlug, initial, rows = 6 }: { targetType: 'project' | 'lesson' | 'skill'; targetSlug: string; initial: string; rows?: number }) {
  const [body, setBody] = useState(initial);
  const [state, setState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  const last = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function save(text: string) {
    if (text === last.current) return;
    setState('saving');
    try {
      await api('/api/v1/notes', { method: 'PUT', json: { targetType, targetSlug, body: text } });
      last.current = text;
      setState('saved');
      setError(null);
    } catch (e) {
      setState('error');
      setError(errorMessage(e));
    }
  }

  useEffect(() => {
    if (body === last.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(body), 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body]);

  const id = `note-${targetType}-${targetSlug}`;
  return (
    <div className={s.notes}>
      <label htmlFor={id} className="visually-hidden">
        Your notes
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={20000}
        value={body}
        placeholder="What tripped you up? What would you do differently? Notes are private and saved automatically."
        onChange={(e) => setBody(e.target.value)}
        onBlur={() => void save(body)}
      />
      <div className={s.saveState} aria-live="polite">
        {state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : state === 'error' ? error : ''}
      </div>
    </div>
  );
}
