'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';

/** Finishes setup with the defaults and goes straight to the dashboard. */
export function SkipSetup() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function skip() {
    setError(null);
    setBusy(true);
    try {
      await api('/api/v1/me/onboarding/skip', { method: 'POST' });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 6, alignItems: 'flex-end' }}>
      <Button onClick={() => void skip()} busy={busy}>
        Skip setup
      </Button>
      {error ? (
        <span role="alert" style={{ color: 'var(--bad)', fontSize: 13 }}>
          {error}
        </span>
      ) : null}
    </div>
  );
}
