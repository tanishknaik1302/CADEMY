import type { CameraKey } from '../types';

/*
 * The tutorial: the 3D workspace, then CAD and Onshape from the very beginning, in short
 * points. Facts about Onshape follow the curriculum's own lessons (skills "onshape-workspace",
 * "navigation", "sketch-planes", "sketch-dimensions", "fully-constrained", "extrude") and
 * project P-001, which the modelling chapter builds.
 */

export type TaskKind = 'hover' | 'orbit' | 'pan' | 'zoom' | 'view' | 'select' | 'plane' | 'region' | 'depth';

/** How far the modelling demonstration has got at a step. */
export type DemoStage = 'off' | 'planes' | 'pick-plane' | 'draw' | 'defined' | 'extrude' | 'extruded';

export type Diagram = 'tabs' | 'screen' | 'workflow' | 'features';

export interface TutorialStep {
  id: string;
  chapter: 'Welcome' | 'The workspace' | 'CAD basics' | 'Onshape' | 'Finish';
  title: string;
  /** Shown as bullet points. */
  body: string[];
  task?: { kind: TaskKind; label: string };
  camera: CameraKey;
  demo: DemoStage;
  diagram?: Diagram;
  /** Point at the app's menu (sidebar, or the menu button on small screens). */
  menu?: boolean;
}

export const CHAPTERS: TutorialStep['chapter'][] = ['Welcome', 'The workspace', 'CAD basics', 'Onshape', 'Finish'];

