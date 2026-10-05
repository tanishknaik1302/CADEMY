'use client';

/**
 * A row of floating platforms, each carrying one to three parts, for the Learn pages (levels,
 * modules) and the landing page. Same feel as Home's
 * workspace: drag to look around, hover to identify, click to fly in and open. Parts are
 * shown at a common size so small and large parts read equally well.
 */
import { CameraControls, CameraControlsImpl, Edges } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { ModelSpec } from '@/lib/model3d/spec';
import { usePalette, type Palette } from '../workspace/palette';
import { AdaptiveResolution } from './AdaptiveResolution';
import { disposeLines, edgeLines, sharedBodyMaterial, useParts, type Part as BuiltPart } from './part';
import s from './model3d.module.css';

const { ACTION } = CameraControlsImpl;

export interface StageItem {
  id: string;
  title: string;
  sub?: string;
  href?: string;
  /** Up to three parts sit on the platform. */
  specs: ModelSpec[];
  /** Marks the learner's current level or module. */
  current?: boolean;
  /** Shown instead of parts when there are none to show. */
  empty?: string;
  /** A third line on the tag, e.g. what to do next there. */
  note?: string;
  /** A short state on the tag ("Done", "Next"). */
  badge?: string;
}

const PLATFORM = { w: 64, d: 46, h: 3 };
const SPACING = 112; // left to right
const ROW_SPACING = 140; // front to back, when the platforms take more than one row

/**
 * Platforms per row. A tall stage (a page's menu) uses its height: up to three in a row, then
 * rows of three (five or six) or four. A wide, short stage keeps one row up to six. Never more
 * than `maxCols`, so on a narrow screen each name tag has room.
 */
function columns(n: number, tall: boolean, maxCols: number) {
  const natural = !tall ? (n <= 6 ? Math.max(1, n) : 4) : n <= 3 ? Math.max(1, n) : n === 4 ? 2 : n <= 6 ? 3 : 4;
  return Math.max(1, Math.min(natural, maxCols));
}

/** Where each platform floats: rows centred left to right, the first row at the back. */
function layout(n: number, tall: boolean, maxCols: number) {
  const cols = columns(n, tall, maxCols);
  const rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const c = i - r * cols;
    const rowSpacing = cols <= 2 ? ROW_SPACING * 1.4 : ROW_SPACING;
    return new THREE.Vector3((c - (inRow - 1) / 2) * SPACING, 0, (r - (rows - 1) / 2) * rowSpacing);
  });
}
const PART_SIZE = 30; // the largest dimension of each part on its platform

