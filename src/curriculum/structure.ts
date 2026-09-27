import type { CourseSource, ModuleSource } from './types';

export const courses: CourseSource[] = [
  {
    slug: 'level-1',
    level: 1,
    title: 'Foundations',
    subtitle: 'From an empty Part Studio to fully constrained parts',
    description:
      'Assumes no CAD experience. Sketches, constraints and the core solid features, taught with complete tutorials that gradually hand decisions back to you.',
  },
  {
    slug: 'level-2',
    level: 2,
    title: 'Intermediate',
    subtitle: 'Recognizable mechanical parts, built to change',
    description:
      'Variables, configurations, sweeps, lofts, helices, multi-body modelling and the first real components: shafts, couplers, gears and housings.',
  },
  {
    slug: 'level-3',
    level: 3,
    title: 'Advanced',
    subtitle: 'Curves, surfaces, top-down design and assemblies that move',
    description:
      'Guide curves, surface modelling, layout-driven design, assemblies from two parts to many, and mechanisms with relations and motion checks.',
  },
  {
    slug: 'level-4',
    level: 4,
    title: 'Engineering CAD',
    subtitle: 'Design intent, debugging, sheet metal, manufacturing and drawings',
    description:
      'The work engineers are paid for: robust models, broken models repaired, parts designed for real processes, and drawings a shop can build from.',
  },
  {
    slug: 'level-5',
    level: 5,
    title: 'Master / Capstone',
    subtitle: 'Engineering assignments with minimal guidance',
    description:
      'Requirements in, documented designs out. Mechanism and product capstones, then a final engineering challenge evaluated on its deliverables.',
  },
];

export const modules: ModuleSource[] = [
  { slug: 'first-sketches', course: 'level-1', code: '1.1', title: 'First Sketches', summary: 'The Onshape workspace, your first sketches and extrudes, and fully defined geometry.' },
  { slug: 'constraints-and-intent', course: 'level-1', code: '1.2', title: 'Constraints and Intent', summary: 'Lines, arcs and constraints that capture what a shape is supposed to be.' },
  { slug: 'solid-features', course: 'level-1', code: '1.3', title: 'Solid Features', summary: 'Revolve, shell, fillet, chamfer and the Hole feature.' },
  { slug: 'patterns-and-references', course: 'level-1', code: '1.4', title: 'Patterns and References', summary: 'Mirrors, patterns and reference planes: model once, repeat with intent.' },
  { slug: 'foundations-review', course: 'level-1', code: '1.5', title: 'Foundations Review', summary: 'Combining everything, a first repair job, and your first independent part.' },

  { slug: 'parametric-thinking', course: 'level-2', code: '2.1', title: 'Parametric Thinking', summary: 'Variables, expressions and configurations: models that change on purpose.' },
  { slug: 'advanced-features', course: 'level-2', code: '2.2', title: 'Advanced Features', summary: 'Ribs, draft, sweeps, helices, threads and lofts.' },
  { slug: 'multi-body-modeling', course: 'level-2', code: '2.3', title: 'Multi-Body Modeling', summary: 'Booleans, splits, multi-part studios, mate connectors and derived parts.' },
  { slug: 'mechanical-components', course: 'level-2', code: '2.4', title: 'Mechanical Components', summary: 'Shafts, couplers, gears, bearing housings and motor mounts.' },
  { slug: 'intermediate-review', course: 'level-2', code: '2.5', title: 'Intermediate Review', summary: 'Repairing failed features and an independent configurable part.' },

  { slug: 'curves-and-complex-shapes', course: 'level-3', code: '3.1', title: 'Curves and Complex Shapes', summary: 'Splines, guide curves, twisted lofts, 3D paths and curve patterns.' },
  { slug: 'surface-modeling', course: 'level-3', code: '3.2', title: 'Surface Modeling', summary: 'Surfaces, trims, fills, boundary surfaces, continuity and enclosing to solids.' },
  { slug: 'top-down-design', course: 'level-3', code: '3.3', title: 'Top-Down Design', summary: 'Layouts, in-context parts and Variable Studios.' },
  { slug: 'assemblies', course: 'level-3', code: '3.4', title: 'Assemblies', summary: 'From two parts to organized assemblies with standard hardware and clearance checks.' },
  { slug: 'motion', course: 'level-3', code: '3.5', title: 'Motion', summary: 'Pin slots, gear and rack relations, animation and linkage design.' },

  { slug: 'design-intent-workshop', course: 'level-4', code: '4.1', title: 'Design Intent Workshop', summary: 'Models that survive the change requests engineers actually receive.' },
  { slug: 'debugging-clinic', course: 'level-4', code: '4.2', title: 'Debugging Clinic', summary: 'Broken references, bad feature order, failing patterns, conflicting sketches and wrong mates.' },
  { slug: 'sheet-metal', course: 'level-4', code: '4.3', title: 'Sheet Metal', summary: 'From a single bend to multi-part sheet metal assemblies.' },
  { slug: 'manufacturing', course: 'level-4', code: '4.4', title: 'Design for Manufacturing', summary: 'Printing, machining, molding, fits and fasteners.' },
  { slug: 'engineering-drawings', course: 'level-4', code: '4.5', title: 'Engineering Drawings', summary: 'Views, sections, tolerances, GD&T and assembly documentation.' },

  { slug: 'engineering-challenges', course: 'level-5', code: '5.1', title: 'Engineering Challenges', summary: 'Independent problems that combine several advanced skills.' },
  { slug: 'mechanism-capstones', course: 'level-5', code: '5.2', title: 'Mechanism Capstones', summary: 'Vise, jack, gripper, belt drive, gearbox, joints and linkages.' },
  { slug: 'product-capstones', course: 'level-5', code: '5.3', title: 'Product Capstones', summary: 'Complete products: surfaces, sheet metal, frames and robot arms, fully documented.' },
  { slug: 'final-project', course: 'level-5', code: '5.4', title: 'Final Engineering Challenge', summary: 'A specification, a deadline of your choosing, and no tutorial.' },
];
