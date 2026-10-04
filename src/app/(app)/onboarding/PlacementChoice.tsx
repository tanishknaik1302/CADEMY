'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import s from './onboarding.module.css';

/**
 * The only setup question: take the placement test now, or not. Either answer finishes setup
 * with the default preferences (they can be changed in Settings). "No" goes straight Home,
 * where the guided tour starts; "Yes" goes to the test, which leads Home and into the tour after.
 */
export function PlacementChoice() {
  const router = useRouter();
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(takeTest: boolean) {
    setError(null);
    setBusy(takeTest ? 'yes' : 'no');
    try {
      await api('/api/v1/me/onboarding/skip', { method: 'POST' });
      router.push(takeTest ? '/placement?first=1' : '/dashboard?tour=1');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className={s.choice}>
      {error ? <Alert>{error}</Alert> : null}
      <div className={s.buttons}>
        <Button variant="primary" onClick={() => void choose(true)} busy={busy === 'yes'} disabled={busy !== null}>
          Yes, take the test
        </Button>
        <Button onClick={() => void choose(false)} busy={busy === 'no'} disabled={busy !== null}>
          No, go to Home
        </Button>
      </div>
    </div>
  );
}
