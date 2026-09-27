'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import s from '../auth.module.css';

export function ForgotForm({ devMode }: { devMode: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: authError } = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: '/reset-password' });
      if (authError && authError.status === 429) {
        setError('Too many reset requests. Try again in an hour.');
        return;
      }
      setSent(true);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="stack">
        <h1 className={s.title}>Check your email</h1>
        <p className={s.sub}>If an account exists for {email.trim()}, a reset link is on its way. It expires in one hour.</p>
        {devMode ? <Alert tone="info">Development mode: no email provider is configured, so the link was printed to the server console.</Alert> : null}
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    );
  }

  return (
    <form className={s.fields} onSubmit={submit} noValidate>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className={s.title}>Reset your password</h1>
        <p className={s.sub}>Enter your account email and we will send a reset link.</p>
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <Field label="Email" htmlFor="email">
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Button type="submit" variant="primary" block busy={busy} disabled={!email}>
        Send reset link
      </Button>
      <p className={s.alt}>
        <Link href="/sign-in">Back to sign in</Link>
      </p>
    </form>
  );
}
