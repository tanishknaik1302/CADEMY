'use client';

import { Edges, Line } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { BARS, FLANGE, SHEET, STAIRS, barX, barsBaseDepth, barsBaseWidth, flangeDiscGeometry, flangeHubGeometry, sheetLines, stairsGeometry, tagGeometry } from './geometry';
import type { Palette } from './palette';
import type { PartId, PlaneId, WorkspaceLevel, WorkspacePart } from './types';

export type PartState = 'idle' | 'hover' | 'active';

export interface Look {
  face: string;
  edge: string;
}

/** Part colour: neutral, tinted with the theme's highlight colour on hover and selection. */
export function lookFor(p: Palette, state: PartState, base = p.part): Look {
  if (state === 'idle') return { face: base, edge: p.edge };
  const c = new THREE.Color(base).lerp(new THREE.Color(p.hi), state === 'hover' ? 0.35 : 0.55);
  return { face: `#${c.getHexString()}`, edge: p.hi };
}

/** A solid with CAD-style edges drawn on top. */
export function Solid({ geometry, look, position }: { geometry: THREE.BufferGeometry; look: Look; position?: [number, number, number] }) {
  return (
    <mesh geometry={geometry} position={position}>
      <meshStandardMaterial color={look.face} roughness={0.6} metalness={0.05} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      <Edges threshold={20} color={look.edge} lineWidth={1.15} />
    </mesh>
  );
}

/**
 * Where each section part sits, how tall it is (for its tag) and its display scale. The next
 * project is the real P-001 tag (50 × 20 × 3 mm) from the origin, shown half as large again
 * so the main action does not look like the smallest thing in the room.
 */
export const PART_LAYOUT: Record<PartId, { position: [number, number, number]; top: number; scale: number }> = {
  next: { position: [0, 0, 0], top: 3, scale: 1.5 },
  learn: { position: [-78, 0, -82], top: STAIRS.steps * STAIRS.rise, scale: 1 },
  practice: { position: [196, 0, -108], top: FLANGE.t + FLANGE.hubH, scale: 1 },
  progress: { position: [176, 0, 64], top: 4 + BARS.max, scale: 1 },
  work: { position: [-70, 0, 52], top: SHEET.h * Math.cos(SHEET.tilt) + 3, scale: 1 },
};

interface PartProps {
  part: WorkspacePart;
  register: (id: PartId, g: THREE.Group | null) => void;
  onHover: (id: PartId | null) => void;
  onActivate: (id: PartId, e?: ThreeEvent<MouseEvent>) => void;
  children: ReactNode;
}

/** A section part: a group that reacts to the pointer. Its name tag is drawn by the label overlay (Scene.tsx). */
export function SectionPart({ part, register, onHover, onActivate, children }: PartProps) {
  const layout = PART_LAYOUT[part.id];
  return (
    <group
      ref={(g) => register(part.id, g)}
      position={layout.position}
      scale={layout.scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(part.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onActivate(part.id, e);
      }}
    >
      {children}
    </group>
  );
}

const add = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** World point above a part where its name tag's leader ends. */
export function tagPoint(id: PartId): [number, number, number] {
  const { position, top, scale: k } = PART_LAYOUT[id];
  const c = centerOf(id);
  return add(position, [c[0] * k, top * k + 6, c[2] * k]);
}

/** World point in the middle of a part. */
export function centerPoint(id: PartId): [number, number, number] {
  const { position, scale: k } = PART_LAYOUT[id];
  const c = centerOf(id);
  return add(position, [c[0] * k, c[1] * k, c[2] * k]);
}

/** Middle of each part, in its group. */
function centerOf(id: PartId): [number, number, number] {
  switch (id) {
    case 'next':
      return [25, 1.5, -10];
    case 'learn':
      return [0, STAIRS.rise * 2.5, 0];
    case 'practice':
      // on the disc between two bolt holes (the middle is the bore, which a click would miss)
      return [-24, FLANGE.t, 0];
    case 'progress':
      return [0, 8, 0];
    case 'work':
      return [0, 18, -4];
  }
}

