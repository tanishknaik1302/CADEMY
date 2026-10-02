'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { api } from '@/lib/api-client';

export function ReportStatusButton({ id, status }: { id: string; status: 'open' | 'resolved' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      await api(`/api/v1/admin/reports/${id}`, { method: 'PATCH', json: { status: status === 'open' ? 'resolved' : 'open' } });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button size="sm" onClick={() => void toggle()} busy={busy}>
      {status === 'open' ? 'Mark fixed' : 'Reopen'}
    </Button>
  );
}
