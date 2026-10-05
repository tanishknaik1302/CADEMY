'use client';

/**
 * Loads the 3D views in the browser only (three.js stays out of the server bundle and off pages
 * without one). Each view has a fallback for browsers without WebGL, and for a view that fails
 * to load or crashes, so the page around it keeps working.
 */
import dynamic from 'next/dynamic';
import { Component, lazy, Suspense, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { jetModel } from '@/lib/model3d/jet';
import { fetchPrebuiltMesh } from '@/lib/model3d/mesh-file';
import type { StageItem } from './FloatingStage';
import s from './model3d.module.css';

// lazy rather than next/dynamic, so the loading frame can take the stage's own height
const FloatingStage = lazy(() => import('./FloatingStage'));
const JetShowcaseLazy = lazy(() => import('./JetShowcase'));
const ModelViewerLazy = dynamic(() => import('./ModelViewer'), { ssr: false, loading: () => <div className={s.viewerCanvas} aria-hidden="true" /> });

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const c = document.createElement('canvas');
      const ctx = c.getContext('webgl2') ?? c.getContext('webgl');
      webgl = Boolean(ctx);
      ctx?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noop = () => () => {};

export function useWebGL() {
  return useSyncExternalStore(noop, hasWebGL, () => false);
}

/**
 * Whether WebGL works here: null while the page is being hydrated (the server cannot know), so
 * the first paint shows the view's empty frame rather than its fallback.
 */
export function useWebGLKnown(): boolean | null {
  return useSyncExternalStore(noop, hasWebGL, () => null);
}

/** Whether a media query matches, following changes; null while hydrating. */
export function useMedia(query: string): boolean | null {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', onChange);
      return () => m.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => null,
  );
}

/** Shows `fallback` instead of a 3D view that fails to load or throws while drawing. */
export class FallbackBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * The floating stage. `fallback` (plain links to the same places) is shown instead where WebGL
 * is unavailable, or if the stage fails, so the page still works without 3D.
 */
export function Stage({ fallback, ...props }: { items: StageItem[]; interactive?: boolean; tall?: boolean; fallback?: ReactNode }) {
  const ok = useWebGLKnown();
  if (!props.items.length) return null;
  const frame = <div className={props.tall ? `${s.stage} ${s.stageTall}` : s.stage} aria-hidden="true" />;
  if (ok === null) return frame;
  if (!ok) return <>{fallback ?? null}</>;
  return (
    <FallbackBoundary fallback={fallback ?? null}>
      <Suspense fallback={frame}>
        <FloatingStage {...props} />
      </Suspense>
    </FallbackBoundary>
  );
}

/**
 * The jet from the logo in 3D, beside the sign-in and sign-up forms. Only on screens wide
 * enough to show that column: on narrower ones nothing is downloaded or built. The view sits in
 * a box of class `stageClassName`; `caption` describes the 3D jet and appears below it only
 * with it; `fallback` (the flat logo) stands in where WebGL is missing or the 3D fails, and
 * `narrow` (default: nothing) on narrow screens.
 */
export function JetShowcase({ fallback, caption, stageClassName, narrow = null }: { fallback: ReactNode; caption: ReactNode; stageClassName?: string; narrow?: ReactNode }) {
  const ok = useWebGLKnown();
  const wide = useMedia('(min-width: 861px)');
  // start downloading the jet's ready-made mesh now, alongside the 3D code rather than after it
  useEffect(() => {
    if (ok && wide) void fetchPrebuiltMesh(jetModel());
  }, [ok, wide]);
  if (wide === false) return <>{narrow}</>;
  const box = (content: ReactNode) => <div className={stageClassName}>{content}</div>;
  const frame = <div className={s.jet} aria-hidden="true" />;
  if (ok === null || wide === null) return box(frame);
  if (!ok) return box(fallback);
  return (
    <FallbackBoundary fallback={box(fallback)}>
      {box(
        <Suspense fallback={frame}>
          <JetShowcaseLazy />
        </Suspense>,
      )}
      {caption}
    </FallbackBoundary>
  );
}

export { ModelViewerLazy as ModelViewer };
export type { StageItem };
