'use client';

/**
 * Forgot password, in three steps on one page: the account email, then the 6-digit code that
 * was emailed to it, then a new password. The code is checked before the password is asked
 * for, and checked again (and used up) when the password is changed.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Field } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import s from '../auth.module.css';

type Step = 'email' | 'code' | 'password' | 'done';
const RESEND_WAIT = 60; // seconds before another code can be asked for

/** A readable message for what went wrong with a code. */
function codeError(error: { status?: number; code?: string; message?: string } | null): string {
  if (!error) return '';
  if (error.status === 429) return 'Too many tries. Wait a few minutes, then try again.';
  if (error.code === 'OTP_EXPIRED') return 'That code has expired. Send a new one.';
  if (error.code === 'TOO_MANY_ATTEMPTS') return 'Too many wrong codes. Send a new one.';
  if (error.code === 'INVALID_OTP' || error.code === 'USER_NOT_FOUND') return 'That code is not right. Check the email and try again.';
  return error.message || 'Something went wrong. Try again.';
}

export function ForgotForm({ devMode }: { devMode: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  // the resend countdown
  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  async function sendCode() {
    setError(null);
    setBusy(true);
    try {
      const { error: e } = await authClient.emailOtp.requestPasswordReset({ email: email.trim() });
      if (e && e.status === 429) {
        setError('Too many code requests. Try again in an hour.');
        return false;
      }
      setWait(RESEND_WAIT);
      return true;
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitEmail(e: FormEvent) {
    e.preventDefault();
    if (await sendCode()) {
      setCode('');
      setStep('code');
    }
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await authClient.emailOtp.checkVerificationOtp({ email: email.trim(), type: 'forget-password', otp: code });
      if (err) {
        setError(codeError(err));
        return;
      }
      setStep('password');
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) return setError('Use at least 10 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      const { error: err } = await authClient.emailOtp.resetPassword({ email: email.trim(), otp: code, password });
      if (err) {
        const msg = codeError(err);
        setError(msg);
        // a code that is no longer valid has to be replaced, from the code step
        if (err.code && err.code !== 'PASSWORD_TOO_SHORT' && err.code !== 'PASSWORD_TOO_LONG') setStep('code');
        return;
      }
      setStep('done');
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'done') {
    return (
      <div className="stack">
        <h1 className={s.title}>Password changed</h1>
        <p className={s.sub}>Sign in with your new password. Any other devices signed in to this account have been signed out.</p>
        <Button variant="primary" onClick={() => router.push('/sign-in?reset=1')}>
          Sign in
        </Button>
      </div>
    );
  }

  if (step === 'code') {
    return (
      <form className={s.fields} onSubmit={submitCode} noValidate>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className={s.title}>Enter the 6-digit code</h1>
          <ul className={`points ${s.sub}`}>
            <li>If an account exists for {email.trim()}, a code is on its way.</li>
            <li>It lasts 10 minutes. Check your spam folder if it does not arrive.</li>
          </ul>
        </div>
        {devMode ? <Alert tone="info">Development mode: no email provider is configured, so the code was printed to the server console.</Alert> : null}
        {error ? <Alert>{error}</Alert> : null}
        <Field label="Code" htmlFor="code">
          <input
            id="code"
            type="text"
            className={s.code}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
        </Field>
        <Button type="submit" variant="primary" block busy={busy} disabled={code.length !== 6}>
          Continue
        </Button>
        <p className={s.alt}>
          <button type="button" className={s.linkButton} disabled={wait > 0 || busy} onClick={() => void sendCode()}>
            {wait > 0 ? `Send a new code (${wait} s)` : 'Send a new code'}
          </button>
          {' · '}
          <button
            type="button"
            className={s.linkButton}
            onClick={() => {
              setError(null);
              setStep('email');
            }}
          >
            Use a different email
          </button>
        </p>
      </form>
    );
  }

  if (step === 'password') {
    return (
      <form className={s.fields} onSubmit={submitPassword} noValidate>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className={s.title}>Choose a new password</h1>
          <p className={s.sub}>At least 10 characters.</p>
        </div>
        {error ? <Alert>{error}</Alert> : null}
        <Field label="New password" htmlFor="password">
          <input id="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Repeat the new password" htmlFor="confirm">
          <input id="confirm" type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <Button type="submit" variant="primary" block busy={busy} disabled={!password || !confirm}>
          Change password
        </Button>
      </form>
    );
  }

  return (
    <form className={s.fields} onSubmit={submitEmail} noValidate>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className={s.title}>Forgot your password?</h1>
        <p className={s.sub}>Enter your account email and we will send you a 6-digit code.</p>
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <Field label="Email" htmlFor="email">
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Button type="submit" variant="primary" block busy={busy} disabled={!email.trim()}>
        Send code
      </Button>
      <p className={s.alt}>
        <Link href="/sign-in">Back to sign in</Link>
      </p>
    </form>
  );
}
