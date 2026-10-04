'use client';

/**
 * A Learn page (levels, modules, projects) whose menu is the floating stage. On a desktop screen
 * it opens in full view, like Home: the 3D space fills the window, the site menu floats as tabs
 * at the top and the page title sits over the scene. "Exit full view" (or Esc) brings back the
 * page with the sidebar, as does the site tour, which points at the sidebar.
 */
import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PageBody } from '../shell/PageHeader';
import { FloatingNav } from '../shell/FloatingNav';
import { useShell } from '../shell/shell-context';
import { useTour } from '../tour/Tour';
import type { StageItem } from './FloatingStage';
import { FallbackBoundary, Stage, useMedia, useWebGLKnown } from './Stage';
import s from './model3d.module.css';

const FloatingStage = lazy(() => import('./FloatingStage'));

/** Leaves full view if the 3D stage fails, so the page falls back to its cards. */
function Leave({ onLeave }: { onLeave: () => void }) {
  useEffect(() => onLeave(), [onLeave]);
  return null;
}

export function FullViewStage({ header, items, fallback, below }: { header: ReactNode; items: StageItem[]; fallback: ReactNode; below?: ReactNode }) {
  const webgl = useWebGLKnown();
  const desktop = useMedia('(min-width: 901px)');
  const tour = useTour();
  const [choice, setChoice] = useState(true);
  const canFull = Boolean(webgl && desktop && items.length);
  const full = canFull && choice && !tour.active;

  const setImmersive = useShell()?.setImmersive;
  useEffect(() => {
    setImmersive?.(full);
    return () => setImmersive?.(false);
  }, [full, setImmersive]);

  // the title above and the links below cover part of the scene: the platforms are framed between
  const head = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const [insets, setInsets] = useState({ top: 0, bottom: 0 });
  useEffect(() => {
    if (!full) return;
    const measure = () => {
      const top = Math.round(head.current?.getBoundingClientRect().bottom ?? 0);
      const bottom = foot.current ? Math.round(window.innerHeight - foot.current.getBoundingClientRect().top) : 0;
      setInsets((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (head.current) ro.observe(head.current);
    if (foot.current) ro.observe(foot.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [full]);

  // nothing behind the full view scrolls
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = before;
    };
  }, [full]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Escape' || (e.target as HTMLElement).closest('input, textarea, select, dialog, [role="dialog"]')) return;
    setChoice(false);
  };

  if (full) {
    return (
      <section className={s.fullView} onKeyDown={onKeyDown}>
        <FloatingNav />
        <FallbackBoundary fallback={<Leave onLeave={() => setChoice(false)} />}>
          <Suspense fallback={null}>
            <FloatingStage items={items} full insetTop={insets.top} insetBottom={insets.bottom} />
          </Suspense>
        </FallbackBoundary>
        <div ref={head} className={s.fullHead}>
          {header}
          <button type="button" className={`${s.fullTool} drafted`} onClick={() => setChoice(false)} title="Back to the page with the menu (Esc)">
            Exit full view
          </button>
        </div>
        {below ? (
          <div ref={foot} className={s.fullFoot}>
            {below}
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <>
      {header}
      <PageBody>
        {canFull ? (
          <div className={s.viewBar}>
            <button type="button" className={`${s.fullTool} drafted`} onClick={() => setChoice(true)} disabled={tour.active}>
              Full view
            </button>
          </div>
        ) : null}
        <Stage tall items={items} fallback={fallback} />
        {/* a box that takes no space, so the page's spacing still applies to what is inside */}
        {below ? <div className={s.belowFlow}>{below}</div> : null}
      </PageBody>
    </>
  );
}
