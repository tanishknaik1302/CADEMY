'use client';

import Link from 'next/link';
import { useEffect, useRef, type ReactNode } from 'react';
import { IconCheck } from '../../icons';
import { CHAPTERS, type TutorialStep } from './steps';
import s from './tutorial.module.css';

export interface CardProps {
  steps: TutorialStep[];
  index: number;
  done: boolean;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  /** Step-specific controls (extrude button, depth, diagrams, final choices). */
  children?: ReactNode;
  /** A short message under the task, e.g. "That is the Front plane". */
  note?: string | null;
  final?: { startHref: string | null; startLabel: string; onStart: () => void; onTour: () => void };
}

/** The tutorial's card: where you are, what to do, and Back / Next / Skip. */
export function TutorialCard({ steps, index, done, onBack, onNext, onSkip, children, note, final }: CardProps) {
  const step = steps[index]!;
  const last = index === steps.length - 1;
  const titleRef = useRef<HTMLHeadingElement>(null);

  // a new step starts at its top (the panel may have been scrolled down to reach Next), and
  // focus moves to its title so keyboard and screen-reader users follow along
  useEffect(() => {
    const title = titleRef.current;
    title?.closest('aside')?.scrollTo({ top: 0 });
    title?.focus({ preventScroll: true });
  }, [index]);

  const chapterIndex = CHAPTERS.indexOf(step.chapter);
  return (
    <div className={s.card} role="dialog" aria-modal="false" aria-labelledby="tutorial-title" data-step={step.id}>
      <div className={s.top}>
        <span className={s.chapter}>{step.chapter}</span>
        <span className={s.count}>
          {index + 1} / {steps.length}
        </span>
      </div>
      <ol className={s.chapters} aria-label="Tutorial chapters">
        {CHAPTERS.map((c, i) => (
          <li key={c} data-state={i < chapterIndex ? 'done' : i === chapterIndex ? 'now' : 'todo'} title={c}>
            <span className="visually-hidden">{c}</span>
          </li>
        ))}
      </ol>
      <h2 id="tutorial-title" ref={titleRef} tabIndex={-1} className={s.title}>
        {step.title}
      </h2>
      <ul className={s.body} aria-live="polite">
        {step.body.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      {step.task ? (
        <div className={s.task} data-done={done}>
          <span className={s.tick} aria-hidden="true">
            {done ? <IconCheck size={13} /> : null}
          </span>
          <span>
            <span className="visually-hidden">{done ? 'Done: ' : 'Try it: '}</span>
            {step.task.label}
          </span>
          {!done ? <span className={s.tryIt}>Try it</span> : null}
        </div>
      ) : null}
      {note ? (
        <p className={s.note} role="status">
          {note}
        </p>
      ) : null}
      {children}
      {last && final ? (
        <div className={s.finalActions}>
          {final.startHref ? (
            <Link href={final.startHref} className={s.primary} onClick={final.onStart}>
              {final.startLabel}
            </Link>
          ) : null}
          <button type="button" className={`${s.secondary} drafted`} onClick={final.onTour}>
            Moving around the site
          </button>
        </div>
      ) : null}
      <div className={s.actions}>
        {last ? null : (
          <button type="button" className={`${s.skip} drafted drafted-quiet`} onClick={onSkip}>
            Skip tutorial
          </button>
        )}
        <span className={s.spacer} />
        {index > 0 ? (
          <button type="button" className={`${s.back} drafted`} onClick={onBack}>
            Back
          </button>
        ) : null}
        <button type="button" className={`${s.next} drafted drafted-fill`} data-ready={!step.task || done} onClick={onNext}>
          {last ? 'Finish' : index === 0 ? 'Start' : 'Next'}
        </button>
      </div>
    </div>
  );
}
