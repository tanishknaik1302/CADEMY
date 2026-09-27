/**
 * Navigation model. Five sections in the sidebar; related pages inside a
 * section are reached through section tabs, so the sidebar never grows.
 */
export interface NavTab {
  href: string;
  label: string;
}

export interface NavSection {
  id: 'home' | 'learn' | 'practice' | 'progress' | 'work';
  href: string;
  label: string;
  /** Path prefixes that belong to this section (for the active state). */
  match: string[];
  tabs?: NavTab[];
}

export const NAV_SECTIONS: NavSection[] = [
  { id: 'home', href: '/dashboard', label: 'Home', match: ['/dashboard', '/onboarding'] },
  { id: 'learn', href: '/learn', label: 'Learn', match: ['/learn', '/projects', '/lessons'] },
  {
    id: 'practice',
    href: '/practice',
    label: 'Practice',
    match: ['/practice', '/quizzes', '/placement'],
    tabs: [
      { href: '/practice', label: 'Practice' },
      { href: '/quizzes', label: 'Quizzes' },
      { href: '/placement', label: 'Placement test' },
    ],
  },
  {
    id: 'progress',
    href: '/skills',
    label: 'Progress',
    match: ['/skills', '/history'],
    tabs: [
      { href: '/skills', label: 'Skills' },
      { href: '/history', label: 'History' },
    ],
  },
  {
    id: 'work',
    href: '/portfolio',
    label: 'My work',
    match: ['/portfolio', '/saved', '/notes'],
    tabs: [
      { href: '/portfolio', label: 'Portfolio' },
      { href: '/saved', label: 'Saved' },
      { href: '/notes', label: 'Notes' },
    ],
  },
];

const starts = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

export function sectionFor(pathname: string): NavSection | undefined {
  return NAV_SECTIONS.find((s) => s.match.some((m) => starts(pathname, m)));
}

export function isTabActive(pathname: string, href: string): boolean {
  return starts(pathname, href);
}
