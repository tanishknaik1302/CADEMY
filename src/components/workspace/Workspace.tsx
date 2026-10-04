'use client';

/**
 * Home's 3D workspace: a panel laid out like a CAD Part Studio (title bar and tools, a Parts
 * list, the 3D view with a view cube, a status line) in which each section of the app is a
 * part. Clicking a part flies the camera to it and opens that section. The sidebar stays the
 * main navigation; this is a second, spatial way into the same pages.
 *
 * It also runs the tutorial (tutorial/steps.ts). New users are offered it after setup
 * (/dashboard?tour=1); anyone can start it from Tutorial in the menu or in Settings
 * (/dashboard?tutorial=1 from other pages). Whether the offer was answered is remembered in
 * this browser only (localStorage), like the theme; nothing is stored on the server.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Component, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconArrowRight, IconCurriculum, IconHelp, IconPortfolio, IconPractice, IconSkills } from '../icons';
import { CadLoader } from '../shell/CadLoader';
import { FloatingNav } from '../shell/FloatingNav';
import { useShell } from '../shell/shell-context';
import { useTour } from '../tour/Tour';
import { FeatureList, OnshapeScreen, Workflow } from './tutorial/Diagrams';
import { tutorialSteps, type DemoStage, type TaskKind } from './tutorial/steps';
import { TutorialCard } from './tutorial/TutorialCard';
import { DEMO_OFF, type CameraAction, type CameraKey, type DemoState, type PartId, type PlaneId, type SceneApi, type WorkspaceData } from './types';
import s from './workspace.module.css';

const Scene = dynamic(() => import('./Scene'), {
  ssr: false,
  loading: () => (
    <div className={s.loading}>
      <CadLoader label="Opening the workspace" />
    </div>
  ),
});

/* ───────────────────────────── browser facts ───────────────────────────── */

const noop = () => () => {};

