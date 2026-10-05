'use client';

/**
 * Keeps a 3D view smooth on weak graphics hardware without changing it anywhere else. On
 * high-density screens each view draws at up to 1.5× (Home: 1.75×) the page's pixel size. While
 * frames are drawn back to back (turning, animating), this watches how long they take; if they
 * keep coming slower than 25 a second, it lowers that extra density a step. Never below the
 * page's own pixel size (1×), and never back up, so a device that keeps up is never changed and
 * one that cannot settles on the sharpest setting it can draw smoothly.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';

const SAMPLE = 45; // frames per check
const SLOW = 1 / 25; // seconds per frame; above 1/30, so a screen running at 30 Hz is not mistaken for a slow one
const IDLE = 0.5; // a longer gap means the view was resting (it draws only when something moves), not slow

/** The step down from `dpr`, or null when it is already at 1×. Exported for the tests. */
export function nextDpr(dpr: number, frameTimes: number[]): number | null {
  if (dpr <= 1 || frameTimes.length === 0) return null;
  const sorted = [...frameTimes].sort((a, b) => a - b);
  const median = sorted[sorted.length >> 1]!;
  return median > SLOW ? Math.max(1, Math.round((dpr - 0.25) * 100) / 100) : null;
}

export function AdaptiveResolution() {
  const setDpr = useThree((st) => st.setDpr);
  const dpr = useThree((st) => st.viewport.dpr);
  const frames = useRef<number[]>([]);
  useFrame((_, dt) => {
    const list = frames.current;
    if (dt <= 0 || dt > IDLE) {
      list.length = 0;
      return;
    }
    list.push(dt);
    if (list.length < SAMPLE) return;
    const lower = nextDpr(dpr, list);
    list.length = 0;
    if (lower !== null) setDpr(lower);
  });
  return null;
}