/* ───────────────────────────── the five parts ───────────────────────────── */

/** Next project: the P-001 keychain tag, a sketch extruded 3 mm. */
export function NextPartBody({ look }: { look: Look }) {
  const g = useMemo(() => tagGeometry(3), []);
  return <Solid geometry={g} look={look} />;
}

/** Learn: five steps for the five levels; the learner's current level is lit on its tread. */
export function LearnPartBody({ look, palette, currentLevel }: { look: Look; palette: Palette; currentLevel: number | null }) {
  const g = useMemo(() => stairsGeometry().translate(-STAIRS.width / 2, 0, (STAIRS.steps * STAIRS.run) / 2), []);
  const i = currentLevel ? Math.min(Math.max(currentLevel, 1), STAIRS.steps) - 1 : -1;
  const z = (STAIRS.steps * STAIRS.run) / 2 - (i + 0.5) * STAIRS.run;
  return (
    <>
      <Solid geometry={g} look={look} />
      {i >= 0 ? (
        <mesh position={[0, (i + 1) * STAIRS.rise + 0.08, z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[STAIRS.width - 1.2, STAIRS.run - 1.2]} />
          <meshBasicMaterial color={palette.hi} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ) : null}
    </>
  );
}

/** Practice: a flange, whose rings echo the target icon of Practice in the menu. */
export function PracticePartBody({ look }: { look: Look }) {
  const disc = useMemo(() => flangeDiscGeometry(), []);
  const hub = useMemo(() => flangeHubGeometry(), []);
  return (
    <>
      <Solid geometry={disc} look={look} />
      <Solid geometry={hub} look={look} />
    </>
  );
}

/** Progress: one bar per level, as tall as the share of that level completed; dashed outlines show the whole. */
export function ProgressPartBody({ look, palette, levels }: { look: Look; palette: Palette; levels: WorkspaceLevel[] }) {
  const base = useMemo(() => new THREE.BoxGeometry(barsBaseWidth, 4, barsBaseDepth).translate(0, 2, 0), []);
  const ratios = levels.slice(0, BARS.count).map((l) => (l.total ? l.completed / l.total : 0));
  const key = ratios.join(',');
  const bars = useMemo(
    () =>
      key.split(',').map((r, i) => {
        const h = BARS.min + (BARS.max - BARS.min) * Number(r);
        return new THREE.BoxGeometry(BARS.w, h, BARS.depth).translate(barX(i) - barsBaseWidth / 2, 4 + h / 2, 0);
      }),
    [key],
  );
  const ghost = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let i = 0; i < BARS.count; i++) {
      const box = new THREE.EdgesGeometry(new THREE.BoxGeometry(BARS.w, BARS.max, BARS.depth).translate(barX(i) - barsBaseWidth / 2, 4 + BARS.max / 2, 0));
      pts.push(...(box.getAttribute('position').array as Float32Array));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <>
      <Solid geometry={base} look={look} />
      {bars.map((g, i) => (
        <Solid key={i} geometry={g} look={look} />
      ))}
      <lineSegments geometry={ghost} raycast={() => null} onUpdate={(l) => l.computeLineDistances()}>
        <lineDashedMaterial color={palette.ink2} dashSize={2.4} gapSize={2.2} transparent opacity={0.32} />
      </lineSegments>
    </>
  );
}