function noReducedMotion() {
  return typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function coarsePointer() {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
}

export interface FloatingStageProps {
  items: StageItem[];
  interactive?: boolean;
  tall?: boolean;
  /**
   * Fills its (fixed, full-window) parent instead of sitting in the page. `insetTop` and
   * `insetBottom` are the pixels covered by the title and links over the scene: the platforms
   * are framed in the space between, and the wheel zooms, since there is no page to scroll.
   */
  full?: boolean;
  insetTop?: number;
  insetBottom?: number;
}

export default function FloatingStage({ items, interactive = true, tall = false, full = false, insetTop = 0, insetBottom = 0 }: FloatingStageProps) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const motion = useSyncExternalStore(
    () => () => {},
    noReducedMotion,
    () => false,
  );
  const touch = useSyncExternalStore(
    () => () => {},
    coarsePointer,
    () => false,
  );
  // only animate while the stage is on screen
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => setOnScreen(e.some((x) => x.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const flyToRef = useRef<((id: string) => Promise<void>) | null>(null);
  const open = useCallback(
    async (id: string) => {
      const item = items.find((x) => x.id === id);
      if (!item?.href || opening) return;
      setOpening(id);
      router.prefetch(item.href);
      await flyToRef.current?.(id);
      router.push(item.href);
    },
    [items, opening, router],
  );

  const labelEls = useRef(new Map<string, HTMLElement>());
  // tags follow the camera, which is still most of the time: only changed positions are written
  const placed = useRef(new Map<string, string>());
  // each tag's width, kept by a ResizeObserver, so a tag near an edge can be kept inside the stage
  const tagWidths = useRef(new Map<string, number>());
  // the tallest tag, so a narrow stage can keep that much room clear above the top row; it only
  // grows (rounded up), so the reframing it causes cannot feed back into a loop
  const [tagRoom, setTagRoom] = useState(0);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const widths = tagWidths.current;
    const done = placed.current;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const key = (e.target as HTMLElement).dataset.key ?? '';
        widths.set(key, e.borderBoxSize?.[0]?.inlineSize ?? (e.target as HTMLElement).getBoundingClientRect().width);
        done.delete(key);
        const h = Math.ceil((e.borderBoxSize?.[0]?.blockSize ?? (e.target as HTMLElement).getBoundingClientRect().height) / 8) * 8;
        setTagRoom((prev) => (h > prev ? h : prev));
      }
    });
    el.querySelectorAll<HTMLElement>('[data-key]').forEach((tag) => ro.observe(tag));
    return () => ro.disconnect();
  }, [items]);
  const tagMax = useRef('');
  /** The widest a tag may be: a little less than the distance between neighbouring platforms. */
  const setTagMax = useCallback((px: number) => {
    const v = `${Math.round(px)}px`;
    if (tagMax.current === v || !wrap.current) return;
    tagMax.current = v;
    wrap.current.style.setProperty('--tag-max', v);
  }, []);
  const place = useCallback((key: string, rawX: number, y: number, visible: boolean, stageW: number) => {
    const el = labelEls.current.get(key);
    if (!el) return;
    const half = (tagWidths.current.get(key) ?? 0) / 2;
    const x = half ? Math.min(Math.max(rawX, half + 6), stageW - half - 6) : rawX;
    const at = visible ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)` : 'hidden';
    if (placed.current.get(key) === at) return;
    placed.current.set(key, at);
    if (visible) el.style.transform = at;
    el.style.visibility = visible ? '' : 'hidden';
  }, []);

  return (
    <div
      ref={wrap}
      data-touch={touch || undefined}
      // on a phone two platforms fit across; the stage grows with the rows (see .stageTall)
      style={{ cursor: hovered && interactive ? 'pointer' : undefined, ['--rows' as string]: Math.ceil(items.length / 2), ['--inset-bottom' as string]: `${insetBottom}px` }}
      className={full ? `${s.stage} ${s.stageFull}` : tall ? `${s.stage} ${s.stageTall}` : s.stage}
      onContextMenu={(e) => {
        if (!(e.target as HTMLElement).closest('a')) e.preventDefault();
      }}
    >
      <Canvas frameloop={motion && onScreen ? 'always' : 'demand'} flat dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} camera={{ fov: 28, near: 1, far: 20000, position: [0, 260, 520] }}>
        <Contents
          items={items}
          interactive={interactive}
          motion={motion}
          hovered={hovered}
          opening={opening}
          tall={tall || full}
          full={full}
          insetTop={insetTop}
          insetBottom={insetBottom}
          tagRoom={tagRoom}
          onHover={setHovered}
          onOpen={(id) => void open(id)}
          flyToRef={flyToRef}
          place={place}
          setTagMax={setTagMax}
          touch={touch}
          wrap={wrap}
        />
        <AdaptiveResolution />
      </Canvas>
      {
        <div className={s.labels}>
          {items.map((it) => (
            <div
              key={it.id}
              className={s.label}
              ref={(el) => {
                if (el) labelEls.current.set(it.id, el);
                else labelEls.current.delete(it.id);
              }}
            >
              <div className={s.labelInner}>
                <Link
                  href={it.href ?? '#'}
                  prefetch={false}
                  className={s.tag}
                  data-key={it.id}
                  aria-label={[it.title, it.sub, it.note, it.current ? 'You are here' : it.badge].filter(Boolean).join(', ')}
                  data-state={opening === it.id ? 'active' : hovered === it.id ? 'hover' : it.current ? 'current' : 'idle'}
                  onPointerEnter={() => setHovered(it.id)}
                  onPointerLeave={() => setHovered(null)}
                  onClick={(e) => {
                    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    void open(it.id);
                  }}
                >
                  <span className={s.tagName}>{it.title}</span>
                  {it.sub ? <span className={s.tagSub}>{it.sub}</span> : null}
                  {it.note || it.current || it.badge ? (
                    <span className={s.tagLine}>
                      {it.note ? <span className={s.tagSub}>{it.note}</span> : null}
                      {it.current ? <span className={s.tagCurrent}>You are here</span> : it.badge ? <span className={s.tagCurrent}>{it.badge}</span> : null}
                    </span>
                  ) : null}
                </Link>
              </div>
            </div>
          ))}
        </div>
      }
      {interactive ? (
        <p className={s.stageHint}>
          {opening
            ? 'Opening…'
            : touch
              ? 'Swipe to scroll · Two fingers to turn · Tap a platform to open it'
              : `Drag to look around · ${full ? 'Scroll' : 'Ctrl + scroll'} to zoom · Click a platform to open it`}
        </p>
      ) : null}
    </div>
  );
}

interface ContentsProps {
  items: StageItem[];
  tall: boolean;
  full: boolean;
  insetTop: number;
  insetBottom: number;
  /** Height in px of the tallest name tag. */
  tagRoom: number;
  interactive: boolean;
  motion: boolean;
  hovered: string | null;
  opening: string | null;
  onHover: (id: string | null) => void;
  onOpen: (id: string) => void;
  flyToRef: MutableRefObject<((id: string) => Promise<void>) | null>;
  place: (key: string, x: number, y: number, visible: boolean, stageW: number) => void;
  setTagMax: (px: number) => void;
  touch: boolean;
  wrap: MutableRefObject<HTMLDivElement | null>;
}

function Contents(props: ContentsProps) {
  const { items, hovered, opening, onHover, onOpen, interactive, motion } = props;
  const palette = usePalette();
  // a column needs about 180 px of stage for its name tag
  const width = useThree((st) => st.size.width);
  const maxCols = Math.max(2, Math.floor(width / 180));
  const positions = useMemo(() => layout(items.length, props.tall, maxCols), [items.length, props.tall, maxCols]);
  return (
    <>
      <Lights palette={palette} />
      {items.map((it, i) => (
        <Platform
          key={it.id}
          item={it}
          position={positions[i]!}
          phase={i * 1.3}
          motion={motion}
          palette={palette}
          state={opening === it.id ? 'active' : hovered === it.id ? 'hover' : it.current ? 'current' : 'idle'}
          onHover={interactive ? onHover : undefined}
          onOpen={interactive ? onOpen : undefined}
        />
      ))}
      <Rig {...props} positions={positions} />
      <Projector items={items} positions={positions} place={props.place} setTagMax={props.setTagMax} />
    </>
  );
}

function Lights({ palette }: { palette: Palette }) {
  const head = useRef<THREE.DirectionalLight>(null);
  useFrame(({ camera }) => head.current?.position.copy(camera.position));
  return (
    <>
      <hemisphereLight args={[palette.dark ? '#c9d4e3' : '#ffffff', palette.dark ? '#2a3038' : '#b9b4aa', palette.dark ? 1.15 : 1.35]} />
      <ambientLight intensity={palette.dark ? 0.35 : 0.45} />
      <directionalLight ref={head} intensity={palette.dark ? 1.4 : 1.2} />
    </>
  );
}

type PlatformState = 'idle' | 'hover' | 'active' | 'current';

function Platform({
  item,
  position,
  phase,
  motion,
  palette,
  state,
  onHover,
  onOpen,
}: {
  item: StageItem;
  position: THREE.Vector3;
  phase: number;
  motion: boolean;
  palette: Palette;
  state: PlatformState;
  onHover?: (id: string | null) => void;
  onOpen?: (id: string) => void;
}) {
  const float = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const lit = state === 'hover' || state === 'active';
  const deckColor = useMemo(() => {
    const base = new THREE.Color(palette.dark ? '#1d2f48' : '#f3efe6');
    return `#${(lit ? base.lerp(new THREE.Color(palette.hi), 0.25) : base).getHexString()}`;
  }, [palette.dark, palette.hi, lit]);
  const edge = lit || state === 'current' ? palette.hi : palette.dark ? '#4c6280' : '#cbbf9f';

  useFrame(({ clock }, dt) => {
    if (!motion) return;
    const t = clock.elapsedTime;
    if (float.current) float.current.position.y = Math.sin(t * 0.9 + phase) * 2.2;
    if (turn.current && lit) turn.current.rotation.y += dt * (lit ? 0.6 : 0.25);
  });

  // parts are built in workers and appear together once all of the platform's are ready
  const specs = useMemo(() => item.specs.slice(0, 3), [item.specs]);
  const built = useParts(specs);
  const parts = useMemo(() => (built ? layoutParts(built) : []), [built]);

  const handlers = onOpen
    ? {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover?.(item.id);
        },
        onPointerOut: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover?.(null);
        },
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (e.delta > 5 || e.nativeEvent.button !== 0) return;
          onOpen(item.id);
        },
      }
    : {};

  return (
    <group position={position} {...handlers}>
      <group ref={float}>
        {/* the platform: a thin deck with a darker rim */}
        <mesh position={[0, -PLATFORM.h / 2, 0]}>
          <boxGeometry args={[PLATFORM.w, PLATFORM.h, PLATFORM.d]} />
          <meshStandardMaterial color={deckColor} roughness={0.7} metalness={0.05} transparent opacity={0.96} />
          <Edges threshold={15} color={edge} lineWidth={lit ? 1.8 : 1.1} />
        </mesh>
        <group ref={turn}>
          {parts.map((p, i) => (
            <Part key={i} part={p.part} x={p.x} scale={p.scale} palette={palette} lit={lit} />
          ))}
        </group>
      </group>
    </group>
  );
}

