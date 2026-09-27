import type { SkillSource } from '../types';
import { advancedFeatureSkills, sheetMetalSkills, surfaceSkills } from './features';
import { assemblySkills, configurationSkills, equationSkills, mateSkills, motionSkills } from './assembly';
import {
  debuggingSkills,
  designIntentSkills,
  drawingSkills,
  engineeringDesignSkills,
  manufacturingSkills,
  topDownSkills,
} from './engineering';
import { parametricSkills, partModelingSkills, patternSkills, referenceSkills } from './modeling';
import { constraintSkills, sketchingSkills } from './sketching';

export { categories } from './categories';

export const skills: SkillSource[] = [
  ...sketchingSkills,
  ...constraintSkills,
  ...partModelingSkills,
  ...parametricSkills,
  ...referenceSkills,
  ...patternSkills,
  ...advancedFeatureSkills,
  ...surfaceSkills,
  ...sheetMetalSkills,
  ...assemblySkills,
  ...mateSkills,
  ...motionSkills,
  ...configurationSkills,
  ...equationSkills,
  ...drawingSkills,
  ...manufacturingSkills,
  ...designIntentSkills,
  ...debuggingSkills,
  ...topDownSkills,
  ...engineeringDesignSkills,
];
