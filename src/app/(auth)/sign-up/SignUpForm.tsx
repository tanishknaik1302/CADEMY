'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field } from '@/components/ui';
import { api } from '@/lib/api-client';
import { authClient } from '@/lib/auth-client';
import { LEGAL_VERSION } from '@/lib/legal';
import s from '../auth.module.css';

export function SignUpForm({ noPasswordReset }: { noPasswordReset: boolean }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const passwordError = touched && password.length > 0 && password.length < 10 ? 'Use at least 10 characters.' : undefined;
  const emailError = touched && email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Enter a valid email address.' : undefined;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!name.trim() || password.length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    if (!agreed) return setError('To create an account, tick the box to accept the terms and privacy policy.');
    setBusy(true);
    try {
      const { error: authError } = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
      if (authError) {
        setError(
          authError.status === 429
            ? 'Too many sign-up attempts. Try again later.'
            : authError.code === 'USER_ALREADY_EXISTS' || authError.status === 422
              ? 'An account with this email already exists. Sign in instead.'
              : authError.message || 'Could not create the account.',
        );
        return;
      }
      // Keep a record of which version was accepted. Sign-up already succeeded, so a failure here must not block the learner.
      await api('/api/v1/me/consent', { method: 'POST', json: { version: LEGAL_VERSION } }).catch(() => undefined);
      router.push('/onboarding');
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
        <h1 className={s.title}>Create your account</h1>
        <p className={s.sub}>Free. Your progress, notes and portfolio are saved to your account on every device.</p>
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <Field label="Name" htmlFor="name" hint="Shown on your dashboard. You can change it later.">
        <input id="name" type="text" autoComplete="name" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Email" htmlFor="email" error={emailError}>
        <input id="email" type="email" autoComplete="email" required value={email} aria-invalid={Boolean(emailError)} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 10 characters." error={passwordError}>
        <input id="password" type="password" autoComplete="new-password" required minLength={10} value={password} aria-invalid={Boolean(passwordError)} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {noPasswordReset ? (
        <Alert tone="info">Please don&apos;t forget your password. Password reset is not set up yet, so a forgotten password cannot be recovered.</Alert>
      ) : null}
      <label className={s.consent}>
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>
          I am at least 13 and agree to the{' '}
          <Link href="/terms" target="_blank">
            Terms of Service
          </Link>
          . I have read the{' '}
          <Link href="/privacy" target="_blank">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      <Button type="submit" variant="primary" block busy={busy}>
        Create account
      </Button>
      <p className={s.alt}>
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
      <p className={s.privacy}>The site&apos;s administrator can see your email address, when you joined and last signed in, and how many projects you have completed.</p>
    </form>
  );
}
