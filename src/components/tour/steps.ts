/**
 * "Moving around the site": a tour of where everything is, in short points for someone who
 * has never used CAD software. Each step points at an element marked with data-tour="…"; a
 * step without a target is a centred card. Steps with a path are shown on that page (the tour
 * navigates there). `menu` steps live in the sidebar, which on small screens is a drawer the
 * tour opens.
 */
export interface TourStep {
  id: string;
  path: string;
  target?: string;
  menu?: boolean;
  title: string;
  /** Shown as bullet points. */
  body: string[];
}

export const TOUR_NAME = 'Moving around the site';

export const FIRST_PROJECT = '/projects/keychain-tag';

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    path: '/dashboard',
    title: 'Moving around the site',
    body: ['A quick look at where everything is.', 'About a minute.', 'Skip at any time, or press Esc.'],
  },
  {
    id: 'menu',
    path: '/dashboard',
    target: 'nav',
    menu: true,
    title: 'The menu',
    body: [
      'On the left (the ☰ button on small screens).',
      'In full view on Home and Learn, the same menu floats along the top.',
      'Five sections: Home, Learn, Practice, Progress and My work.',
      'Open Onshape sits just after them.',
    ],
  },
  { id: 'home', path: '/dashboard', target: 'nav-home', menu: true, title: 'Home', body: ['The 3D workspace you start on.', 'Shows your next project and your path.'] },
  {
    id: 'learn',
    path: '/dashboard',
    target: 'nav-learn',
    menu: true,
    title: 'Learn',
    body: ['Every project, in order from easy to hard.', 'Levels, modules and projects float as platforms, with the parts you will make on them.', 'Click a platform (or its name) to open it; drag to look around.'],
  },
  {
    id: 'practice',
    path: '/dashboard',
    target: 'nav-practice',
    menu: true,
    title: 'Practice',
    body: ['Quizzes on the thinking behind the tools.', 'Short exercises, and skills due for review.', 'The placement test.'],
  },
  {
    id: 'progress',
    path: '/dashboard',
    target: 'nav-progress',
    menu: true,
    title: 'Progress',
    body: ['Skills: what you have learned so far.', 'History: every project you finished, and your quiz results.'],
  },
  {
    id: 'work',
    path: '/dashboard',
    target: 'nav-work',
    menu: true,
    title: 'My work',
    body: ['Portfolio: your own designs, with screenshots and Onshape links.', 'Saved: projects you bookmarked.', 'Notes: everything you have written.'],
  },
  {
    id: 'open-onshape',
    path: '/dashboard',
    target: 'nav-onshape',
    menu: true,
    title: 'Open Onshape',
    body: ['Opens Onshape (your documents list) in a new tab.', 'You model every project there, then come back here to tick it off.'],
  },
  {
    id: 'tools',
    path: '/dashboard',
    target: 'nav-tools',
    menu: true,
    title: 'Search, help and settings',
    body: [
      'Search (or press /) finds any project, lesson or skill.',
      'Report a problem tells us if something looks wrong.',
      'Settings: your name, units, and light or dark mode.',
      'Tutorial and Moving around the site start again from here.',
    ],
  },
  {
    id: 'workspace',
    path: '/dashboard',
    target: 'home-workspace',
    title: 'Your workspace',
    body: ['Each part opens a section: click one to go there.', 'Drag to look around; scroll to zoom.', 'The Parts list beside it does the same.'],
  },
  { id: 'next', path: '/dashboard', target: 'home-next', title: 'Your next step', body: ['Tells you what to do next.', 'Press its button to start.'] },
  { id: 'path', path: '/dashboard', target: 'home-path', title: 'Your path', body: ['The five levels, from your first sketch to big projects.', 'The highlighted one is where you are.'] },
  {
    id: 'project',
    path: FIRST_PROJECT,
    target: 'project-title',
    title: 'Inside a project',
    body: ['This is your first project.', 'The top shows its name, how hard it is and how long it takes.'],
  },
  { id: 'goal', path: FIRST_PROJECT, target: 'project-goal', title: 'Read the goal', body: ['Start here.', 'What you are making, and what you will learn.'] },
  {
    id: 'drawing',
    path: FIRST_PROJECT,
    target: 'project-drawing',
    title: 'The drawing',
    body: ['Every size you need.', 'You build your part in Onshape to match it.', 'On easier projects, a 3D model shows the finished part: drag to turn it.'],
  },
  { id: 'start', path: FIRST_PROJECT, target: 'project-start', title: 'Start the project', body: ['Press Start project when you are ready.', 'Then tick off each step as you go.'] },
  { id: 'steps', path: FIRST_PROJECT, target: 'project-steps', title: 'Follow the steps', body: ['Do one step at a time in Onshape, in another tab.', 'Tick it here when it is done.'] },
  { id: 'hints', path: FIRST_PROJECT, target: 'project-hints', title: 'Stuck? Get a hint', body: ['Hints help a little at a time.', 'The last one shows the whole answer.'] },
  {
    id: 'verify',
    path: FIRST_PROJECT,
    target: 'project-verify',
    title: 'Check your part',
    body: ['Tick the checklist.', 'Type in what Onshape measures.', 'Press Mark project complete.'],
  },
  { id: 'onshape', path: FIRST_PROJECT, target: 'project-onshape', title: 'Your Onshape link', body: ['Paste the link to your Onshape document.', 'Jump back to it later from here.'] },
  {
    id: 'done',
    path: FIRST_PROJECT,
    title: 'That is the site',
    body: ['Start this project whenever you like.', 'Take this tour again from Moving around the site in the menu.'],
  },
];
