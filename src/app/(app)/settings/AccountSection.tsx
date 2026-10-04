'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel } from '@/components/ui';
import { PointList } from '@/components/PointList';
import { authClient } from '@/lib/auth-client';

export function AccountSection({ email }: { email: string }) {
  return (
    <>
      <PasswordPanel />
      <Panel title="Your data">
        <div className="stack" style={{ gap: 10 }}>
          <p className="muted" style={{ fontSize: 14 }}>
            Download everything CADEMY stores about you as JSON: profile, progress, completions, hints, quiz and placement results, skills, notes, bookmarks, portfolio entries and
            activity. Screenshot files are listed by id; download them from their portfolio entries. What is stored and who can see it is set out in the{' '}
            <Link href="/privacy">Privacy Policy</Link>.
          </p>
          <div>
            <a href="/api/v1/me/export" className="num" style={{ fontSize: 14 }}>
              Download my data (JSON)
            </a>
          </div>
        </div>
      </Panel>
      <DeletePanel email={email} />
    </>
  );
}

function PasswordPanel() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (next.length < 10) return setStatus({ tone: 'error', text: 'The new password needs at least 10 characters.' });
    if (next !== confirm) return setStatus({ tone: 'error', text: 'The new passwords do not match.' });
    setBusy(true);
    try {
      const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
      if (error) {
        setStatus({ tone: 'error', text: error.status === 429 ? 'Too many attempts. Wait and try again.' : 'The current password is incorrect.' });
        return;
      }
      setCurrent('');
      setNext('');
      setConfirm('');
      setStatus({ tone: 'ok', text: 'Password changed. Other devices were signed out.' });
    } catch {
      setStatus({ tone: 'error', text: 'Could not reach the server. Nothing was changed.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Password">
      <form className="stack" onSubmit={submit} noValidate>
        <Field label="Current password" htmlFor="pw-current">
          <input id="pw-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <div className="grid-2">
          <Field label="New password" htmlFor="pw-new" hint="At least 10 characters.">
            <input id="pw-new" type="password" autoComplete="new-password" minLength={10} maxLength={128} value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label="Repeat new password" htmlFor="pw-confirm">
            <input id="pw-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
        </div>
        {status ? <Alert tone={status.tone}>{status.text}</Alert> : null}
        <div>
          <Button type="submit" busy={busy} disabled={!current || !next || !confirm}>
            Change password
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function DeletePanel({ email }: { email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: authError } = await authClient.deleteUser({ password });
      if (authError) {
        setError(authError.status === 429 ? 'Too many attempts. Wait and try again.' : 'The password is incorrect. Nothing was deleted.');
        return;
      }
      router.push('/?deleted=1');
      router.refresh();
    } catch {
      setError('Could not reach the server. Nothing was deleted.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Delete account">
      {open ? (
        <form className="stack" onSubmit={submit} noValidate>
          <PointList
            className="muted"
            style={{ fontSize: 14 }}
            text="This permanently deletes your account and everything in it: progress, notes, portfolio entries and screenshots. It cannot be undone. Download your data first if you want a copy."
          />
          <Field label={`Type your email (${email}) to confirm`} htmlFor="del-email">
            <input id="del-email" type="email" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="del-password">
            <input id="del-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error ? <Alert>{error}</Alert> : null}
          <div className="row">
            <Button type="submit" variant="danger" busy={busy} disabled={typed.trim().toLowerCase() !== email.toLowerCase() || !password}>
              Delete my account permanently
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="spread">
          <p className="muted" style={{ fontSize: 14 }}>
            Remove your account and all of its data.
          </p>
          <Button variant="danger" onClick={() => setOpen(true)}>
            Delete account…
          </Button>
        </div>
      )}
    </Panel>
  );
}