let webglCache: boolean | null = null;
function hasWebGL() {
  if (webglCache === null) {
    try {
      const c = document.createElement('canvas');
      const ctx = c.getContext('webgl2') ?? c.getContext('webgl');
      webglCache = Boolean(ctx);
      ctx?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
}

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const OFFER_KEY = 'cademy-tutorial-offered';
function readOffered() {
  try {
    return localStorage.getItem(OFFER_KEY) === '1';
  } catch {
    return true; // storage blocked: do not nag on every visit
  }
}
function markOffered() {
  try {
    localStorage.setItem(OFFER_KEY, '1');
  } catch {
    // storage blocked: the offer may appear again on the next visit, which is harmless
  }
}
function subscribeStorage(cb: () => void) {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
}

/* ───────────────────────────── the modelling demo, step by step ───────────────────────────── */

interface DemoProgress {
  picked: boolean;
  region: boolean;
  extruded: boolean;
  depth: number;
}
const DEMO_START: DemoProgress = { picked: false, region: false, extruded: false, depth: 3 };

function demoFor(stage: DemoStage, x: DemoProgress): DemoState {
  const on = { ...DEMO_OFF, on: true };
  switch (stage) {
    case 'off':
      return DEMO_OFF;
    case 'planes':
      return on;
    case 'pick-plane':
      return { ...on, pickPlane: !x.picked, sketch: x.picked };
    case 'draw':
      return { ...on, sketch: true, drawn: true };
    case 'defined':
      return { ...on, sketch: true, drawn: true, defined: true };
    case 'extrude':
      return { ...on, sketch: true, drawn: true, defined: true, pickRegion: !x.extruded, regionPicked: x.region, extruded: x.extruded };
    case 'extruded':
      return { ...on, sketch: true, drawn: true, defined: true, regionPicked: true, extruded: true, depth: x.depth };
  }
}

const PLANE_NAME: Record<PlaneId, string> = { top: 'Top', front: 'Front', right: 'Right' };

/** Shift+1…7 as in Onshape: Front, Back, Left, Right, Top, Bottom, Isometric (three.js axes, Y up). */
const STANDARD_VIEWS: Record<string, [number, number, number]> = {
  Digit1: [0, 0, 1],
  Digit2: [0, 0, -1],
  Digit3: [-1, 0, 0],
  Digit4: [1, 0, 0],
  Digit5: [0, 1, 0],
  Digit6: [0, -1, 0],
  Digit7: [1, 1, 1],
};

const PART_ICON: Record<PartId, (p: { size?: number }) => ReactNode> = {
  next: IconArrowRight,
  learn: IconCurriculum,
  practice: IconPractice,
  progress: IconSkills,
  work: IconPortfolio,
};

/* ───────────────────────────── the panel ───────────────────────────── */

export function Workspace({ data, autoTutorial, autoOffer }: { data: WorkspaceData; autoTutorial: boolean; autoOffer: boolean }) {
  const router = useRouter();
  const tour = useTour();
  const apiRef = useRef<SceneApi | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const webgl = useSyncExternalStore(noop, hasWebGL, () => true);
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)');
  const touch = useMedia('(pointer: coarse)');
  const offered = useSyncExternalStore(subscribeStorage, readOffered, () => true);
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  // read once: the address is tidied straight after arrival
  const [firstVisit] = useState(autoOffer);

  const [hovered, setHovered] = useState<PartId | null>(null);
  const [selected, setSelected] = useState<PartId | null>(null);
  const [opening, setOpening] = useState<PartId | null>(null);
  // Full view is the default on desktop: the 3D space covers the window and the menu floats at
  // its top. "Exit full view" (or Esc) returns to the page with the sidebar; the site tour shows
  // that page too, since it points at things outside the 3D space.
  const desktop = useMedia('(min-width: 901px)');
  const [fullChoice, setFullChoice] = useState<boolean | null>(null);
  const full = webgl && !tour.active && (fullChoice ?? desktop);
  const immersive = full && desktop;
  const shell = useShell();
  const setImmersive = shell?.setImmersive;
  useEffect(() => {
    setImmersive?.(immersive);
    return () => setImmersive?.(false);
  }, [immersive, setImmersive]);
  const [step, setStep] = useState<number | null>(autoTutorial ? 0 : null);
  const [doneIds, setDoneIds] = useState<Set<string>>(() => new Set());
  const [demoX, setDemoX] = useState<DemoProgress>(DEMO_START);
  const [note, setNote] = useState<string | null>(null);
  const [offerClosed, setOfferClosed] = useState(autoTutorial);
  const [cameraNonce, setCameraNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const steps = useMemo(() => tutorialSteps({ projectTotal: data.projectTotal, touch }), [data.projectTotal, touch]);
  const cur = step !== null ? (steps[step] ?? null) : null;
  const demo = useMemo(() => demoFor(cur?.demo ?? 'off', demoX), [cur, demoX]);
  const cameraKey: CameraKey = !cur ? 'home' : cur.id === 'sketch-plane' && demoX.picked ? 'cad-top' : cur.id === 'extrude' && demoX.extruded ? 'cad-part' : cur.camera;
  const focusMode = full || cur !== null;
  const showOffer = client && webgl && cur === null && !offerClosed && !tour.active && (firstVisit || !offered);

  // arriving with ?tour=1 or ?tutorial=1: tidy the address once the request has been read
  useEffect(() => {
    if (autoTutorial || autoOffer) router.replace('/dashboard', { scroll: false });
  }, [autoTutorial, autoOffer, router]);

  /* ── tutorial control ── */

  const startTutorial = useCallback(() => {
    markOffered();
    setOfferClosed(true);
    setSelected(null);
    setNote(null);
    setDemoX(DEMO_START);
    setDoneIds(new Set());
    setToast(null);
    setStep(0);
  }, []);

  const endTutorial = useCallback((message: string | null) => {
    markOffered();
    setStep(null);
    setSelected(null);
    setNote(null);
    setDemoX(DEMO_START);
    setToast(message);
  }, []);

  // the menu's Tutorial button (and Settings) start it here while Home is open
  useEffect(() => {
    tour.registerTutorial(startTutorial);
    return () => tour.registerTutorial(null);
  }, [tour, startTutorial]);

  const go = (i: number) => {
    setNote(null);
    setSelected(null);
    if (i >= steps.length) {
      endTutorial(null);
      tour.suggestSiteTour();
      return;
    }
    if (i < 0) return;
    // every step starts from its own framing, whatever the previous step did to the view
    setCameraNonce((n) => n + 1);
    setStep(i);
  };

  /** Marks the current step's task as done when the learner does that thing. */
  const complete = useCallback(
    (kind: TaskKind) => {
      if (!cur || cur.task?.kind !== kind) return;
      setDoneIds((prev) => (prev.has(cur.id) ? prev : new Set(prev).add(cur.id)));
    },
    [cur],
  );

  /* ── opening sections ── */

  const open = useCallback(
    async (id: PartId) => {
      const part = data.parts.find((p) => p.id === id);
      if (!part || opening) return;
      setOpening(id);
      router.prefetch(part.href);
      await apiRef.current?.flyTo(id);
      router.push(part.href);
    },
    [data.parts, opening, router],
  );

  const hover = useCallback(
    (id: PartId | null) => {
      setHovered(id);
      if (id) {
        complete('hover');
        const part = data.parts.find((p) => p.id === id);
        if (part && !cur) router.prefetch(part.href);
      }
    },
    [complete, cur, data.parts, router],
  );

  const activate = useCallback(
    (id: PartId, how: 'pointer' | 'touch') => {
      // touch screens have no hover: the first tap shows what a part is, the second acts
      if (how === 'touch' && hovered !== id) {
        hover(id);
        return;
      }
      if (cur) {
        setSelected(id);
        complete('select');
        return;
      }
      void open(id);
    },
    [complete, cur, hover, hovered, open],
  );

  const onListClick = (e: MouseEvent<HTMLAnchorElement>, id: PartId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab etc.: let the link work
    e.preventDefault();
    if (cur) {
      setSelected(id);
      complete('select');
    } else void open(id);
  };

  const fit = () => {
    apiRef.current?.fit();
    complete('view');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
    if (e.key === 'Escape') {
      if (cur) {
        endTutorial('Tutorial closed. Start it again any time from Tutorial in the menu.');
        tour.suggestSiteTour();
      } else if (full) setFullChoice(false);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === 'f' || e.key === 'F') && !e.shiftKey) {
      e.preventDefault();
      fit();
    } else if (e.shiftKey && STANDARD_VIEWS[e.code]) {
      e.preventDefault();
      apiRef.current?.view(STANDARD_VIEWS[e.code]!);
      complete('view');
    }
  };

  // full view (and the tutorial) cover the page beside the menu; stop the page scrolling behind
  useEffect(() => {
    if (!focusMode) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = before;
    };
  }, [focusMode]);

  // the "Moving around the app" step points at the menu (or the menu button on small screens)
  useEffect(() => {
    if (!cur?.menu) return;
    const targets = [document.querySelector('[data-tour="nav"]'), document.querySelector('[aria-controls="app-nav"]')].filter(Boolean) as HTMLElement[];
    targets.forEach((el) => el.setAttribute('data-tutorial-glow', ''));
    return () => targets.forEach((el) => el.removeAttribute('data-tutorial-glow'));
  }, [cur?.menu]);

  // a closing message fades after a few seconds
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const onCamera = useCallback((a: CameraAction) => complete(a), [complete]);
  const onPlanePick = (p: PlaneId) => {
    if (p === 'top') {
      setDemoX((x) => ({ ...x, picked: true }));
      setNote(null);
      complete('plane');
    } else setNote(`That is the ${PLANE_NAME[p]} plane. The tag is sketched on the Top plane, the flat one.`);
  };

  const selectedPart = selected ? data.parts.find((p) => p.id === selected) : null;
  const activePart = opening ?? selected;
  const statusHint = touch
    ? 'Drag: rotate · Two fingers: pan and zoom · Tap a part twice to open it'
    : 'Right-drag: rotate · Middle-drag or Ctrl+right-drag: pan · Scroll: zoom · F: fit';

  const tutorialCard =
    cur && step !== null ? (
      <TutorialCard
        steps={steps}
        index={step}
        done={doneIds.has(cur.id)}
        note={note}
        onBack={() => go(step - 1)}
        onNext={() => go(step + 1)}
        onSkip={() => {
          endTutorial('Tutorial closed. Start it again any time from Tutorial in the menu.');
          tour.suggestSiteTour();
        }}
        final={{
          startHref: data.next?.href ?? null,
          startLabel: data.next ? `Start ${data.next.code} ${data.next.title}` : 'Start',
          onStart: () => endTutorial(null),
          onTour: () => {
            endTutorial(null);
            tour.start();
          },
        }}
      >
        {cur.id === 'select' && selectedPart ? (
          <div className={s.selection}>
            <strong>{selectedPart.name}</strong>
            <span>{selectedPart.description}</span>
            <span className="faint">{selectedPart.stat}</span>
          </div>
        ) : null}
        {cur.id === 'extrude' ? (
          <button
            type="button"
            className={s.extrude}
            disabled={!demoX.region || demoX.extruded}
            onClick={() => {
              setDemoX((x) => ({ ...x, extruded: true }));
              complete('region');
            }}
          >
            {demoX.extruded ? 'Extruded 3 mm' : demoX.region ? 'Extrude 3 mm' : 'Extrude 3 mm (pick the region first)'}
          </button>
        ) : null}
        {cur.diagram === 'features' ? (
          <FeatureList
            depth={demoX.depth}
            onDepth={(mm) => {
              setDemoX((x) => ({ ...x, depth: mm }));
              complete('depth');
            }}
          />
        ) : null}
        {cur.diagram === 'tabs' || cur.diagram === 'screen' ? <OnshapeScreen focus={cur.diagram} /> : null}
        {cur.diagram === 'workflow' ? <Workflow /> : null}
        {cur.id === 'views' || cur.id === 'inspect' ? (
          <button type="button" className={`${s.inlineTool} drafted`} onClick={() => setCameraNonce((n) => n + 1)}>
            Reset the view
          </button>
        ) : null}
      </TutorialCard>
    ) : null;

  return (
    <section ref={sectionRef} className={s.ws} data-focus={focusMode} data-immersive={immersive || undefined} data-tour="home-workspace" aria-labelledby="ws-title" onKeyDown={onKeyDown}>
      {immersive ? (
        <FloatingNav />
      ) : null}
      <header className={s.bar}>
        <div className={s.titles}>
          <h1 id="ws-title">{data.title}</h1>
          <p className={s.lede}>{data.lede}</p>
        </div>
        <div className={s.tools} role="toolbar" aria-label="Workspace">
          {webgl ? (
            <button type="button" className={`${s.tool} drafted`} onClick={fit} title="Fit everything in view (F)">
              Fit
            </button>
          ) : null}
          {webgl && !cur ? (
            <button type="button" className={`${s.tool} drafted`} onClick={() => setFullChoice(!full)} aria-pressed={full} title={full ? 'Back to the page with the menu (Esc)' : undefined}>
              {full ? 'Exit full view' : 'Full view'}
            </button>
          ) : null}
          {/* in full view the floating menu has Tutorial; here it only ends a running one */}
          {webgl && (!immersive || cur) ? (
            <button type="button" className={`${s.tool} ${s.toolHelp} drafted`} onClick={() => (cur ? endTutorial(null) : startTutorial())} aria-pressed={Boolean(cur)}>
              <IconHelp size={15} />
              {cur ? 'End tutorial' : 'Tutorial'}
            </button>
          ) : null}
        </div>
      </header>

      <div className={s.body} data-tutorial={Boolean(cur)}>
        {/* during the tutorial its card takes the Parts list's place, like a feature dialog in Onshape */}
        {cur && step !== null ? (
          <aside className={s.tutorialPanel} aria-label="Tutorial">
            {tutorialCard}
          </aside>
        ) : null}
        <nav className={s.list} aria-label="Parts in the workspace" hidden={Boolean(cur) || immersive}>
          <div className={s.listHead}>
            Parts <span className="faint">({data.parts.length})</span>
          </div>
          <ul>
            {data.parts.map((p) => {
              const Icon = PART_ICON[p.id];
              return (
                <li key={p.id}>
                  <Link
                    href={p.href}
                    className={s.item}
                    data-state={activePart === p.id ? 'active' : hovered === p.id ? 'hover' : 'idle'}
                    onMouseEnter={() => hover(p.id)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => hover(p.id)}
                    onBlur={() => setHovered(null)}
                    onClick={(e) => onListClick(e, p.id)}
                  >
                    <Icon size={16} />
                    <span className={s.itemText}>
                      <span className={s.itemName}>{p.name}</span>
                      <span className={s.itemStat}>{p.stat}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={s.viewport} data-tutorial={Boolean(cur)}>
          {webgl ? (
            <SceneBoundary>
              <Scene
                data={data}
                apiRef={apiRef}
                hovered={hovered}
                active={activePart}
                demo={demo}
                cameraKey={cameraKey}
                cameraNonce={cameraNonce}
                reducedMotion={reducedMotion}
                onHover={hover}
                onActivate={activate}
                onMissed={() => setSelected(null)}
                onCamera={onCamera}
                onViewCube={() => complete('view')}
                onPlanePick={onPlanePick}
                cubeDrop={immersive ? 128 : 0}
                onRegionPick={() => setDemoX((x) => ({ ...x, region: true }))}
              />
            </SceneBoundary>
          ) : (
            <NoWebGL />
          )}

          {webgl ? (
            <p className={s.status} aria-hidden="true">
              {opening ? `Opening ${data.parts.find((p) => p.id === opening)?.name ?? ''}…` : statusHint}
            </p>
          ) : null}

          {toast ? (
            <p className={s.toast} role="status">
              {toast}
            </p>
          ) : null}
        </div>
      </div>

      {showOffer ? (
        <TutorialOffer
          firstVisit={firstVisit}
          onTake={startTutorial}
          onSiteTour={() => {
            markOffered();
            setOfferClosed(true);
            tour.start();
          }}
          onSkip={() => {
            markOffered();
            setOfferClosed(true);
            setToast('Both tutorials are in the menu (Tutorial, and Moving around the site) and in Settings.');
            tour.suggestSiteTour();
          }}
        />
      ) : null}
    </section>
  );
}

/* ───────────────────────────── pieces ───────────────────────────── */

function TutorialOffer({ firstVisit, onTake, onSiteTour, onSkip }: { firstVisit: boolean; onTake: () => void; onSiteTour: () => void; onSkip: () => void }) {
  const take = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    take.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSkip]);
  return createPortal(
    <div className={s.offerLayer}>
      <div className={s.offer} role="dialog" aria-modal="true" aria-labelledby="offer-title" aria-describedby="offer-body">
        <h2 id="offer-title">{firstVisit ? 'Welcome! Where would you like to start?' : 'New: the site is now in 3D'}</h2>
        <ul id="offer-body" className={s.offerPoints}>
          <li>
            <strong>Tutorial</strong>: how to move around this 3D workspace, and the basics of CAD and Onshape. About five minutes.
          </li>
          <li>
            <strong>Moving around the site</strong>: where everything is in the menu, on Home and in a project. About one minute.
          </li>
          <li>You can stop either one at any time.</li>
        </ul>
        <div className={s.offerActions}>
          <button ref={take} type="button" className={`${s.offerPrimary} drafted drafted-fill`} onClick={onTake}>
            Take the tutorial
          </button>
          <button type="button" className={`${s.offerSecondary} drafted`} onClick={onSiteTour}>
            Moving around the site
          </button>
          <button type="button" className={`${s.offerSkip} drafted drafted-quiet`} onClick={onSkip}>
            Skip
          </button>
        </div>
        <p className={s.offerNote}>Both are in the menu and in Settings, whenever you want them.</p>
      </div>
    </div>,
    document.body,
  );
}

function NoWebGL() {
  return (
    <div className={s.noGl}>
      <p>
        <strong>The 3D view needs WebGL, which is turned off or not available in this browser.</strong>
      </p>
      <p>Everything still works: use the Parts list or the menu to open each section.</p>
    </div>
  );
}

/** If the 3D view fails (lost graphics context, driver problem), keep the rest of Home working. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <NoWebGL /> : this.props.children;
  }
}
