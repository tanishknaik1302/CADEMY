'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import s from '../auth.module.css';

export function SignInForm({ next, expired, reset, passwordReset }: { next: string; expired: boolean; reset: boolean; passwordReset: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: authError } = await authClient.signIn.email({ email: email.trim(), password });
      if (authError) {
        setError(authError.status === 429 ? 'Too many attempts. Wait a minute and try again.' : 'Email or password is incorrect.');
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.fields} onSubmit={submit} noValidate>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className={s.title}>Sign in</h1>
        <p className={s.sub}>Pick up exactly where you left off.</p>
      </div>
      {expired ? <Alert tone="info">Your session ended. Sign in again to continue.</Alert> : null}
      {reset ? <Alert tone="ok">Password updated. Sign in with your new password.</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}
      <Field label="Email" htmlFor="email">
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password" htmlFor="password" hint={passwordReset ? <Link href="/forgot-password">Forgot your password?</Link> : undefined}>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" variant="primary" block busy={busy} disabled={!email || !password}>
        Sign in
      </Button>
      <p className={s.alt}>
        New here? <Link href={`/sign-up${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`}>Create an account</Link>
      </p>
    </form>
  );
}
