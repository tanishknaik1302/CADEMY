import type { ProjectSource } from '../types';
import { level1a } from './level1a';
import { level1b } from './level1b';
import { level2a } from './level2a';
import { level2b } from './level2b';
import { level3a } from './level3a';
import { level3b } from './level3b';
import { level4a } from './level4a';
import { level4b } from './level4b';
import { level5 } from './level5';

/** Projects in curriculum order. Numbers (P-001…) are assigned from this order. */
export const projectSources: ProjectSource[] = [...level1a, ...level1b, ...level2a, ...level2b, ...level3a, ...level3b, ...level4a, ...level4b, ...level5];
