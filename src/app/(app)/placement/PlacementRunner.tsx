'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconArrowRight } from '@/components/icons';
import { QuestionForm, QuestionReview, type QuestionView, type ReviewedQuestion } from '@/components/learning/QuestionForm';
import { Button, ButtonLink, Panel } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import s from './placement.module.css';

interface PlacementSummary {
  level: number;
  strongSkills: string[];
  weakSkills: string[];
  missingPrerequisites: string[];
  recommendedProject: string | null;
  recommendedPath: string[];
  byLevel: { level: number; correct: number; total: number }[];
  score: number;
  total: number;
  completedAt?: string;
  results?: ReviewedQuestion[];
}

interface Names {
  skills: Record<string, string>;
  projects: Record<string, string>;
  modules: Record<string, string>;
  moduleHref: Record<string, string>;
  levels: Record<string, string>;
}

export function PlacementRunner({ questions, previous, names }: { questions: QuestionView[]; previous: PlacementSummary | null; names: Names }) {
  const router = useRouter();
  const [mode, setMode] = useState<'intro' | 'test' | 'result'>(previous ? 'result' : 'intro');
  const [result, setResult] = useState<PlacementSummary | null>(previous);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(answers: Record<string, number>) {
    setBusy(true);
    setError(null);
    try {
      const r = await api<PlacementSummary>('/api/v1/assessments/placement/attempts', { method: 'POST', json: { answers } });
      setResult(r);
      setMode('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (mode === 'intro') {
    return (
      <Panel title="Before you start">
        <div className="stack" style={{ gap: 12 }}>
          <p>
            {questions.length} questions, about {Math.max(10, Math.round(questions.length * 0.6))} minutes. Answer from what you know; guessing only places you somewhere you will
            struggle. You can retake it later.
          </p>
          <p className="muted">
            The result sets your starting level, marks the earlier levels as known for recommendations, and gives skills you answered correctly a small head start. Skill states above
            &ldquo;practicing&rdquo; still have to be earned in projects.
          </p>
          <div>
            <Button variant="primary" onClick={() => setMode('test')}>
              Start the test
            </Button>
          </div>
        </div>
      </Panel>
    );
  }

  if (mode === 'test' || !result) {
    return <QuestionForm questions={questions} onSubmit={submit} busy={busy} error={error} submitLabel="Finish and place me" />;
  }

  const list = (slugs: string[], map: Record<string, string>) => slugs.map((x) => map[x] ?? x);
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Panel title="Placement result" meta={result.completedAt ? formatDate(result.completedAt) : 'just now'} accent>
        <div className={s.head}>
          <div>
            <span className="label">Start at</span>
            <div className={s.level}>Level {result.level}</div>
            <div className="muted">{names.levels[String(result.level)]}</div>
          </div>
          <div className={s.levels} role="table" aria-label="Score by level">
            {result.byLevel.map((b) => (
              <div key={b.level} role="row" className={s.levelRow} data-pass={b.total > 0 && b.correct / b.total >= 0.75}>
                <span role="cell" className="mono">
                  L{b.level}
                </span>
                <span role="cell" className={s.bar}>
                  <span style={{ width: b.total ? `${(b.correct / b.total) * 100}%` : 0 }} />
                </span>
                <span role="cell" className="mono num faint">
                  {b.correct}/{b.total}
                </span>
              </div>
            ))}
            <span className="faint" style={{ fontSize: 12 }}>
              Pass mark 75 % per level
            </span>
          </div>
        </div>
      </Panel>

      <div className="grid-2">
        <Panel title="Strong">
          {result.strongSkills.length ? (
            <ul className={s.skillList}>
              {result.strongSkills.map((sk) => (
                <li key={sk}>
                  <Link href={`/skills/${sk}`}>{names.skills[sk] ?? sk}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="faint">No skill answered fully correctly.</p>
          )}
        </Panel>
        <Panel title="Worth revisiting">
          {result.weakSkills.length ? (
            <ul className={s.skillList}>
              {result.weakSkills.map((sk) => (
                <li key={sk}>
                  <Link href={`/lessons/${sk}`}>{names.skills[sk] ?? sk}</Link>
                  {result.missingPrerequisites.includes(sk) ? <span className="faint"> · below your start level</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="faint">Nothing flagged.</p>
          )}
        </Panel>
      </div>

      {result.missingPrerequisites.length ? (
        <Panel title="Fill these gaps first">
          <p className="muted">
            You placed above the level where {list(result.missingPrerequisites, names.skills).join(', ')} {result.missingPrerequisites.length === 1 ? 'is' : 'are'} introduced, but answered
            those questions poorly. Read the lessons before starting; the curriculum will not send you back automatically.
          </p>
        </Panel>
      ) : null}

      <Panel title="Your path">
        <div className="stack" style={{ gap: 12 }}>
          <ol className={s.path}>
            {result.recommendedPath.map((m) => (
              <li key={m}>
                <Link href={names.moduleHref[m] ?? '/learn'}>{names.modules[m] ?? m}</Link>
              </li>
            ))}
          </ol>
          <div className="row">
            {result.recommendedProject ? (
              <ButtonLink href={`/projects/${result.recommendedProject}`} variant="primary">
                Start {names.projects[result.recommendedProject] ?? 'the first project'} <IconArrowRight size={16} />
              </ButtonLink>
            ) : null}
            <ButtonLink href="/dashboard">Dashboard</ButtonLink>
            <Button variant="ghost" onClick={() => setMode('test')}>
              Retake the test
            </Button>
          </div>
        </div>
      </Panel>

      {result.results ? (
        <details className={s.review}>
          <summary>Review your answers ({result.score}/{result.total})</summary>
          <QuestionReview results={result.results} />
        </details>
      ) : null}
    </div>
  );
}
