'use client';

import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import type * as THREE from 'three';
import { TAG, tagGeometry, tagRegionGeometry } from './geometry';
import type { Palette } from './palette';
import { Solid, lookFor } from './parts3d';
import type { DemoState } from './types';

/*
 * The tutorial's modelling demonstration: P-001 Keychain Tag built the Onshape way on the
 * Top plane. A rectangle from the origin and a circle are drawn (blue: under-defined),
 * dimensioned (black: fully defined), the region is picked and extruded.
 */

const LIFT = 0.18; // sketch lines sit just above the plane
/** Onshape Top-plane coordinates (x right, y away from the viewer) → three.js. */
const P = (x: number, y: number, h = LIFT): [number, number, number] => [x, h, -y];

const RECT: [number, number, number][] = [P(0, 0), P(TAG.len, 0), P(TAG.len, TAG.wid), P(0, TAG.wid), P(0, 0)];
const CIRCLE: [number, number, number][] = Array.from({ length: 65 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2;
  return P(TAG.hx + Math.cos(a) * (TAG.hole / 2), TAG.hy + Math.sin(a) * (TAG.hole / 2));
});

/** The first `t` (0…1) of a polyline, by length, flattened for LineGeometry.setPositions. */
function partial(points: [number, number, number][], t: number): number[] {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    lens.push(l);
    total += l;
  }
  let left = Math.max(0.0001, t) * total;
  const out: number[] = [...points[0]!];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const l = lens[i - 1]!;
    if (left >= l) {
      out.push(...b);
      left -= l;
    } else {
      const k = left / l;
      out.push(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
      break;
    }
  }
  return out;
}

const approach = (v: number, target: number, rate: number, dt: number) => (Math.abs(target - v) < 0.002 ? target : v + (target - v) * Math.min(1, rate * dt));

export function Demo({ demo, palette, reducedMotion, onRegionPick }: { demo: DemoState; palette: Palette; reducedMotion: boolean; onRegionPick: () => void }) {
  const rectRef = useRef<ComponentRef<typeof Line>>(null);
  const circleRef = useRef<ComponentRef<typeof Line>>(null);
  const solidRef = useRef<THREE.Group>(null);
  const progress = useRef({ draw: 0, grow: 0 });
  const [regionHover, setRegionHover] = useState(false);
  const region = useMemo(() => tagRegionGeometry(), []);
  const solid = useMemo(() => tagGeometry(demo.depth), [demo.depth]);

  useFrame((state, dt) => {
    const p = progress.current;
    const drawTarget = demo.drawn ? 1 : 0;
    const growTarget = demo.extruded ? 1 : 0;
    if (reducedMotion) {
      p.draw = drawTarget;
      p.grow = growTarget;
    } else {
      // the rectangle and circle are traced at a steady pace, like a pen
      p.draw = drawTarget > p.draw ? Math.min(drawTarget, p.draw + dt / 2.2) : drawTarget;
      p.grow = approach(p.grow, growTarget, 3.2, dt);
    }
    const rectT = Math.min(1, p.draw / 0.72);
    const circT = Math.max(0, (p.draw - 0.72) / 0.28);
    // (visibility comes from React props: drei's Line passes its props to the material as well)
    rectRef.current?.geometry.setPositions(partial(RECT, rectT));
    circleRef.current?.geometry.setPositions(partial(CIRCLE, circT));
    if (solidRef.current) solidRef.current.scale.y = Math.max(0.002, p.grow);
    if (p.draw !== drawTarget || p.grow !== growTarget) state.invalidate();
  });

  if (!demo.on) return null;
  const lineColor = demo.defined ? palette.sketchFixed : palette.sketchFree;
  const sketchVisible = demo.sketch && !demo.extruded;
  const dimColor = palette.sketchFree;

  return (
    <group>
      {sketchVisible ? (
        <>
          <Line ref={rectRef} points={RECT} color={lineColor} lineWidth={2.4} raycast={() => null} visible={demo.drawn} />
          <Line ref={circleRef} points={CIRCLE} color={lineColor} lineWidth={2.4} raycast={() => null} visible={demo.drawn} />
        </>
      ) : null}

      {sketchVisible && demo.defined ? <Dimensions color={dimColor} /> : null}

      {sketchVisible && (demo.pickRegion || demo.regionPicked) ? (
        <mesh
          geometry={region}
          position={[0, LIFT / 2, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setRegionHover(true);
          }}
          onPointerOut={() => setRegionHover(false)}
          onClick={(e) => {
            e.stopPropagation();
            onRegionPick();
          }}
        >
          <meshBasicMaterial color={palette.hi} transparent opacity={demo.regionPicked ? 0.5 : regionHover ? 0.32 : 0.1} depthWrite={false} />
        </mesh>
      ) : null}

      <group ref={solidRef} visible={demo.extruded}>
        <Solid geometry={solid} look={lookFor(palette, 'idle')} />
      </group>
    </group>
  );
}

/** Where the dimension values sit (drawn by the label overlay in Scene.tsx). */
export const DIM_LABELS: { text: string; pos: [number, number, number] }[] = [
  { text: '50', pos: P(TAG.len / 2, -7) },
  { text: '20', pos: P(TAG.len + 7, TAG.wid / 2) },
  { text: '6', pos: P(TAG.hx / 2, TAG.wid + 7) },
  { text: '10', pos: P(-7, TAG.hy / 2) },
  { text: 'Ø5', pos: P(TAG.hx + 12, TAG.hy - 6) },
];

/** Dimension and extension lines as Onshape places them on this sketch: 50, 20, Ø5, and the hole's 6 and 10. */
function Dimensions({ color }: { color: string }) {
  const d = (pts: [number, number, number][], k: string) => <Line key={k} points={pts} color={color} lineWidth={1.1} raycast={() => null} />;
  return (
    <group>
      {/* 50: under the rectangle */}
      {d([P(0, -1.5), P(0, -9)], 'e1')}
      {d([P(TAG.len, -1.5), P(TAG.len, -9)], 'e2')}
      {d([P(0, -7), P(TAG.len, -7)], 'l')}
      {/* 20: right of the rectangle */}
      {d([P(TAG.len + 1.5, 0), P(TAG.len + 9, 0)], 'e3')}
      {d([P(TAG.len + 1.5, TAG.wid), P(TAG.len + 9, TAG.wid)], 'e4')}
      {d([P(TAG.len + 7, 0), P(TAG.len + 7, TAG.wid)], 'w')}
      {/* 6: hole centre from the left end, above the rectangle */}
      {d([P(0, TAG.wid + 1.5), P(0, TAG.wid + 9)], 'e5')}
      {d([P(TAG.hx, TAG.hy + TAG.hole / 2 + 1), P(TAG.hx, TAG.wid + 9)], 'e6')}
      {d([P(0, TAG.wid + 7), P(TAG.hx, TAG.wid + 7)], 'hx')}
      {/* 10: hole centre from the bottom edge, left of the rectangle */}
      {d([P(TAG.hx - TAG.hole / 2 - 1, TAG.hy), P(-9, TAG.hy)], 'e7')}
      {d([P(-1.5, 0), P(-9, 0)], 'e8')}
      {d([P(-7, 0), P(-7, TAG.hy)], 'hy')}
      {/* Ø5: a leader from the circle */}
      {d([P(TAG.hx + 1.8, TAG.hy - 1.8), P(TAG.hx + 9, TAG.hy - 6)], 'ld')}
    </group>
  );
}
