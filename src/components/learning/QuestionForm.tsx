'use client';

import { useState, type FormEvent } from 'react';
import { renderProse } from '../Prose';
import { Alert, Button } from '../ui';
import s from './questions.module.css';

export interface QuestionView {
  id: string;
  prompt: string;
  choices: string[];
}

export interface ReviewedQuestion {
  id: string;
  prompt: string;
  choices: string[];
  chosen: number | null;
  answer: number;
  correct: boolean;
  explanation: string;
}

const LETTERS = 'ABCDEFGHIJ';

/** Multiple-choice form. Unanswered questions are allowed but confirmed before submitting. */
export function QuestionForm({
  questions,
  onSubmit,
  submitLabel = 'Submit answers',
  busy,
  error,
}: {
  questions: QuestionView[];
  onSubmit: (answers: Record<string, number>) => void;
  submitLabel?: string;
  busy?: boolean;
  error?: string | null;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [confirmPartial, setConfirmPartial] = useState(false);
  const answered = Object.keys(answers).length;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (answered < questions.length && !confirmPartial) {
      setConfirmPartial(true);
      return;
    }
    onSubmit(answers);
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 18 }}>
      <ol className={s.questions}>
        {questions.map((q, qi) => (
          <li key={q.id}>
            <fieldset className={s.question}>
              <legend>
                <span className={s.qNo}>{String(qi + 1).padStart(2, '0')}</span>
                <span>{renderProse(q.prompt, {}, `q${qi}`)}</span>
              </legend>
              <div className={s.choices}>
                {q.choices.map((c, ci) => (
                  <label key={ci} className={s.choice} data-on={answers[q.id] === ci}>
                    <input type="radio" name={q.id} value={ci} checked={answers[q.id] === ci} onChange={() => setAnswers({ ...answers, [q.id]: ci })} />
                    <span className={s.letter}>{LETTERS[ci]}</span>
                    <span>{renderProse(c, {}, `q${qi}c${ci}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      {error ? <Alert>{error}</Alert> : null}
      {confirmPartial && answered < questions.length ? (
        <Alert tone="info">
          {questions.length - answered} question{questions.length - answered === 1 ? '' : 's'} unanswered. Unanswered questions count as incorrect. Submit anyway, or go back and answer them.
        </Alert>
      ) : null}
      <div className="row">
        <Button type="submit" variant="primary" busy={busy}>
          {confirmPartial && answered < questions.length ? 'Submit anyway' : submitLabel}
        </Button>
        <span className="mono faint" style={{ fontSize: 13 }}>
          {answered}/{questions.length} answered
        </span>
      </div>
    </form>
  );
}

/** Per-question review with the correct answer and the explanation. */
export function QuestionReview({ results }: { results: ReviewedQuestion[] }) {
  return (
    <ol className={s.questions}>
      {results.map((r, qi) => (
        <li key={r.id}>
          <div className={s.question} data-correct={r.correct}>
            <div className={s.reviewHead}>
              <span className={s.qNo}>{String(qi + 1).padStart(2, '0')}</span>
              <span>{renderProse(r.prompt, {}, `rq${qi}`)}</span>
              <span className={r.correct ? s.ok : s.bad}>{r.correct ? 'Correct' : r.chosen === null ? 'Not answered' : 'Incorrect'}</span>
            </div>
            <ul className={s.choices}>
              {r.choices.map((c, ci) => (
                <li key={ci} className={s.choice} data-answer={ci === r.answer} data-chosen={ci === r.chosen}>
                  <span className={s.letter}>{LETTERS[ci]}</span>
                  <span>{renderProse(c, {}, `rq${qi}c${ci}`)}</span>
                </li>
              ))}
            </ul>
            <p className={s.explanation}>{renderProse(r.explanation, {}, `rx${qi}`)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
