'use client';

/**
 * An interactive 3D view of a project's part, beside its drawing on the project page.
 * Mouse as in Onshape (right-drag rotates, middle or Ctrl+right-drag pans, the wheel zooms to
 * the cursor; left-drag also rotates), a view cube, and Fit. Loaded only in the browser.
 */
import { CameraControls, CameraControlsImpl, GizmoHelper, GizmoViewcube } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ModelSpec } from '@/lib/model3d/spec';
import { usePalette, type Palette } from '../workspace/palette';
import { SketchSpinner } from '../shell/CadLoader';
import { AdaptiveResolution } from './AdaptiveResolution';
import { bodyMaterial, disposeLines, edgeLines, useParts, type Part } from './part';
import s from './model3d.module.css';

const { ACTION } = CameraControlsImpl;

export default function ModelViewer({ spec, label }: { spec: ModelSpec; label: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [nonce, setNonce] = useState(0);
  const specs = useMemo(() => [spec], [spec]);
  const part = useParts(specs)?.[0] ?? null;
  return (
    <div className={s.viewer}>
      <div ref={wrap} className={s.viewerCanvas} onContextMenu={(e) => e.preventDefault()} role="img" aria-label={`3D model of ${label}`}>
        <Canvas frameloop="demand" flat dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} camera={{ fov: 28, near: 0.5, far: 20000, position: [200, 160, 240] }}>
          {part ? <Model part={part} nonce={nonce} wrap={wrap} /> : null}
          <AdaptiveResolution />
        </Canvas>
        {part ? null : (
          <span className={s.viewerLoading}>
            <SketchSpinner />
          </span>
        )}
      </div>
      <div className={s.viewerBar}>
        <span className={s.viewerHint}>Drag to rotate · Middle-drag or Ctrl+right-drag to pan · Scroll to zoom</span>
        <button type="button" className={`${s.viewerButton} drafted`} onClick={() => setNonce((n) => n + 1)}>
          Fit
        </button>
      </div>
      {spec.note ? <p className={s.viewerNote}>{spec.note}</p> : null}
    </div>
  );
}

function Model({ part, nonce, wrap }: { part: Part; nonce: number; wrap: React.RefObject<HTMLDivElement | null> }) {
  const palette = usePalette();
  const size = useThree((st) => st.size);
  const { geometry, edges } = part;
  const material = useMemo(() => bodyMaterial(palette.part), [palette.part]);
  const lines = useMemo(() => edgeLines(edges, palette.edge, 1.3, new THREE.Vector2(1, 1)), [edges, palette.edge]);
  useEffect(() => {
    (lines.material as unknown as { resolution: THREE.Vector2 }).resolution.set(size.width, size.height);
  }, [lines, size.width, size.height]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => disposeLines(lines), [lines]);
  return (
    <>
      <Lights palette={palette} />
      <mesh geometry={geometry} material={material} />
      <primitive object={lines} />
      <Rig geometry={geometry} nonce={nonce} wrap={wrap} />
      <GizmoHelper alignment="top-right" margin={[46, 46]}>
        <group scale={0.62}>
          <ViewCube palette={palette} />
        </group>
      </GizmoHelper>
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
      <directionalLight ref={head} intensity={palette.dark ? 1.5 : 1.25} />
    </>
  );
}

let controlsRef: CameraControlsImpl | null = null;

function Rig({ geometry, nonce, wrap }: { geometry: THREE.BufferGeometry; nonce: number; wrap: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const size = useThree((st) => st.size);

  const fit = useCallback(
    (animate: boolean) => {
      const c = ref.current;
      const sphere = geometry.boundingSphere;
      if (!c || !sphere) return;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const fov = Math.min(vFov, 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect));
      const dist = (sphere.radius / Math.sin(fov / 2)) * 1.05;
      const pos = new THREE.Vector3(1, 0.85, 1.25).normalize().multiplyScalar(dist).add(sphere.center);
      void c.setLookAt(pos.x, pos.y, pos.z, sphere.center.x, sphere.center.y, sphere.center.z, animate);
    },
    [camera, geometry],
  );

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    controlsRef = c;
    c.mouseButtons.left = ACTION.ROTATE;
    c.mouseButtons.middle = ACTION.TRUCK;
    c.mouseButtons.right = ACTION.ROTATE;
    c.mouseButtons.wheel = ACTION.DOLLY;
    c.touches.one = ACTION.TOUCH_ROTATE;
    c.touches.two = ACTION.TOUCH_DOLLY_TRUCK;
    c.dollyToCursor = true;
    c.smoothTime = 0.25;
    return () => {
      if (controlsRef === c) controlsRef = null;
    };
  }, []);

  // Ctrl + right-drag and Shift + drag pan, decided as each drag starts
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

  useEffect(() => fit(false), [fit, size.width, size.height]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    fit(true);
  }, [nonce, fit]);

  return <CameraControls ref={ref} makeDefault />;
}

function ViewCube({ palette }: { palette: Palette }) {
  const colors = palette.dark ? { color: '#1b2c43', textColor: '#e3e9f0', strokeColor: '#5c6f86' } : { color: '#ffffff', textColor: '#5c420f', strokeColor: '#cdb98a' };
  return (
    <GizmoViewcube
      {...colors}
      hoverColor={palette.hi}
      font='700 25px "Inter Variable", Inter, Arial, sans-serif'
      onClick={(e) => {
        e.stopPropagation();
        const c = controlsRef;
        if (!c) return null;
        const o = e.object.position;
        const d = o.lengthSq() > 1e-6 ? o.clone().normalize() : (e.face?.normal.clone() ?? new THREE.Vector3(0, 0, 1));
        if (Math.abs(d.y) > 0.999) d.set(0, Math.sign(d.y), 0.0004).normalize();
        const target = c.getTarget(new THREE.Vector3());
        const pos = d.multiplyScalar(c.distance).add(target);
        void c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, true);
        return null;
      }}
    />
  );
}
