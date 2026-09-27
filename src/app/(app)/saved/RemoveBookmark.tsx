'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconClose } from '@/components/icons';
import { api, errorMessage } from '@/lib/api-client';
import s from '../workshop.module.css';

export function RemoveBookmark({ targetType, targetSlug }: { targetType: string; targetSlug: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api('/api/v1/bookmarks', { method: 'DELETE', json: { targetType, targetSlug } });
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <button type="button" className={s.iconButton} onClick={remove} disabled={busy} aria-label="Remove from saved" title={error ?? 'Remove from saved'}>
      <IconClose size={15} />
    </button>
  );
}
