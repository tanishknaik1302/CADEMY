'use client';

/**
 * Guided tour of the app's pages: dims the page, lights up one part at a time and explains it
 * in a small card with Back / Next / Skip. It can move between pages (Home, then a project)
 * and opens the sidebar drawer on small screens when a step points into the menu. Nothing is
 * stored. It is offered at the end of the workspace tutorial and in Settings.
 */
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconCompass, IconHelp } from '../icons';
import { TOUR_NAME, TOUR_STEPS } from './steps';
import s from './tour.module.css';

interface TourApi {
  start: () => void;
  stop: () => void;
  active: boolean;
  /**
   * Starts the 3D workspace tutorial (components/workspace). It lives on Home, so from any
   * other page this goes to /dashboard?tutorial=1, which starts it on arrival.
   */
  requestTutorial: () => void;
  /** Home's workspace registers how to start the tutorial while it is on screen. */
  registerTutorial: (start: (() => void) | null) => void;
  /** Points at "Moving around the site" in the menu, recommending it (after the tutorial is skipped or done). */
  suggestSiteTour: () => void;
  dismissSuggestion: () => void;
  suggesting: boolean;
}

const TourContext = createContext<TourApi | null>(null);

export function useTour(): TourApi {
  const tour = useContext(TourContext);
  if (!tour) throw new Error('useTour must be used inside <TourProvider>');
  return tour;
}

export function TourProvider({ children, setMenuOpen }: { children: ReactNode; setMenuOpen: (open: boolean) => void }) {
  const [index, setIndex] = useState<number | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const router = useRouter();
  const tutorialStarter = useRef<(() => void) | null>(null);
  const start = useCallback(() => {
    setSuggesting(false);
    setIndex(0);
  }, []);
  const suggestSiteTour = useCallback(() => {
    setSuggesting(true);
    // on small screens the menu is a drawer: open it so the pointer has something to point at
    if (window.matchMedia('(max-width: 900px)').matches) setMenuOpen(true);
  }, [setMenuOpen]);
  const dismissSuggestion = useCallback(() => {
    setSuggesting(false);
    if (window.matchMedia('(max-width: 900px)').matches) setMenuOpen(false);
  }, [setMenuOpen]);
  const stop = useCallback(() => {
    setIndex(null);
    setMenuOpen(false);
  }, [setMenuOpen]);
  const registerTutorial = useCallback((fn: (() => void) | null) => {
    tutorialStarter.current = fn;
  }, []);
  const requestTutorial = useCallback(() => {
    setIndex(null);
    setMenuOpen(false);
    if (tutorialStarter.current) tutorialStarter.current();
    else router.push('/dashboard?tutorial=1');
  }, [router, setMenuOpen]);
  const api = useMemo(
    () => ({ start, stop, active: index !== null, requestTutorial, registerTutorial, suggestSiteTour, dismissSuggestion, suggesting }),
    [start, stop, index, requestTutorial, registerTutorial, suggestSiteTour, dismissSuggestion, suggesting],
  );
  return (
    <TourContext.Provider value={api}>
      {children}
      {index !== null ? <TourOverlay index={index} setIndex={setIndex} stop={stop} setMenuOpen={setMenuOpen} /> : null}
    </TourContext.Provider>
  );
}

type Measure = { top: number; left: number; width: number; height: number; vw: number; vh: number };

function measure(el: HTMLElement): Measure {
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height, vw: window.innerWidth, vh: window.innerHeight };
}

const selector = (target: string) => `[data-tour="${target}"]`;

