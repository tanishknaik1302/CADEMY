'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { QuestionForm, QuestionReview, type QuestionView, type ReviewedQuestion } from '@/components/learning/QuestionForm';
import { Button, ButtonLink, Panel } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import s from '../quizzes.module.css';

interface QuizResult {
  score: number;
  total: number;
  results: ReviewedQuestion[];
}

export function QuizRunner({ slug, questions }: { slug: string; questions: QuestionView[] }) {
  const router = useRouter();
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  async function submit(answers: Record<string, number>) {
    setBusy(true);
    setError(null);
    try {
      setResult(await api<QuizResult>(`/api/v1/quizzes/${slug}/attempts`, { method: 'POST', json: { answers } }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const missed = result.results.filter((r) => !r.correct).length;
    return (
      <div className="stack" style={{ gap: 18 }}>
        <Panel title="Result" accent>
          <div className="spread">
            <div>
              <div className={s.score}>
                {result.score}/{result.total}
              </div>
              <p className="muted">
                {missed === 0 ? 'All correct.' : `${missed} to review below. Read the explanations, then retake the quiz in a day or two rather than straight away.`}
              </p>
            </div>
            <div className="row">
              <Button
                onClick={() => {
                  setResult(null);
                  setRound(round + 1);
                }}
              >
                Retake
              </Button>
              <ButtonLink href="/quizzes">All quizzes</ButtonLink>
            </div>
          </div>
        </Panel>
        <QuestionReview results={result.results} />
      </div>
    );
  }

  return <QuestionForm key={round} questions={questions} onSubmit={submit} busy={busy} error={error} />;
}
