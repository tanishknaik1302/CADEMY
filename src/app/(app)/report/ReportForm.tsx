'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Panel } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';

export function ReportForm({ initialPage }: { initialPage: string }) {
  const router = useRouter();
  const [page, setPage] = useState(initialPage);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) return setStatus({ tone: 'error', text: 'Describe the problem in a sentence or two.' });
    setBusy(true);
    setStatus(null);
    try {
      await api('/api/v1/reports', { method: 'POST', json: { page: page.trim() || undefined, message: message.trim() } });
      setMessage('');
      setStatus({ tone: 'ok', text: 'Thanks. Your report was sent.' });
      router.refresh();
    } catch (err) {
      setStatus({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="New report">
      <form className="stack" onSubmit={submit} noValidate>
        <Field label="Where" htmlFor="report-page" hint="A project code like P-014, or the page address. Optional.">
          <input id="report-page" type="text" maxLength={300} value={page} onChange={(e) => setPage(e.target.value)} />
        </Field>
        <Field label="What went wrong" htmlFor="report-message">
          <textarea id="report-message" rows={6} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What you expected, and what happened instead." />
        </Field>
        {status ? <Alert tone={status.tone}>{status.text}</Alert> : null}
        <div>
          <Button type="submit" variant="primary" busy={busy}>
            Send report
          </Button>
        </div>
      </form>
    </Panel>
  );
}
