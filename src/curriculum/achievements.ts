import type { AchievementSource } from './types';

/** Milestones only. Rules live in src/server/engine/achievements.ts under the same slugs. */
export const achievements: AchievementSource[] = [
  { slug: 'first-fully-constrained-sketch', title: 'Fully Defined', description: 'Completed a part whose sketches are fully constrained: blue to black.' },
  { slug: 'first-revolve', title: 'Round Trip', description: 'Built your first revolved part.' },
  { slug: 'first-repair', title: 'First Repair', description: 'Diagnosed and repaired a broken model.' },
  { slug: 'first-design-intent-test', title: 'Survived the Change Request', description: 'Completed a design-intent project that was flexed to new values.' },
  { slug: 'first-independent-project', title: 'No Training Wheels', description: 'Completed an independent project without viewing the solution.' },
  { slug: 'first-configuration', title: 'One Model, Many Parts', description: 'Built your first configured part family.' },
  { slug: 'first-loft', title: 'Blended', description: 'Completed your first successful loft.' },
  { slug: 'first-surface-model', title: 'Skin Deep', description: 'Completed your first surface model.' },
  { slug: 'first-assembly', title: 'First Assembly', description: 'Mated parts together in an assembly.' },
  { slug: 'first-mechanism', title: 'It Moves', description: 'Built a mechanism driven by a mate relation.' },
  { slug: 'first-complex-assembly', title: 'Ten Parts and Counting', description: 'Completed an assembly of ten or more parts.' },
  { slug: 'first-sheet-metal-part', title: 'Bent, Not Broken', description: 'Designed your first sheet metal part with a flat pattern.' },
  { slug: 'first-engineering-drawing', title: 'On Paper', description: 'Produced your first engineering drawing.' },
  { slug: 'first-capstone', title: 'First Capstone', description: 'Delivered a capstone project against its requirements.' },
  { slug: 'level-1-complete', title: 'Foundations Closed Out', description: 'Completed every Level 1 project.' },
  { slug: 'level-2-complete', title: 'Intermediate Closed Out', description: 'Completed every Level 2 project.' },
  { slug: 'level-3-complete', title: 'Advanced Closed Out', description: 'Completed every Level 3 project.' },
  { slug: 'level-4-complete', title: 'Engineering CAD Closed Out', description: 'Completed every Level 4 project.' },
  { slug: 'level-5-complete', title: 'Capstones Closed Out', description: 'Completed every Level 5 project.' },
  { slug: 'final-engineering-challenge', title: 'Released', description: 'Delivered the final engineering challenge with every required deliverable.' },
];
