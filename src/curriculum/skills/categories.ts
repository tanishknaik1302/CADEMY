import type { SkillCategorySource } from '../types';

export const categories: SkillCategorySource[] = [
  { slug: 'sketching', name: 'Sketching', description: '2D geometry on planes and faces: the profiles every feature starts from.' },
  { slug: 'constraints', name: 'Constraints', description: 'Geometric rules that make a sketch behave predictably when it changes.' },
  { slug: 'part-modeling', name: 'Part Modeling', description: 'Turning sketches into solids and organizing the features that build them.' },
  { slug: 'parametric-design', name: 'Parametric Design', description: 'Models driven by relationships, so edits propagate instead of breaking things.' },
  { slug: 'reference-geometry', name: 'Reference Geometry', description: 'Planes, mate connectors and curves that give features somewhere to live.' },
  { slug: 'patterns', name: 'Patterns', description: 'Mirrors and patterns: model once, repeat with intent.' },
  { slug: 'advanced-features', name: 'Advanced Features', description: 'Sweeps, lofts, helices, ribs, draft and the features that make parts look manufactured.' },
  { slug: 'surface-modeling', name: 'Surface Modeling', description: 'Zero-thickness geometry for shapes that solids alone cannot describe.' },
  { slug: 'sheet-metal', name: 'Sheet Metal', description: 'Parts folded from flat stock, designed with the press brake in mind.' },
  { slug: 'assemblies', name: 'Assemblies', description: 'Putting parts together, organizing them, and checking that they fit.' },
  { slug: 'mates', name: 'Mates', description: 'Relationships that remove degrees of freedom between parts.' },
  { slug: 'motion', name: 'Motion', description: 'Mechanisms: relations, animation and kinematic reasoning.' },
  { slug: 'configurations', name: 'Configurations', description: 'One model, many variants: sizes, options and families.' },
  { slug: 'equations', name: 'Equations', description: 'Variables and expressions that turn dimensions into rules.' },
  { slug: 'drawings', name: 'Drawings', description: 'Engineering documentation a shop can build from.' },
  { slug: 'manufacturing', name: 'Manufacturing', description: 'Designing for the process: printing, machining, molding, fastening.' },
  { slug: 'design-intent', name: 'Design Intent', description: 'Deciding what should drive what, and building models that honor it.' },
  { slug: 'debugging', name: 'Debugging', description: 'Diagnosing and repairing sketches, features and assemblies.' },
  { slug: 'top-down-design', name: 'Top-Down Design', description: 'Driving many parts from shared layouts so they always fit.' },
  { slug: 'engineering-design', name: 'Engineering Design', description: 'Requirements, strategy, checks and documentation: the work around the CAD.' },
];