function TourOverlay({ index, setIndex, stop, setMenuOpen }: { index: number; setIndex: (i: number) => void; stop: () => void; setMenuOpen: (open: boolean) => void }) {
  const step = TOUR_STEPS[index]!;
  const total = TOUR_STEPS.length;
  const last = index === total - 1;
  const router = useRouter();
  const pathname = usePathname();
  const [box, setBox] = useState<Measure | null>(null);
  const [ready, setReady] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (i: number) => {
      if (i < 0) return;
      if (i >= total) return stop();
      setReady(false);
      setIndex(i);
    },
    [setIndex, stop, total],
  );

  // Each step lives on a page; go there first.
  useEffect(() => {
    if (pathname !== step.path) router.push(step.path);
  }, [pathname, step.path, router]);

  // Sidebar steps need the drawer open on small screens; everything else needs it closed.
  useEffect(() => {
    setMenuOpen(Boolean(step.menu) && window.matchMedia('(max-width: 900px)').matches);
  }, [step.menu, setMenuOpen]);

  // Find the step's element (pages load asynchronously), bring it into view, then measure it.
  useEffect(() => {
    if (pathname !== step.path) return;
    let cancelled = false;
    let tries = 0;
    let timer = 0;
    const find = () => {
      if (cancelled) return;
      if (!step.target) {
        setBox(null);
        setReady(true);
        return;
      }
      const el = document.querySelector<HTMLElement>(selector(step.target));
      if (el && el.getClientRects().length) {
        // a section taller than most of the screen shows its heading rather than its middle
        const tall = el.getBoundingClientRect().height > window.innerHeight * 0.6;
        el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'smooth' });
        // let the scroll (and the drawer's slide-in) finish before measuring
        timer = window.setTimeout(() => {
          if (cancelled) return;
          setBox(measure(el));
          setReady(true);
        }, 360);
        return;
      }
      tries += 1;
      if (tries > 60) {
        // the element is not on this page (e.g. a section a project does not have): move on
        go(index + 1);
        return;
      }
      timer = window.setTimeout(find, 100);
    };
    timer = window.setTimeout(find, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname, step.path, step.target, index, go]);

  // Keep the light on the element while the page scrolls or the window changes size.
  useEffect(() => {
    if (!ready || !step.target) return;
    const el = document.querySelector<HTMLElement>(selector(step.target));
    if (!el) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setBox(measure(el)));
    };
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [ready, step.target]);

  // Keyboard: Escape skips, arrows move.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stop();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, stop]);

  // Move keyboard focus to the card's main button whenever a step appears.
  useEffect(() => {
    if (ready) cardRef.current?.querySelector<HTMLButtonElement>('[data-primary]')?.focus({ preventScroll: true });
  }, [ready, index]);

  const pad = 8;
  const spot = box && step.target ? { top: box.top - pad, left: box.left - pad, width: box.width + 2 * pad, height: box.height + 2 * pad } : null;
  let cardStyle: CSSProperties | undefined;
  if (spot && box && box.vw > 640) {
    const cardW = 360;
    const below = spot.top + spot.height + 12;
    const roomBelow = box.vh - below > 230;
    cardStyle = {
      left: Math.max(12, Math.min(spot.left, box.vw - cardW - 12)),
      top: roomBelow ? below : Math.max(12, spot.top - 12),
      transform: roomBelow ? undefined : 'translateY(-100%)',
    };
    // a tall element with no room above or below: put the card beside it
    if (!roomBelow && spot.top < 240) {
      const right = spot.left + spot.width + 12;
      cardStyle = right + cardW < box.vw - 12 ? { left: right, top: Math.max(12, Math.min(spot.top, box.vh - 260)) } : { right: 12, bottom: 12 };
    }
  } else if (spot && box && spot.height < box.vh / 2 && spot.top > box.vh / 2) {
    // phones: the card is a sheet at the bottom; when a short lit element sits low on the screen
    // (the page cannot scroll it any higher), move the sheet to the top so it does not cover it
    cardStyle = { top: 12, bottom: 'auto' };
  }

  return createPortal(
    <div className={s.layer}>
      {/* catches clicks so the page stays still during the tour */}
      <div className={s.blocker} />
      {spot ? <div className={s.spot} style={spot} /> : <div className={s.scrim} />}
      {ready ? (
        <div
          ref={cardRef}
          className={spot && box && box.vw > 640 ? s.card : `${s.card} ${s.centered}`}
          style={cardStyle}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          aria-describedby="tour-body"
        >
          <div className={s.count}>
            {TOUR_NAME} · {index + 1} of {total}
          </div>
          <h2 id="tour-title" className={s.title}>
            {step.title}
          </h2>
          <ul id="tour-body" className={s.body}>
            {step.body.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <div className={s.actions}>
            {last ? null : (
              <button type="button" className={`${s.skip} drafted drafted-quiet`} onClick={stop}>
                Skip tour
              </button>
            )}
            <span className={s.spacer} />
            {index > 0 ? (
              <button type="button" className={`${s.back} drafted`} onClick={() => go(index - 1)}>
                Back
              </button>
            ) : null}
            <button type="button" data-primary className={`${s.next} drafted drafted-fill`} onClick={() => go(index + 1)}>
              {last ? 'Finish' : index === 0 ? "Let's go" : 'Next'}
            </button>
          </div>
          <div className={s.dots} aria-hidden="true">
            {TOUR_STEPS.map((x, i) => (
              <span key={x.id} data-on={i === index} />
            ))}
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

/** "Tutorial" in the sidebar: the 3D workspace and CAD basics tutorial (it offers this page tour at its end). */
/** "Moving around the site" in the sidebar: the tour of where everything is. */
export function SiteTourButton({ className, onStart }: { className?: string; onStart?: () => void }) {
  const tour = useTour();
  const { suggesting, dismissSuggestion } = tour;
  const button = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  // where the note goes: beside the button (the sidebar scrolls, so the note is drawn over the
  // page), kept inside the window, with its arrow moved along its edge to point at the button
  const [at, setAt] = useState<{ note: CSSProperties; arrow?: CSSProperties; side?: 'below' } | null>(null);
  useEffect(() => {
    if (!suggesting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissSuggestion();
    };
    const place = () => {
      const r = button.current?.getBoundingClientRect();
      if (!r || r.width === 0) return setAt(null);
      if (window.matchMedia('(max-width: 900px)').matches) return setAt({ note: { left: r.left + 8, bottom: window.innerHeight - r.top + 14 } });
      // a button in a bar at the top of the window (Home's full view): the note hangs below it
      if (r.top < 120) {
        const w = 280;
        const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
        return setAt({ note: { left, top: r.bottom + 14 }, arrow: { left: r.left + r.width / 2 - left }, side: 'below' });
      }
      const h = noteRef.current?.offsetHeight ?? 240; // before the note is drawn, assume it is tall
      const mid = r.top + r.height / 2;
      const top = Math.max(12, Math.min(mid - h / 2, window.innerHeight - h - 12));
      setAt({ note: { left: r.right + 16, top }, arrow: { top: Math.max(18, Math.min(mid - top, h - 18)) } });
    };
    // the drawer slides in on small screens: place once it has arrived, and on every change after
    const id = window.setTimeout(place, 320);
    place();
    // listen for Esc from the next event on: the Esc that closed the tutorial may still be on its way
    const keyId = window.setTimeout(() => window.addEventListener('keydown', onKey), 0);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(keyId);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [suggesting, dismissSuggestion]);
  const begin = () => {
    onStart?.();
    tour.start();
  };
  return (
    <>
      <button ref={button} type="button" className={className} onClick={begin}>
        <IconCompass size={17} />
        <span>{TOUR_NAME}</span>
      </button>
      {suggesting && at
        ? createPortal(
            <div ref={noteRef} className={s.suggest} data-side={at.side} style={at.note} role="dialog" aria-modal="false" aria-labelledby="suggest-title" data-testid="site-tour-suggestion">
              <span className={s.suggestArrow} style={at.arrow} aria-hidden="true" />
              <p id="suggest-title" className={s.suggestTitle}>
                Recommended: {TOUR_NAME}
              </p>
              <ul className={`points ${s.suggestBody}`}>
                <li>A one-minute tour of where everything is.</li>
                <li>Skip it if you like; it stays here in the menu.</li>
              </ul>
              <div className={s.suggestActions}>
                <button type="button" className={`${s.next} drafted drafted-fill`} onClick={begin} autoFocus>
                  Start it
                </button>
                <button type="button" className={`${s.skip} drafted drafted-quiet`} onClick={dismissSuggestion}>
                  Skip
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function TourButton({ className, onStart }: { className?: string; onStart?: () => void }) {
  const tour = useTour();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onStart?.();
        tour.requestTutorial();
      }}
    >
      <IconHelp size={17} />
      <span>Tutorial</span>
    </button>
  );
}