/** My work: a drawing sheet leaning on a stand, for portfolio entries, saved projects and notes. */
export function WorkPartBody({ look, palette, state }: { look: Look; palette: Palette; state: PartState }) {
  const foot = useMemo(() => new THREE.BoxGeometry(SHEET.w + 4, 3, 14).translate(0, 1.5, 0), []);
  const sheet = useMemo(() => new THREE.BoxGeometry(SHEET.w, SHEET.h, SHEET.t).translate(0, SHEET.h / 2, 0), []);
  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(sheetLines(), 3));
    return g;
  }, []);
  const paper = lookFor(palette, state, palette.paper);
  return (
    <>
      <Solid geometry={foot} look={look} />
      <group position={[0, 3, 2]} rotation={[-SHEET.tilt, 0, 0]}>
        <Solid geometry={sheet} look={{ face: paper.face, edge: look.edge }} />
        <lineSegments geometry={lines} position={[0, SHEET.h / 2, SHEET.t / 2 + 0.05]} raycast={() => null}>
          <lineBasicMaterial color={state === 'idle' ? '#2a3646' : palette.hi} />
        </lineSegments>
      </group>
    </>
  );
}

/* ───────────────────────────── default geometry ───────────────────────────── */

export const PLANE_SIZE = 120;

export const PLANES: { id: PlaneId; name: string; rotation: [number, number, number]; label: [number, number, number] }[] = [
  { id: 'top', name: 'Top', rotation: [-Math.PI / 2, 0, 0], label: [PLANE_SIZE / 2 - 8, 0, PLANE_SIZE / 2 - 4] },
  { id: 'front', name: 'Front', rotation: [0, 0, 0], label: [PLANE_SIZE / 2 - 10, PLANE_SIZE / 2 - 5, 0] },
  { id: 'right', name: 'Right', rotation: [0, Math.PI / 2, 0], label: [0, PLANE_SIZE / 2 - 5, -PLANE_SIZE / 2 + 10] },
];

const square = (h: number): [number, number, number][] => [
  [-h, -h, 0],
  [h, -h, 0],
  [h, h, 0],
  [-h, h, 0],
  [-h, -h, 0],
];

/**
 * Onshape's default geometry: the origin and the Top, Front and Right planes crossing at it.
 * Faint in the workspace; clear, labelled and (when asked) clickable in the tutorial.
 */
export function DefaultPlanes({
  palette,
  emphasis,
  pickable,
  hovered,
  sketchOnTop,
  onHover,
  onPick,
}: {
  palette: Palette;
  emphasis: 'faint' | 'show';
  pickable: boolean;
  hovered: PlaneId | null;
  sketchOnTop: boolean;
  onHover: (id: PlaneId | null) => void;
  onPick: (id: PlaneId) => void;
}) {
  const show = emphasis === 'show';
  return (
    <group scale={show ? 1 : 0.5}>
      {PLANES.map((p) => {
        if (sketchOnTop && p.id !== 'top') return null;
        const paper = sketchOnTop && p.id === 'top';
        const lit = hovered === p.id;
        const fill = paper ? 0.94 : lit ? 0.22 : show ? 0.07 : 0.03;
        return (
          <group key={p.id} rotation={p.rotation}>
            <mesh
              renderOrder={paper ? 0 : 2}
              // always a function: switching the prop back to undefined does not restore picking
              raycast={pickable ? THREE.Mesh.prototype.raycast : () => null}
              onPointerOver={
                pickable
                  ? (e) => {
                      e.stopPropagation();
                      onHover(p.id);
                    }
                  : undefined
              }
              onPointerOut={pickable ? () => onHover(null) : undefined}
              onClick={
                pickable
                  ? (e) => {
                      e.stopPropagation();
                      onPick(p.id);
                    }
                  : undefined
              }
            >
              <planeGeometry args={[PLANE_SIZE, PLANE_SIZE]} />
              <meshBasicMaterial color={paper ? palette.paper : palette.plane} transparent opacity={fill} side={THREE.DoubleSide} depthWrite={paper} />
            </mesh>
            <Line
              points={square(PLANE_SIZE / 2)}
              color={lit ? palette.hi : palette.plane}
              lineWidth={lit ? 2 : 1}
              transparent
              opacity={show || lit || paper ? 0.75 : 0.22}
              raycast={() => null}
            />
          </group>
        );
      })}
      <mesh raycast={() => null}>
        <sphereGeometry args={[1.1, 16, 12]} />
        <meshBasicMaterial color={palette.plane} />
      </mesh>
    </group>
  );
}
