'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import s from '../auth.module.css';

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) return setError('Use at least 10 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      const { error: authError } = await authClient.resetPassword({ newPassword: password, token });
      if (authError) {
        setError('This reset link is no longer valid. Request a new one.');
        return;
      }
      router.push('/sign-in?reset=1');
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.fields} onSubmit={submit} noValidate>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className={s.title}>Choose a new password</h1>
        <p className={s.sub}>All other sessions will be signed out.</p>
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <Field label="New password" htmlFor="password" hint="At least 10 characters.">
        <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label="Confirm password" htmlFor="confirm">
        <input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <Button type="submit" variant="primary" block busy={busy}>
        Update password
      </Button>
    </form>
  );
}
