import { achievements } from './achievements';
import { assessments } from './assessments';
import { projectSources } from './projects';
import { quizzes } from './quizzes';
import { categories, skills } from './skills';
import { courses, modules } from './structure';
import type { ProjectSource } from './types';

export interface NumberedProject extends ProjectSource {
  number: number;
  code: string;
  level: number;
}

const levelByModule = new Map(modules.map((m) => [m.slug, courses.find((c) => c.slug === m.course)?.level ?? 0]));

export const projects: NumberedProject[] = projectSources.map((p, i) => ({
  ...p,
  number: i + 1,
  code: `P-${String(i + 1).padStart(3, '0')}`,
  level: levelByModule.get(p.module) ?? 0,
}));

export const curriculum = { categories, skills, courses, modules, projects, quizzes, assessments, achievements };
export type Curriculum = typeof curriculum;

export { achievements, assessments, categories, courses, modules, quizzes, skills };
