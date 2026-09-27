'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api-client';
import { IconBookmark } from '../icons';
import { Button } from '../ui';

export function BookmarkButton({ targetType, targetSlug, initial, size = 'md' }: { targetType: 'project' | 'lesson' | 'skill'; targetSlug: string; initial: boolean; size?: 'md' | 'sm' }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    const next = !saved;
    setSaved(next);
    try {
      await api('/api/v1/bookmarks', { method: next ? 'POST' : 'DELETE', json: { targetType, targetSlug } });
    } catch (e) {
      setSaved(!next);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size={size} onClick={toggle} disabled={busy} aria-pressed={saved} title={error ?? undefined}>
        <IconBookmark size={15} filled={saved} />
        {saved ? 'Saved' : 'Save'}
      </Button>
      {error ? (
        <span role="alert" className="visually-hidden">
          {error}
        </span>
      ) : null}
    </>
  );
}