/**
 * Sizes and places up to three parts side by side on a platform: each is scaled to a common
 * size (so a washer and a tray read equally well), then the row is shrunk if it would not fit.
 */
function layoutParts(built: BuiltPart[]) {
  const GAP = 5;
  const target = PART_SIZE * (built.length === 1 ? 1.25 : built.length === 2 ? 1 : 0.8);
  const sized = built.map((part) => {
    const dims = part.size;
    const k = target / Math.max(dims.x, dims.y, dims.z, 1);
    return { part, k, w: dims.x * k, d: dims.z * k };
  });
  const row = sized.reduce((sum, p) => sum + p.w, 0) + GAP * Math.max(0, sized.length - 1);
  const deepest = Math.max(0, ...sized.map((p) => p.d));
  const fit = Math.min(1, (PLATFORM.w - 6) / Math.max(row, 1), (PLATFORM.d - 6) / Math.max(deepest, 1));
  let x = (-row * fit) / 2;
  return sized.map((p) => {
    const at = x + (p.w * fit) / 2;
    x += (p.w + GAP) * fit;
    return { part: p.part, x: at, scale: p.k * fit };
  });
}

function Part({ part, x, scale, palette, lit }: { part: BuiltPart; x: number; scale: number; palette: Palette; lit: boolean }) {
  const size = useThree((st) => st.size);
  const { geometry, edges } = part;
  const color = useMemo(() => (lit ? `#${new THREE.Color(palette.part).lerp(new THREE.Color(palette.hi), 0.3).getHexString()}` : palette.part), [lit, palette.part, palette.hi]);
  const material = sharedBodyMaterial(color);
  const lines = useMemo(() => edgeLines(edges, palette.edge, 1.1, new THREE.Vector2(1, 1)), [edges, palette.edge]);
  useEffect(() => {
    (lines.material as unknown as { resolution: THREE.Vector2 }).resolution.set(size.width, size.height);
  }, [lines, size.width, size.height]);
  useEffect(() => () => disposeLines(lines), [lines]);
  return (
    <group position={[x, 0, 0]} scale={scale}>
      <mesh geometry={geometry} material={material} />
      <primitive object={lines} />
    </group>
  );
}

