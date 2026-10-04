/** Data the Home page hands to the 3D workspace. Everything shown is the learner's real state. */
export type PartId = 'next' | 'learn' | 'practice' | 'progress' | 'work';

export interface WorkspacePart {
  id: PartId;
  /** Short name shown on the part's tag and in the parts list. */
  name: string;
  /** One line on what the section is for. */
  description: string;
  /** A live fact (next project, level, counts). */
  stat: string;
  href: string;
}

export interface WorkspaceLevel {
  level: number;
  title: string;
  completed: number;
  total: number;
}

export interface WorkspaceData {
  title: string;
  lede: string;
  parts: WorkspacePart[];
  levels: WorkspaceLevel[];
  currentLevel: number | null;
  projectTotal: number;
  /** The project the tutorial ends on ("Start P-001"). */
  next: { code: string; title: string; href: string } | null;
}

/** Plane names as Onshape uses them. */
export type PlaneId = 'top' | 'front' | 'right';

/** Camera framings the workspace and the tutorial move between. */
export type CameraKey = 'home' | 'next' | 'cad-iso' | 'cad-top' | 'cad-part';

/** What the tutorial's CAD demonstration shows, built up step by step. */
export interface DemoState {
  /** The demo is on: section parts are hidden and the default planes are shown. */
  on: boolean;
  /** The planes can be clicked (the "pick a plane" step). */
  pickPlane: boolean;
  /** A sketch has been started on the Top plane. */
  sketch: boolean;
  /** The rectangle and circle are drawn. */
  drawn: boolean;
  /** Dimensions are added and the sketch is fully defined. */
  defined: boolean;
  /** The sketch region can be clicked (the "extrude" step). */
  pickRegion: boolean;
  regionPicked: boolean;
  extruded: boolean;
  /** Extrude depth in mm. */
  depth: number;
}

export const DEMO_OFF: DemoState = {
  on: false,
  pickPlane: false,
  sketch: false,
  drawn: false,
  defined: false,
  pickRegion: false,
  regionPicked: false,
  extruded: false,
  depth: 3,
};

export type CameraAction = 'orbit' | 'pan' | 'zoom';

/** Imperative handle the HTML around the canvas uses to move the camera. */
export interface SceneApi {
  fit: () => void;
  /** Standard view: a direction from the target towards the camera (three.js axes). */
  view: (dir: [number, number, number]) => void;
  /** Fly to a part; resolves when the camera is (about) there. */
  flyTo: (id: PartId) => Promise<void>;
}
