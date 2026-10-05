'use client';

/**
 * The 3D workspace: a Part Studio-like scene where each section of the app is a part.
 * Loaded only on Home and only in the browser (next/dynamic, ssr: false), so three.js never
 * reaches other pages. Rendering is on demand: nothing is drawn while nothing moves.
 *
 * Mouse, as in Onshape: right-drag rotates, middle-drag or Ctrl + right-drag pans, the wheel
 * zooms toward the cursor. Left-drag also rotates and Shift + drag pans (for trackpads);
 * one finger rotates and two fingers pan and pinch-zoom on touch screens.
 */
import { CameraControls, CameraControlsImpl, GizmoHelper, GizmoViewcube } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import { AdaptiveResolution } from '../model3d/AdaptiveResolution';
import { DIM_LABELS, Demo } from './demo3d';
import { TAG } from './geometry';
import { usePalette, type Palette } from './palette';
import {
  DefaultPlanes,
  LearnPartBody,
  NextPartBody,
  PLANES,
  PLANE_SIZE,
  PracticePartBody,
  ProgressPartBody,
  SectionPart,
  WorkPartBody,
  centerPoint,
  lookFor,
  tagPoint,
  type PartState,
} from './parts3d';
import type { CameraAction, CameraKey, DemoState, PartId, PlaneId, SceneApi, WorkspaceData } from './types';
import s from './workspace.module.css';

const { ACTION } = CameraControlsImpl;

export interface SceneProps {
  data: WorkspaceData;
  apiRef: MutableRefObject<SceneApi | null>;
  hovered: PartId | null;
  active: PartId | null;
  /** Tags above the parts (off during the CAD demonstration). */
  demo: DemoState;
  cameraKey: CameraKey;
  /** Bumped to re-apply the current camera key (e.g. "Fit" in the tutorial). */
  cameraNonce: number;
  reducedMotion: boolean;
  onHover: (id: PartId | null) => void;
  onActivate: (id: PartId, how: 'pointer' | 'touch') => void;
  onMissed: () => void;
  onCamera: (a: CameraAction) => void;
  onViewCube: () => void;
  onPlanePick: (p: PlaneId) => void;
  onRegionPick: () => void;
  /** Pixels to move the view cube down (clear of floating bars in full view). */
  cubeDrop?: number;
}

