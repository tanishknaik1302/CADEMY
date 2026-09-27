'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiClientError, api, errorMessage } from '@/lib/api-client';

/** Publish/unpublish switch. Project changes are validated server-side and refused if they would break the curriculum. */
export function PublishToggle({ kind, slug, published }: { kind: 'project' | 'lesson' | 'skill' | 'quiz'; slug: string; published: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(published);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      await api('/api/v1/admin/publish', { method: 'POST', json: { kind, slug, published: !on } });
      setOn(!on);
      router.refresh();
    } catch (e) {
      const details = e instanceof ApiClientError && Array.isArray(e.details) ? (e.details as { message: string }[]).map((d) => d.message).join(' ') : '';
      setError(`${errorMessage(e)} ${details}`.trim());
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
      <label className="row" style={{ gap: 6, flexWrap: 'nowrap', fontSize: 13 }}>
        <input type="checkbox" checked={on} onChange={toggle} disabled={busy} aria-label={`Published: ${slug}`} />
        {on ? 'published' : 'draft'}
      </label>
      {error ? (
        <span role="alert" style={{ color: 'var(--bad)', fontSize: 12.5 }} title={error}>
          refused
        </span>
      ) : null}
    </span>
  );
}