export function tutorialSteps(ctx: { projectTotal: number; touch: boolean }): TutorialStep[] {
  const { touch } = ctx;
  return [
    {
      id: 'welcome',
      chapter: 'Welcome',
      title: 'Welcome to your workspace',
      body: [
        'Home is laid out like a CAD program.',
        'First: how to move around it.',
        'Then: what CAD is, and how Onshape works, from the very beginning.',
        'About five minutes. Skip at any time; start again from Tutorial in the menu.',
      ],
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'cad',
      chapter: 'Welcome',
      title: 'What is CAD?',
      body: [
        'CAD means computer-aided design.',
        'Instead of drawing a part by hand, you build an exact 3D model of it on a computer.',
        'Every size is a real number, so the same model can become a technical drawing, a 3D print or a machined part.',
      ],
      camera: 'next',
      demo: 'off',
    },
    {
      id: 'cademy',
      chapter: 'Welcome',
      title: 'What CADEMY is for',
      body: [
        `${ctx.projectTotal} projects in five levels, from a flat tag like this one to complete assemblies.`,
        'You build each project in Onshape, a CAD program that runs in your web browser, in another tab.',
        'CADEMY gives you the steps, the drawing and hints, and checks the measurements you read from Onshape.',
        'CADEMY never reads or changes your Onshape documents.',
      ],
      camera: 'next',
      demo: 'off',
    },
    {
      id: 'parts',
      chapter: 'The workspace',
      title: 'Each part is a place in the app',
      body: [
        'Learn, Practice, Progress and My work: the same sections as the menu.',
        'The flat tag in the middle is your next project.',
        touch ? 'Tap a part once to see what it is.' : 'Point at a part to see its name and what it is for.',
      ],
      task: { kind: 'hover', label: touch ? 'Tap a part' : 'Point at a part' },
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'orbit',
      chapter: 'The workspace',
      title: 'Rotate the view',
      body: touch
        ? ['Drag with one finger to turn the view around the parts.', 'In Onshape on a computer, you drag with the right mouse button.']
        : ['Hold the right mouse button and drag.', 'The view turns around the parts.', 'Onshape rotates the same way.', 'Left-drag also works in this workspace.'],
      task: { kind: 'orbit', label: 'Rotate the view' },
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'pan',
      chapter: 'The workspace',
      title: 'Pan',
      body: touch
        ? ['Drag with two fingers to slide the view sideways without turning it.']
        : [
            'Hold the middle mouse button (press the wheel) and drag.',
            'Or hold Ctrl and drag with the right button.',
            'The view slides sideways without turning. Onshape uses the same buttons.',
            'On a trackpad here: hold Shift and drag (this shortcut is the workspace’s, not Onshape’s).',
          ],
      task: { kind: 'pan', label: 'Pan the view' },
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'zoom',
      chapter: 'The workspace',
      title: 'Zoom',
      body: touch
        ? ['Pinch with two fingers to zoom in and out.']
        : ['Scroll the mouse wheel.', 'It zooms toward the cursor, as in Onshape: point at what you want first.', 'On a trackpad: scroll with two fingers.'],
      task: { kind: 'zoom', label: 'Zoom in or out' },
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'views',
      chapter: 'The workspace',
      title: 'The view cube',
      body: [
        'The cube in the top-right corner shows which way you are looking.',
        'Click a face, such as TOP or FRONT, to look straight at that side.',
        touch ? 'The Fit button brings everything back into view.' : 'Press F, or the Fit button, to bring everything back into view.',
        'Onshape has the same cube and the same F shortcut.',
      ],
      task: { kind: 'view', label: touch ? 'Tap a face of the cube, or Fit' : 'Click a face of the cube, or press F' },
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'select',
      chapter: 'The workspace',
      title: 'Select a part',
      body: ['Click a part to select it.', 'Normally a click opens that section.', 'During the tutorial it only selects, so you stay here.'],
      task: { kind: 'select', label: touch ? 'Tap a part twice' : 'Click a part' },
      camera: 'home',
      demo: 'off',
    },
    {
      id: 'menu',
      chapter: 'The workspace',
      title: 'Moving around the app',
      body: [
        'Outside the tutorial, clicking a part opens that section.',
        touch ? 'The menu button at the top opens the same sections.' : 'The menu at the top (on the left after Exit full view) goes to the same places.',
        'In Learn, levels, modules and projects float on platforms too: click one to open it.',
        'Open Onshape, right after My work in the menu, opens Onshape in a new tab.',
        'Home brings you back here; Moving around the site shows where everything is.',
      ],
      camera: 'home',
      demo: 'off',
      menu: true,
    },
    {
      id: 'planes',
      chapter: 'CAD basics',
      title: 'The origin and the default planes',
      body: [
        'Every new Part Studio in Onshape starts with an origin (the point at 0, 0, 0).',
        'And three default planes: Top, Front and Right, crossing at the origin.',
        'Next: you build your first project, the P-001 Keychain Tag, the way Onshape does it.',
      ],
      camera: 'cad-iso',
      demo: 'planes',
    },
    {
      id: 'sketch-plane',
      chapter: 'CAD basics',
      title: 'Start a sketch on a plane',
      body: [
        'A 3D model starts as a flat 2D drawing called a sketch.',
        'Every sketch lies on a plane.',
        'In Onshape: click Sketch (Shift+S), then pick the plane.',
        'Then press N to look straight at it.',
      ],
      task: { kind: 'plane', label: 'Click the Top plane' },
      camera: 'cad-iso',
      demo: 'pick-plane',
    },
    {
      id: 'draw',
      chapter: 'CAD basics',
      title: 'Draw the shape',
      body: [
        'Sketch tools include Line, Corner rectangle and Circle.',
        'The tag: a rectangle starting exactly on the origin, and a circle for the key-ring hole.',
        'The lines are blue: Onshape shows geometry blue while it can still move or change size.',
      ],
      camera: 'cad-top',
      demo: 'draw',
    },
    {
      id: 'dimensions',
      chapter: 'CAD basics',
      title: 'Make it exact with dimensions',
      body: [
        'The Dimension tool (D) adds sizes.',
        'Tag: 50 × 20 mm. Hole: Ø5 mm, 6 mm from the left end and 10 mm from the bottom edge.',
        'Now nothing can move, so the lines turn black: the sketch is fully defined.',
        'In Onshape you then click the green check to finish the sketch.',
      ],
      camera: 'cad-top',
      demo: 'defined',
    },
    {
      id: 'extrude',
      chapter: 'CAD basics',
      title: 'Extrude it into a solid',
      body: [
        'Extrude (Shift+E) pushes a sketch region straight out into 3D.',
        'The circle splits the sketch into two regions: the ring-shaped area and the inside of the circle.',
        'Select only the ring-shaped area: the circle becomes a hole.',
      ],
      task: { kind: 'region', label: 'Click the region, then Extrude' },
      camera: 'cad-top',
      demo: 'extrude',
    },
    {
      id: 'features',
      chapter: 'CAD basics',
      title: 'Every step is a feature',
      body: [
        'Onshape keeps each step in the Feature list: Sketch 1, then Extrude 1.',
        'You can open any feature later and change its numbers; the part rebuilds.',
        'This is called parametric modelling.',
      ],
      task: { kind: 'depth', label: 'Change the thickness' },
      camera: 'cad-part',
      demo: 'extruded',
      diagram: 'features',
    },
    {
      id: 'inspect',
      chapter: 'CAD basics',
      title: 'Look at your part from every side',
      body: [
        'Rotate, pan and zoom to check the tag from all sides.',
        'Click FRONT on the view cube to see its thickness edge-on.',
        'In Onshape you would now check the part with Mass properties; each project tells you what to measure.',
      ],
      camera: 'cad-part',
      demo: 'extruded',
    },
    {
      id: 'onshape-docs',
      chapter: 'Onshape',
      title: 'Onshape documents and tabs',
      body: [
        'Onshape runs in your web browser: nothing to install.',
        'It saves your work automatically.',
        'Each project lives in a document.',
        'Tabs along the bottom: Part Studios for parts, Assemblies for fitting parts together, and Drawings.',
      ],
      camera: 'cad-part',
      demo: 'extruded',
      diagram: 'tabs',
    },
    {
      id: 'onshape-screen',
      chapter: 'Onshape',
      title: 'The Part Studio screen',
      body: [
        'Toolbar along the top: Sketch, Extrude and the other features.',
        'Feature list on the left, with the Parts list under it.',
        'Graphics area in the middle, with the view cube in its top-right corner.',
        'Much like this workspace.',
      ],
      camera: 'cad-part',
      demo: 'extruded',
      diagram: 'screen',
    },
    {
      id: 'workflow',
      chapter: 'Onshape',
      title: 'The basic workflow',
      body: ['Almost every part follows the same loop.', 'P-001 Keychain Tag walks you through it in Onshape, click by click.'],
      camera: 'cad-part',
      demo: 'extruded',
      diagram: 'workflow',
    },
    {
      id: 'done',
      chapter: 'Finish',
      title: 'You are ready',
      body: [
        'That is everything you need to begin.',
        'Start your first project whenever you like.',
        'Or see where everything is with Moving around the site.',
        'Run this tutorial again from Tutorial in the menu, or from Settings.',
      ],
      camera: 'home',
      demo: 'off',
    },
  ];
}