export default function Scene(props: SceneProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [planeHover, setPlaneHover] = useState<PlaneId | null>(null);
  const pointerType = useRef<'mouse' | 'touch'>('mouse');
  const labelEls = useRef(new Map<string, HTMLElement>());

  // remember how the current press started: touch screens have no hover, so they act on a second tap
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onDown = (e: PointerEvent) => {
      pointerType.current = e.pointerType === 'touch' ? 'touch' : 'mouse';
    };
    el.addEventListener('pointerdown', onDown, true);
    return () => el.removeEventListener('pointerdown', onDown, true);
  }, []);

  // Labels sit over the canvas. A left click on a tag opens its section, but the wheel and a
  // right- or middle-button drag that start on a label still move the view: hand them to the
  // element the camera controls listen on (the canvas host).
  const labelsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = labelsRef.current;
    if (!layer) return;
    // looked up per event: the canvas is rebuilt if the graphics context has to be restarted
    const host = () => wrap.current?.firstElementChild;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      host()?.dispatchEvent(new WheelEvent('wheel', e));
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) host()?.dispatchEvent(new PointerEvent('pointerdown', e));
    };
    layer.addEventListener('wheel', onWheel, { passive: false });
    layer.addEventListener('pointerdown', onDown);
    return () => {
      layer.removeEventListener('wheel', onWheel);
      layer.removeEventListener('pointerdown', onDown);
    };
  }, []);

  const how = useCallback(() => (pointerType.current === 'touch' ? ('touch' as const) : ('pointer' as const)), []);
  const labels = useLabels(props, planeHover, how);
  /** Called on every rendered frame by the projector inside the canvas. */
  const place = useCallback((key: string, x: number, y: number, visible: boolean) => {
    const el = labelEls.current.get(key);
    if (!el) return;
    // part tags stay inside the view on narrow screens (they are centred on their point)
    if (key.startsWith('tag-') && wrap.current) {
      const half = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2;
      const w = wrap.current.clientWidth;
      if (half && w > half * 2 + 8) x = Math.min(Math.max(x, half + 4), w - half - 4);
    }
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    el.style.visibility = visible ? '' : 'hidden';
  }, []);

  // The browser can take the graphics context away (driver reset, too many 3D tabs). The
  // view then stops; say so and offer a fresh canvas rather than leaving it blank.
  const [glLost, setGlLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  // pointer cursor over anything clickable (the canvas inherits it)
  const cursor = props.hovered || (props.demo.on && planeHover) ? 'pointer' : undefined;
  return (
    <div ref={wrap} style={{ position: 'absolute', inset: 0, cursor }} onContextMenu={(e) => e.preventDefault()}>
      <Canvas
        key={canvasKey}
        frameloop="demand"
        flat
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 30, near: 2, far: 8000, position: [520, 420, 680] }}
        onPointerMissed={(e) => {
          if (e.button === 0) props.onMissed();
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault(); // lets the browser hand the context back
            setGlLost(true);
          });
          gl.domElement.addEventListener('webglcontextrestored', () => setGlLost(false));
        }}
        aria-hidden="true"
      >
        <Contents {...props} how={how} planeHover={planeHover} setPlaneHover={setPlaneHover} wrap={wrap} />
        <Projector labels={labels} place={place} />
        <AdaptiveResolution />
      </Canvas>
      {glLost ? (
        <div className={s.glLost} role="status">
          <p>The 3D view was paused by the browser’s graphics system.</p>
          <button
            type="button"
            onClick={() => {
              setGlLost(false);
              setCanvasKey((k) => k + 1);
            }}
          >
            Restart the 3D view
          </button>
        </div>
      ) : null}
      <div ref={labelsRef} className={s.labels}>
        {labels.map((l) => (
          <div
            key={l.key}
            className={s.label}
            ref={(el) => {
              if (el) labelEls.current.set(l.key, el);
              else labelEls.current.delete(l.key);
            }}
          >
            <div className={l.anchor === 'bottom' ? s.labelBottom : s.labelCenter}>{l.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────────── labels ───────────────────────────── */

interface LabelSpec {
  key: string;
  pos: [number, number, number];
  anchor: 'bottom' | 'center';
  content: ReactNode;
}

/**
 * Text in the scene (part tags, plane names, dimension values) is ordinary HTML laid over the
 * canvas, so it uses the app's fonts and stays sharp; the projector moves it with the camera.
 */
function useLabels(props: SceneProps, planeHover: PlaneId | null, how: () => 'pointer' | 'touch'): LabelSpec[] {
  const { data, demo, hovered, active, onHover, onActivate } = props;
  return useMemo(() => {
    const out: LabelSpec[] = [];
    if (!demo.on) {
      for (const p of data.parts) {
        const state = active === p.id ? 'active' : hovered === p.id ? 'hover' : 'idle';
        out.push({
          key: `tag-${p.id}`,
          pos: tagPoint(p.id),
          anchor: 'bottom',
          content: (
            <button
              type="button"
              className={s.tag}
              data-part={p.id}
              data-state={state}
              tabIndex={-1}
              onPointerEnter={() => onHover(p.id)}
              onPointerLeave={() => onHover(null)}
              onClick={() => onActivate(p.id, how())}
            >
              <span className={s.tagName}>{p.name}</span>
              <span className={s.tagStat}>{p.stat}</span>
              {state !== 'idle' ? <span className={s.tagDesc}>{p.description}</span> : null}
            </button>
          ),
        });
        // an invisible point at the part's middle, which automated checks click to test the part itself
        out.push({ key: `anchor-${p.id}`, pos: centerPoint(p.id), anchor: 'center', content: <span className={s.anchor} data-part-anchor={p.id} /> });
      }
      return out;
    }
    const sketching = demo.sketch && !demo.extruded;
    for (const p of PLANES) {
      if (sketching && p.id !== 'top') continue;
      out.push({
        key: `plane-${p.id}`,
        pos: p.label,
        anchor: 'center',
        content: (
          <span className={s.planeTag} data-lit={planeHover === p.id}>
            {p.name}
          </span>
        ),
      });
    }
    if (!sketching) out.push({ key: 'origin', pos: [0, -6, 0], anchor: 'center', content: <span className={s.planeTag}>Origin</span> });
    if (sketching && demo.defined) {
      for (const d of DIM_LABELS) out.push({ key: `dim-${d.text}`, pos: d.pos, anchor: 'center', content: <span className={s.dimText}>{d.text}</span> });
    }
    return out;
  }, [data.parts, demo.on, demo.sketch, demo.extruded, demo.defined, hovered, active, onHover, onActivate, how, planeHover]);
}

/** Projects each label's 3D point to the screen on every rendered frame. */
function Projector({ labels, place }: { labels: LabelSpec[]; place: (key: string, x: number, y: number, visible: boolean) => void }) {
  const invalidate = useThree((st) => st.invalidate);
  const v = useMemo(() => new THREE.Vector3(), []);
  // new or changed labels need a frame to be placed
  useEffect(() => invalidate(), [labels, invalidate]);
  useFrame(({ camera, size }) => {
    for (const l of labels) {
      v.set(l.pos[0], l.pos[1], l.pos[2]).project(camera);
      place(l.key, (v.x * 0.5 + 0.5) * size.width, (-v.y * 0.5 + 0.5) * size.height, v.z > -1 && v.z < 1);
    }
  });
  return null;
}

function Contents(
  props: SceneProps & { wrap: MutableRefObject<HTMLDivElement | null>; how: () => 'pointer' | 'touch'; planeHover: PlaneId | null; setPlaneHover: (p: PlaneId | null) => void },
) {
  const { data, hovered, active, demo, onHover, onActivate, how, planeHover, setPlaneHover } = props;
  const palette = usePalette();
  const groups = useRef<Partial<Record<PartId, THREE.Group>>>({});
  const register = useCallback((id: PartId, g: THREE.Group | null) => {
    if (g) groups.current[id] = g;
    else delete groups.current[id];
  }, []);

  const stateOf = (id: PartId): PartState => (active === id ? 'active' : hovered === id ? 'hover' : 'idle');
  const activate = (id: PartId, e?: ThreeEvent<MouseEvent>) => {
    // a drag that ends over a part is a view change, not a click
    if (e && (e.delta > 5 || e.nativeEvent.button !== 0)) return;
    onActivate(id, how());
  };
  const byId = Object.fromEntries(data.parts.map((p) => [p.id, p]));
  const common = { register, onHover, onActivate: activate };

  return (
    <>
      <Lights palette={palette} />
      <Rig {...props} groups={groups} />

      {/* not just hidden during the modelling demo: three.js picks invisible objects too, and the
          next-project part sits right where the demo sketch is */}
      {demo.on ? null : (
        <group>
          {byId.next ? (
            <SectionPart part={byId.next} {...common}>
              <NextPartBody look={lookFor(palette, stateOf('next'))} />
            </SectionPart>
          ) : null}
          {byId.learn ? (
            <SectionPart part={byId.learn} {...common}>
              <LearnPartBody look={lookFor(palette, stateOf('learn'))} palette={palette} currentLevel={data.currentLevel} />
            </SectionPart>
          ) : null}
          {byId.practice ? (
            <SectionPart part={byId.practice} {...common}>
              <PracticePartBody look={lookFor(palette, stateOf('practice'))} />
            </SectionPart>
          ) : null}
          {byId.progress ? (
            <SectionPart part={byId.progress} {...common}>
              <ProgressPartBody look={lookFor(palette, stateOf('progress'))} palette={palette} levels={data.levels} />
            </SectionPart>
          ) : null}
          {byId.work ? (
            <SectionPart part={byId.work} {...common}>
              <WorkPartBody look={lookFor(palette, stateOf('work'))} palette={palette} state={stateOf('work')} />
            </SectionPart>
          ) : null}
        </group>
      )}

      <DefaultPlanes
        palette={palette}
        emphasis={demo.on ? 'show' : 'faint'}
        pickable={demo.on && demo.pickPlane}
        hovered={demo.on ? planeHover : null}
        sketchOnTop={demo.on && demo.sketch && !demo.extruded}
        onHover={setPlaneHover}
        onPick={(p) => {
          setPlaneHover(null);
          props.onPlanePick(p);
        }}
      />
      <Demo demo={demo} palette={palette} reducedMotion={props.reducedMotion} onRegionPick={props.onRegionPick} />

      <ViewCube palette={palette} apiRef={props.apiRef} onViewCube={props.onViewCube} drop={props.cubeDrop ?? 0} />
    </>
  );
}

/* ───────────────────────────── lighting ───────────────────────────── */

/** CAD-style lighting: soft fill from above and a light that travels with the camera. */
function Lights({ palette }: { palette: Palette }) {
  const head = useRef<THREE.DirectionalLight>(null);
  useFrame(({ camera }) => {
    head.current?.position.copy(camera.position);
  });
  return (
    <>
      <hemisphereLight args={[palette.dark ? '#c9d4e3' : '#ffffff', palette.dark ? '#2a3038' : '#b9b4aa', palette.dark ? 1.15 : 1.35]} />
      <ambientLight intensity={palette.dark ? 0.35 : 0.45} />
      <directionalLight ref={head} intensity={palette.dark ? 1.5 : 1.25} />
      <directionalLight position={[-300, 500, -200]} intensity={0.35} />
    </>
  );
}

/* ───────────────────────────── camera ───────────────────────────── */

const HOME = { azimuth: 0.42, polar: 0.96 };
const tmp = new THREE.Vector3();

function Rig({
  apiRef,
  groups,
  cameraKey,
  cameraNonce,
  demo,
  reducedMotion,
  onCamera,
  wrap,
}: SceneProps & { groups: MutableRefObject<Partial<Record<PartId, THREE.Group>>>; wrap: MutableRefObject<HTMLDivElement | null> }) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const size = useThree((st) => st.size);
  const arrived = useRef(false);
  const snap = useRef({ az: 0, polar: 0, dist: 0, target: new THREE.Vector3() });

  const takeSnap = useCallback(() => {
    const c = ref.current;
    if (!c) return;
    snap.current = { az: c.azimuthAngle, polar: c.polarAngle, dist: c.distance, target: c.getTarget(new THREE.Vector3()) };
  }, []);

  /**
   * Frames a box from a given direction: every corner is projected into the camera's frame and
   * the distance is the smallest that keeps all of them inside both the width and the height of
   * the view, so the fit is right for any panel shape.
   */
  const fitPoints = useCallback(
    (points: THREE.Vector3[], center: THREE.Vector3, azimuth: number, polar: number, animate: boolean, margin = 1.06) => {
      const c = ref.current;
      if (!c || !points.length) return Promise.resolve();
      const dir = new THREE.Vector3().setFromSphericalCoords(1, polar, azimuth);
      const forward = dir.clone().negate();
      // looking straight down, screen-up is −Z (Onshape's Top view: X right, Y up)
      const up = Math.abs(dir.y) > 0.999 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(forward, up).normalize();
      const screenUp = new THREE.Vector3().crossVectors(right, forward).normalize();
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const tanH = tanV * camera.aspect;
      let dist = 0;
      const v = new THREE.Vector3();
      for (const p of points) {
        v.copy(p).sub(center);
        const depth = v.dot(dir);
        dist = Math.max(dist, depth + Math.abs(v.dot(right)) / tanH, depth + Math.abs(v.dot(screenUp)) / tanV);
      }
      const pos = dir.multiplyScalar(dist * margin).add(center);
      return c.setLookAt(pos.x, pos.y, pos.z, center.x, center.y, center.z, animate && !reducedMotion);
    },
    [camera, reducedMotion],
  );

  const fitBox = useCallback(
    (box: THREE.Box3, azimuth: number, polar: number, animate: boolean, margin = 1.06) => {
      if (box.isEmpty()) return Promise.resolve();
      const corners: THREE.Vector3[] = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
      return fitPoints(corners, box.getCenter(new THREE.Vector3()), azimuth, polar, animate, margin);
    },
    [fitPoints],
  );

  const boxOf = useCallback(
    (ids: PartId[]) => {
      const box = new THREE.Box3();
      for (const id of ids) {
        const g = groups.current[id];
        if (g) box.union(new THREE.Box3().setFromObject(g));
      }
      return box;
    },
    [groups],
  );

  /** The whole workspace, from the usual three-quarter view, with room above for the name tags. */
  const home = useCallback(
    (animate: boolean, azimuth = HOME.azimuth, polar = HOME.polar) => {
      const box = boxOf(['next', 'learn', 'practice', 'progress', 'work']);
      box.max.y += 26;
      return fitBox(box, azimuth, polar, animate, 1.02);
    },
    [boxOf, fitBox],
  );

  const applyKey = useCallback(
    (key: CameraKey, animate: boolean) => {
      switch (key) {
        case 'home':
          return home(animate);
        case 'next':
          return fitBox(boxOf(['next']), HOME.azimuth, 0.95, animate, 2.6);
        case 'cad-iso': {
          // the corners of the three default planes, centred on the origin
          const h = PLANE_SIZE / 2;
          const pts = [-h, h].flatMap((a) => [-h, h].flatMap((b) => [new THREE.Vector3(a, 0, b), new THREE.Vector3(a, b, 0), new THREE.Vector3(0, a, b)]));
          return fitPoints(pts, new THREE.Vector3(0, 0, 0), HOME.azimuth, 1.0, animate, 1.04);
        }
        case 'cad-top':
          // straight down at the sketch with its dimensions: Onshape's view normal to the sketch
          return fitBox(new THREE.Box3(new THREE.Vector3(-12, 0, -TAG.wid - 12), new THREE.Vector3(TAG.len + 12, 0, 12)), 0, 0.0001, animate, 1.08);
        case 'cad-part':
          return fitBox(new THREE.Box3(new THREE.Vector3(0, 0, -TAG.wid), new THREE.Vector3(TAG.len, demo.depth, 0)), HOME.azimuth, 0.92, animate, 1.35);
      }
    },
    [home, fitBox, fitPoints, boxOf, demo.depth],
  );

  // configure the mouse and touch mapping once
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.mouseButtons.left = ACTION.ROTATE;
    c.mouseButtons.middle = ACTION.TRUCK;
    c.mouseButtons.right = ACTION.ROTATE;
    c.mouseButtons.wheel = ACTION.DOLLY;
    c.touches.one = ACTION.TOUCH_ROTATE;
    c.touches.two = ACTION.TOUCH_DOLLY_TRUCK;
    c.touches.three = ACTION.TOUCH_TRUCK;
    c.dollyToCursor = true;
    c.minDistance = 25;
    c.maxDistance = 2600;
    c.smoothTime = 0.28;
    c.draggingSmoothTime = 0.06;
  }, []);

  // Ctrl + right-drag and Shift + drag pan. Decided as each drag starts (before camera-controls sees it).
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onDown = (e: PointerEvent) => {
      const c = ref.current;
      if (!c || e.pointerType !== 'mouse') return;
      c.mouseButtons.left = e.shiftKey ? ACTION.TRUCK : ACTION.ROTATE;
      c.mouseButtons.right = e.ctrlKey || e.shiftKey ? ACTION.TRUCK : ACTION.ROTATE;
    };
    el.addEventListener('pointerdown', onDown, true);
    return () => el.removeEventListener('pointerdown', onDown, true);
  }, [wrap]);

  // first view: ease in from further out (the moment of "entering" the workspace)
  useEffect(() => {
    if (arrived.current || !ref.current) return;
    arrived.current = true;
    if (cameraKey === 'home' && !reducedMotion) {
      void home(false, HOME.azimuth + 0.5, HOME.polar - 0.18);
      ref.current.dolly(-ref.current.distance * 0.45, false);
      requestAnimationFrame(() => void home(true).then(takeSnap));
    } else {
      void applyKey(cameraKey, false).then(takeSnap);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // move when the tutorial (or the toolbar) asks for another framing
  const firstKey = useRef(true);
  useEffect(() => {
    if (firstKey.current) {
      firstKey.current = false;
      return;
    }
    void applyKey(cameraKey, true).then(takeSnap);
  }, [cameraKey, cameraNonce, applyKey, takeSnap]);

  // keep the framing when the panel is resized (full view, window size)
  const lastSize = useRef(size);
  useEffect(() => {
    const before = lastSize.current;
    lastSize.current = size;
    if (Math.abs(before.width - size.width) + Math.abs(before.height - size.height) > 40) void applyKey(cameraKey, false).then(takeSnap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  // the API the surrounding HTML uses
  useEffect(() => {
    apiRef.current = {
      fit: () => void (demo.on ? applyKey(demo.extruded ? 'cad-part' : 'cad-iso', true) : home(true)).then(takeSnap),
      view: (dir) => {
        const c = ref.current;
        if (!c) return;
        const target = c.getTarget(new THREE.Vector3());
        const d = new THREE.Vector3(...dir).normalize();
        if (Math.abs(d.y) > 0.999) d.set(0, Math.sign(d.y), 0.0004).normalize();
        const pos = tmp.copy(d).multiplyScalar(c.distance).add(target);
        void c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, !reducedMotion).then(takeSnap);
      },
      flyTo: (id) => {
        const g = groups.current[id];
        const c = ref.current;
        if (!g || !c) return Promise.resolve();
        const polar = THREE.MathUtils.clamp(c.polarAngle, 0.75, 1.15);
        const moving = fitBox(new THREE.Box3().setFromObject(g), c.azimuthAngle, polar, true, 1.9);
        if (reducedMotion) return Promise.resolve();
        return Promise.race([moving, new Promise<void>((r) => setTimeout(r, 750))]);
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, applyKey, home, fitBox, demo.on, demo.extruded, reducedMotion, takeSnap, groups]);

  /** Report what the user just did with the view (the tutorial watches for these). */
  const report = useCallback(() => {
    const c = ref.current;
    if (!c) return;
    const s0 = snap.current;
    const dAngle = Math.abs(c.azimuthAngle - s0.az) + Math.abs(c.polarAngle - s0.polar);
    const dDist = Math.abs(c.distance - s0.dist) / Math.max(1, s0.dist);
    const dTarget = c.getTarget(tmp).distanceTo(s0.target) / Math.max(1, s0.dist);
    let kind: CameraAction | null = null;
    if (dAngle > 0.3) kind = 'orbit';
    else if (dDist > 0.12) kind = 'zoom';
    else if (dTarget > 0.05 && dDist < 0.04 && dAngle < 0.05) kind = 'pan';
    if (kind) {
      onCamera(kind);
      takeSnap();
    }
  }, [onCamera, takeSnap]);

  return <CameraControls ref={ref} makeDefault onControlStart={takeSnap} onControl={report} />;
}

/* ───────────────────────────── view cube ───────────────────────────── */

function ViewCube({ palette, apiRef, onViewCube, drop }: { palette: Palette; apiRef: MutableRefObject<SceneApi | null>; onViewCube: () => void; drop: number }) {
  const colors = useMemo(
    () => (palette.dark ? { color: '#1b2c43', textColor: '#e3e9f0', strokeColor: '#5c6f86' } : { color: '#ffffff', textColor: '#5c420f', strokeColor: '#cdb98a' }),
    [palette.dark],
  );
  return (
    <GizmoHelper alignment="top-right" margin={[62, 62 + drop]}>
      <group scale={0.92}>
        <GizmoViewcube
          {...colors}
          hoverColor={palette.hi}
          font='700 25px "Inter Variable", Inter, Arial, sans-serif'
          onClick={(e) => {
            e.stopPropagation();
            // faces report their normal; edges and corners sit at their direction from the centre
            const o = e.object.position;
            const dir = o.lengthSq() > 1e-6 ? o.clone().normalize() : (e.face?.normal.clone() ?? new THREE.Vector3(0, 0, 1));
            apiRef.current?.view([dir.x, dir.y, dir.z]);
            onViewCube();
            return null;
          }}
        />
      </group>
    </GizmoHelper>
  );
}