/** Keeps each platform's name tag above it on screen. */
function Projector({
  items,
  positions,
  place,
  setTagMax,
}: {
  items: StageItem[];
  positions: THREE.Vector3[];
  place: (key: string, x: number, y: number, visible: boolean, stageW: number) => void;
  setTagMax: (px: number) => void;
}) {
  const v = useMemo(() => new THREE.Vector3(), []);
  const lift = useMemo(() => new THREE.Vector3(0, 46, 0), []);
  const xs = useMemo(() => new Float64Array(items.length), [items.length]);
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => invalidate(), [items, invalidate]);
  useFrame(({ camera, size }) => {
    items.forEach((it, i) => {
      v.copy(positions[i]!).add(lift).project(camera);
      xs[i] = (v.x * 0.5 + 0.5) * size.width;
      place(it.id, xs[i]!, (-v.y * 0.5 + 0.5) * size.height, v.z > -1 && v.z < 1, size.width);
    });
    // neighbours in a row sit at the same depth; the closest pair sets how wide a tag may be
    let gap = size.width - 16;
    for (let i = 0; i + 1 < positions.length; i++) if (positions[i]!.z === positions[i + 1]!.z) gap = Math.min(gap, Math.abs(xs[i + 1]! - xs[i]!) - 12);
    setTagMax(Math.max(96, Math.min(240, gap)));
  });
  return null;
}

