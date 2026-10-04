'use client';

import { useMemo, useSyncExternalStore } from 'react';

/**
 * Colours for the 3D workspace, read from the theme's CSS tokens (globals.css) so the scene
 * follows the light/dark switch like the rest of the app. WebGL cannot use CSS variables
 * directly, so they are read once per theme.
 */
export interface Palette {
  dark: boolean;
  part: string;
  edge: string;
  plane: string;
  paper: string;
  sketchFree: string;
  sketchFixed: string;
  hi: string;
  accent: string;
  dim: string;
  ink2: string;
}

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}

const themeNow = () => document.documentElement.getAttribute('data-theme') ?? 'dark';

export function usePalette(): Palette {
  const theme = useSyncExternalStore(subscribe, themeNow, () => 'dark');
  return useMemo(() => {
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    return {
      dark: theme !== 'light',
      part: v('--ws-part', '#9ba8b9'),
      edge: v('--ws-edge', '#0a111b'),
      plane: v('--ws-plane', '#8fb8f2'),
      paper: v('--ws-paper', '#e8edf2'),
      sketchFree: v('--ws-sketch-free', '#2f6fd0'),
      sketchFixed: v('--ws-sketch-fixed', '#141c26'),
      hi: v('--hi', '#c9d3df'),
      accent: v('--accent', '#2f6fd0'),
      dim: v('--dim', '#8fb8f2'),
      ink2: v('--ink-2', '#a9b6c5'),
    };
  }, [theme]);
}
