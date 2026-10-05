'use client';

/**
 * The jet from the logo in 3D, beside the sign-in and sign-up forms. It turns slowly on a faint
 * construction circle; drag to turn it yourself (the view stays above the jet and the zoom stays
 * close to the starting framing), and it carries on turning a moment after you let go.
 *
 * Kept light: one part built in a worker (part.ts), drawn only while on screen, at most 1.5×
 * pixel density, still when the visitor prefers reduced motion.
 */
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { jetModel } from '@/lib/model3d/jet';
import { SketchSpinner } from '../shell/CadLoader';
import { usePalette, type Palette } from '../workspace/palette';
import { AdaptiveResolution } from './AdaptiveResolution';
import { disposeLines, edgeLines, sharedBodyMaterial, useParts, type Part } from './part';
import s from './model3d.module.css';

const { ACTION } = CameraControlsImpl;
const JET = [jetModel()];
const SPIN = 0.16; // radians per second
const HOVER = 18; // mm between the construction circle and the underside of the jet

function noReducedMotion() {
  return typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function JetShowcase() {
  const wrap = useRef<HTMLDivElement>(null);
  const part = useParts(JET)?.[0] ?? null;
  const motion = useSyncExternalStore(
    () => () => {},
    noReducedMotion,
    () => false,
  );
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => setOnScreen(e.some((x) => x.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className={s.jet} role="img" aria-label="3D model of the CADEMY jet. Drag to turn it." onContextMenu={(e) => e.preventDefault()}>
      <Canvas frameloop={motion && onScreen && part ? 'always' : 'demand'} flat dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} camera={{ fov: 26, near: 1, far: 20000, position: [260, 170, 330] }}>
        {part ? <Jet part={part} motion={motion} /> : null}
        <AdaptiveResolution />
      </Canvas>
      {part ? null : (
        <span className={s.viewerLoading}>
          <SketchSpinner />
        </span>
      )}
    </div>
  );
}

function Jet({ part, motion }: { part: Part; motion: boolean }) {
  const palette = usePalette();
  const size = useThree((st) => st.size);
  const turn = useRef<THREE.Group>(null);
  const float = useRef<THREE.Group>(null);
  const idleSince = useRef(0);
  const dragging = useRef(false);

  const material = sharedBodyMaterial(palette.part);
  const lines = useMemo(() => edgeLines(part.edges, palette.edge, 1.2, new THREE.Vector2(1, 1)), [part.edges, palette.edge]);
  useEffect(() => {
    (lines.material as unknown as { resolution: THREE.Vector2 }).resolution.set(size.width, size.height);
  }, [lines, size.width, size.height]);
  useEffect(() => () => disposeLines(lines), [lines]);

  const onDrag = useCallback((d: boolean, at: number) => {
    dragging.current = d;
    idleSince.current = at;
  }, []);

  useFrame(({ clock }, dt) => {
    if (!motion) return;
    const t = clock.elapsedTime;
    if (float.current) float.current.position.y = HOVER + Math.sin(t * 0.8) * 2.5;
    // keeps turning, except while (and just after) the visitor turns it
    if (turn.current && !dragging.current && t - idleSince.current > 1.5) turn.current.rotation.y += Math.min(dt, 0.05) * SPIN;
  });

  const radius = Math.max(part.size.x, part.size.z) * 0.62;
  return (
    <>
      <Lights palette={palette} />
      <Construction radius={radius} palette={palette} />
      <group ref={float} position={[0, HOVER, 0]}>
        {/* a slight bank, as if turning */}
        <group ref={turn} rotation={[0, 0.6, 0]}>
          <group rotation={[0.09, 0, 0]}>
            <mesh geometry={part.geometry} material={material} />
            <primitive object={lines} />
          </group>
        </group>
      </group>
      <Rig part={part} onDrag={onDrag} />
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
      <directionalLight ref={head} intensity={palette.dark ? 1.45 : 1.2} />
    </>
  );
}

/** A faint construction circle with centre lines under the jet, like the circle in the logo. */
function Construction({ radius, palette }: { radius: number; palette: Palette }) {
  const geometry = useMemo(() => {
    const pts: number[] = [];
    const n = 96;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      pts.push(Math.cos(a0) * radius, 0, Math.sin(a0) * radius, Math.cos(a1) * radius, 0, Math.sin(a1) * radius);
    }
    const r = radius * 1.12;
    pts.push(-r, 0, 0, r, 0, 0, 0, 0, -r, 0, 0, r);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={palette.hi} transparent opacity={palette.dark ? 0.35 : 0.45} />
    </lineSegments>
  );
}

function Rig({ part, onDrag }: { part: Part; onDrag: (dragging: boolean, at: number) => void }) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const size = useThree((st) => st.size);
  const clock = useThree((st) => st.clock);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    // fit the jet (span and length) and its construction circle, from a three-quarter view above
    // the circle lies below the jet's centre (where the camera aims), so its edge is further out
    const centre = HOVER + part.size.y / 2;
    const r = Math.max(Math.hypot(part.size.x, part.size.z) / 2 + 12, Math.hypot(Math.max(part.size.x, part.size.z) * 0.62 * 1.12, centre) + 6);
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const fov = Math.min(vFov, 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect));
    const dist = r / Math.sin(fov / 2);
    const target = new THREE.Vector3(0, centre, 0);
    const pos = new THREE.Vector3(0.55, 0.95, 0.62).normalize().multiplyScalar(dist).add(target);
    void c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, false);
    // within limits: turn freely round it, stay above it, zoom only a little either way
    c.minDistance = dist * 0.7;
    c.maxDistance = dist * 1.35;
    c.minPolarAngle = Math.PI * 0.18;
    c.maxPolarAngle = Math.PI * 0.47;
  }, [part, camera, size.width, size.height]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.mouseButtons.left = ACTION.ROTATE;
    c.mouseButtons.right = ACTION.ROTATE;
    c.mouseButtons.middle = ACTION.NONE;
    c.mouseButtons.wheel = ACTION.DOLLY;
    c.touches.one = ACTION.TOUCH_ROTATE;
    c.touches.two = ACTION.TOUCH_DOLLY;
    c.touches.three = ACTION.NONE;
    c.smoothTime = 0.3;
    const start = () => onDrag(true, clock.elapsedTime);
    const end = () => onDrag(false, clock.elapsedTime);
    c.addEventListener('controlstart', start);
    c.addEventListener('controlend', end);
    return () => {
      c.removeEventListener('controlstart', start);
      c.removeEventListener('controlend', end);
    };
  }, [onDrag, clock]);

  return <CameraControls ref={ref} makeDefault />;
}
