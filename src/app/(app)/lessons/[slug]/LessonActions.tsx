'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IconArrowRight, IconCheck } from '@/components/icons';
import { Alert, Button, ButtonLink } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { PointList } from '@/components/PointList';

/** Records that the lesson was opened, and lets the learner mark it as learned. */
export function LessonActions({ slug, initialStatus, nextProject }: { slug: string; initialStatus: 'started' | 'completed' | null; nextProject: { slug: string; code: string; title: string } | null }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    if (initialStatus || recorded.current) return;
    recorded.current = true;
    api(`/api/v1/lessons/${slug}/progress`, { method: 'POST', json: { status: 'started' } })
      .then(() => setStatus('started'))
      .catch(() => {
        // Opening a lesson is best-effort bookkeeping; the page works without it.
      });
  }, [slug, initialStatus]);

  async function complete() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/lessons/${slug}/progress`, { method: 'POST', json: { status: 'completed' } });
      setStatus('completed');
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 10, paddingTop: 8 }}>
      {error ? <Alert>{error}</Alert> : null}
      <div className="row">
        {status === 'completed' ? (
          <span className="row" style={{ gap: 6, color: 'var(--ok)' }}>
            <IconCheck size={16} /> Marked as learned
          </span>
        ) : (
          <Button variant="primary" onClick={complete} busy={busy}>
            I have tried the exercise
          </Button>
        )}
        {nextProject ? (
          <ButtonLink href={`/projects/${nextProject.slug}`} variant={status === 'completed' ? 'primary' : 'default'}>
            Practise in {nextProject.code} {nextProject.title} <IconArrowRight size={16} />
          </ButtonLink>
        ) : null}
      </div>
      <PointList className="faint" style={{ fontSize: 13 }} text="Lessons only record that you have seen a tool. Skill levels come from projects and quizzes." />
    </div>
  );
}