function Rig({ items, interactive, flyToRef, positions, wrap, touch, full, tagRoom, insetTop: outerTop, insetBottom: outerBottom }: ContentsProps & { positions: THREE.Vector3[] }) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const size = useThree((st) => st.size);
  const invalidate = useThree((st) => st.invalidate);
  // On a narrow stage the name tags and the hint line are large next to the scene: keep screen
  // space clear for them (above the top row's tags, below for the hint) rather than guessing in 3D.
  const narrow = !full && size.width < 600;
  const insetTop = outerTop + (narrow ? Math.max(56, tagRoom - 16) : 0);
  const insetBottom = outerBottom + (narrow ? 46 : 0);

  // the view's centre sits in the middle of the space left between the title and the links
  useEffect(() => {
    const shift = Math.round((insetTop - insetBottom) / 2);
    if (shift) camera.setViewOffset(size.width, size.height, 0, -shift, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    invalidate();
    return () => {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
  }, [camera, invalidate, size.width, size.height, insetTop, insetBottom]);

  const frameAll = useCallback(
    (animate: boolean) => {
      const c = ref.current;
      if (!c) return;
      const rows = new Set(positions.map((p) => p.z)).size;
      // several rows are seen from higher up, so the back row shows over the front one
      // (and from higher still for three rows or more, so the back rows do not shrink much)
      const dir = new THREE.Vector3(0, rows > 2 ? 1.5 : rows > 1 ? 0.95 : 0.42, 1).normalize();
      const target = new THREE.Vector3(0, 14, 0);
      // fit every platform's corners, its parts and the space for its tag, in perspective: the
      // front row is nearer, so it needs more room than the back row
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
      const up = new THREE.Vector3().crossVectors(dir, right).normalize();
      const open = size.height > 0 ? Math.max(0.35, (size.height - insetTop - insetBottom) / size.height) : 1;
      const tanFull = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const tanV = tanFull * open;
      const tanH = tanFull * camera.aspect;
      const v = new THREE.Vector3();
      let dist = 0;
      // taller tags (a "Next: …" line, "You are here") need more room above
      positions.forEach((p, i) => {
        const tagTop = items[i]?.note || items[i]?.current ? 104 : 76;
        const pts: [number, number, number][] = [];
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [-PLATFORM.h, PART_SIZE * 1.3]) pts.push([p.x + (sx * PLATFORM.w) / 2, y, p.z + (sz * PLATFORM.d) / 2]);
        for (const sx of [-1, 1]) pts.push([p.x + sx * 44, tagTop, p.z]); // the tag above
        pts.push([p.x, -24, p.z + PLATFORM.d / 2]); // room below for the hint line
        for (const [x, y, z] of pts) {
          v.set(x, y, z).sub(target);
          const depth = v.dot(dir);
          dist = Math.max(dist, depth + Math.abs(v.dot(right)) / tanH, depth + Math.abs(v.dot(up)) / tanV);
        }
      });
      dist *= 1.04;
      const pos = dir.multiplyScalar(dist).add(target);
      void c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, animate);
    },
    [camera, positions, items, size.height, insetTop, insetBottom],
  );

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.mouseButtons.left = interactive ? ACTION.ROTATE : ACTION.NONE;
    c.mouseButtons.middle = interactive ? ACTION.TRUCK : ACTION.NONE;
    c.mouseButtons.right = interactive ? ACTION.ROTATE : ACTION.NONE;
    // the wheel scrolls the page; Ctrl/Cmd + wheel (and a trackpad pinch) zooms (see below).
    // In full view there is no page to scroll, so the wheel zooms.
    c.mouseButtons.wheel = full ? ACTION.DOLLY : ACTION.NONE;
    // on touch screens one finger scrolls the page and two turn the stage
    c.touches.one = interactive && !touch ? ACTION.TOUCH_ROTATE : ACTION.NONE;
    c.touches.two = interactive ? (touch ? ACTION.TOUCH_DOLLY_ROTATE : ACTION.TOUCH_DOLLY_TRUCK) : ACTION.NONE;
    c.dollyToCursor = true;
    c.smoothTime = 0.3;
    // keep the view from going under the platforms
    c.maxPolarAngle = Math.PI * 0.49;
  }, [interactive, touch, full]);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !interactive) return;
    const onDown = (e: PointerEvent) => {
      const c = ref.current;
      if (!c || e.pointerType !== 'mouse') return;
      c.mouseButtons.left = e.shiftKey ? ACTION.TRUCK : ACTION.ROTATE;
      c.mouseButtons.right = e.ctrlKey || e.shiftKey ? ACTION.TRUCK : ACTION.ROTATE;
    };
    const onWheel = (e: WheelEvent) => {
      const c = ref.current;
      if (c && !full) c.mouseButtons.wheel = e.ctrlKey || e.metaKey ? ACTION.DOLLY : ACTION.NONE;
    };
    el.addEventListener('pointerdown', onDown, true);
    el.addEventListener('wheel', onWheel, { capture: true, passive: true });
    return () => {
      el.removeEventListener('pointerdown', onDown, true);
      el.removeEventListener('wheel', onWheel, true);
    };
  }, [wrap, interactive, full]);

  useEffect(() => frameAll(false), [frameAll, size.width, size.height]);

  useEffect(() => {
    flyToRef.current = async (id: string) => {
      const c = ref.current;
      const i = items.findIndex((x) => x.id === id);
      if (!c || i < 0) return;
      const p = positions[i]!;
      const moving = c.setLookAt(p.x, 70, p.z + 120, p.x, 12, p.z, !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      await Promise.race([moving, new Promise<void>((r) => setTimeout(r, 700))]);
    };
    return () => {
      flyToRef.current = null;
    };
  }, [flyToRef, items, positions]);

  return <CameraControls ref={ref} makeDefault />;
}
