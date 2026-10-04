/**
 * Skill quizzes. Each question credits one skill in the mastery model.
 *
 * Questions are authored as (correct answer, distractors); `mc` places the correct
 * answer at a position derived from the question id, so answer positions vary
 * without being hand-placed and stay stable between seeds.
 */
import type { QuestionSource, QuizSource } from './types';

type Difficulty = QuestionSource['difficulty'];

export function mc(id: string, skill: string, difficulty: Difficulty, prompt: string, correct: string, wrong: string[], explanation: string): QuestionSource {
  const slots = wrong.length + 1;
  const pos = [...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % slots;
  const choices = [...wrong.slice(0, pos), correct, ...wrong.slice(pos)];
  return { id, skill, difficulty, prompt, choices, answer: pos, explanation };
}

export const quizzes: QuizSource[] = [
  {
    slug: 'sketches-and-constraints',
    title: 'Sketches and Constraints',
    description: 'Dimensions, constraints and what a fully defined sketch means.',
    level: 1,
    questions: [
      mc('sk-01', 'fully-constrained', 1, 'In an Onshape sketch, what does it mean when all the geometry has turned black?', 'The sketch is fully defined: nothing can move unless a dimension or constraint changes.', ['The sketch has an error that must be fixed.', 'Everything in the sketch is construction geometry.', 'The sketch has already been used by a feature.'], 'Blue geometry is under-defined and can still be dragged; black is fully defined. A fully defined sketch changes only when you change its numbers.'),
      mc('sk-02', 'horizontal-vertical', 1, 'A line must stay level whatever else changes. What captures that intent best?', 'A Horizontal constraint on the line.', ['Drawing it carefully by eye.', 'A Coincident constraint between its endpoints.', 'An Equal constraint to another line.'], 'Horizontal states the intent directly. Geometry placed by eye drifts as soon as another dimension changes.'),
      mc('sk-03', 'sketch-dimensions', 2, 'Why should each size in a sketch be dimensioned exactly once?', 'A second dimension for the same size over-defines the sketch: Onshape shows the conflict in red straight away.', ['Extra dimensions make features rebuild slower.', 'Onshape can only display one dimension per line.', 'Dimensions are exported to drawings only once.'], 'Redundant dimensions over-define a sketch. Dimension each size once, in the place that shows the intent.'),
      mc('sk-04', 'construction-geometry', 2, 'What is construction geometry for?', 'Reference geometry that guides and constrains other entities but never forms regions for features.', ['Geometry that is extruded to double depth.', 'Temporary geometry that Onshape deletes when the sketch closes.', 'Geometry drawn outside the sketch plane.'], 'Construction lines and circles (toggle with Q) act as centerlines, hexagon circles or layout guides. They do not create sketch regions.'),
      mc('sk-05', 'equal', 2, 'Four corner arcs of a plate must always have the same radius. What is the cleanest approach?', 'Dimension one arc and make the other three Equal to it.', ['Type the same radius into four separate dimensions.', 'Use four separate fillet features.', 'Draw them the same size by eye.'], 'One dimension plus Equal constraints means one number controls all four corners.'),
      mc('sk-06', 'tangent', 2, 'An arc must join a straight line smoothly, without a kink. Which constraint does that?', 'Tangent', ['Perpendicular', 'Parallel', 'Midpoint'], 'Tangent makes the arc and line share a direction where they meet, so the transition is smooth.'),
      mc('sk-07', 'concentric-midpoint', 2, 'A hole must stay centered on a round boss when the boss moves. What should you do?', 'Make the hole circle concentric with the boss edge.', ['Dimension the hole 0 mm from the boss edge.', 'Place it at the boss center by eye.', 'Make the two circles Equal.'], 'Concentric ties the centers together, so the hole follows the boss wherever it goes.'),
      mc('sk-08', 'symmetric', 3, 'A slot must stay centered on a plate as the plate width changes. Which approach keeps that intent?', 'Constrain the slot symmetric about a centerline through the middle of the plate.', ['Dimension the slot from the left edge.', 'Dimension it from both edges with numbers that add up to the width.', 'Move the slot back to the middle after each change.'], 'Symmetric about a centerline (often through the origin) keeps the slot centered for any width.'),
    ],
  },
  {
    slug: 'solid-features',
    title: 'Solid Features',
    description: 'Extrude, revolve, shell, fillet, chamfer, the Hole feature and the feature list.',
    level: 1,
    questions: [
      mc('sf-01', 'extrude', 1, 'A sketch has a rectangle with a circle inside it. You extrude only the region between them. What do you get?', 'A plate with a through hole where the circle is.', ['A solid plate with no hole.', 'A cylinder only.', 'Nothing: Extrude needs a single closed shape.'], 'Extrude uses the regions you select. Leaving the circle region unselected leaves a hole.'),
      mc('sf-02', 'extrude-remove', 1, 'What does the Remove option of Extrude do?', 'Cuts material away from existing parts wherever the extrusion overlaps them.', ['Deletes the sketch after extruding.', 'Creates a new separate part.', 'Undoes the previous feature.'], 'Remove subtracts the extruded shape from the parts it intersects.'),
      mc('sf-03', 'revolve', 1, 'Besides a profile, what does Revolve need?', 'An axis to revolve around, such as a sketch line or a straight edge.', ['A second profile to blend into.', 'A path curve.', 'A mirror plane.'], 'A revolve spins a profile about an axis; the profile must stay on one side of it.'),
      mc('sf-04', 'shell', 2, 'What does Shell do?', 'Hollows a part to a uniform wall thickness, removing the faces you select.', ['Adds a thin layer of material around the outside only.', 'Turns the part into surfaces.', 'Creates a mold around the part.'], 'Shell keeps the outer shape and leaves walls of the chosen thickness, opening the faces you pick.'),
      mc('sf-05', 'fillet', 2, 'Why are cosmetic fillets usually added near the end of the feature list?', 'Later features would otherwise reference fillet edges and faces, which change easily and break those references.', ['Fillets can only be added once the part is finished.', 'Onshape rebuilds fillets faster at the end.', 'Fillets placed early are not shown in drawings.'], 'Keeping fillets late keeps important references on stable, simple geometry.'),
      mc('sf-06', 'chamfer', 2, 'On an outside edge of a machined part, which edge break is usually cheaper to make?', 'A chamfer', ['A large fillet', 'A variable-radius fillet', 'A sharp edge left as it comes'], 'A chamfer is cut with a simple chamfer tool; outside fillets need a corner-rounding tool or 3D machining. Sharp edges are usually not acceptable.'),
      mc('sf-07', 'hole', 2, 'Why use the Hole feature for a counterbored screw hole instead of two extruded circles?', 'It builds standard sizes and keeps the hole data, which drawings can show as a hole callout.', ['Holes made by extrude cannot be mated.', 'Extruded circles cannot go through a part.', 'The Hole feature makes the part lighter.'], 'The Hole feature knows fastener standards and carries its type and size into drawings.'),
      mc('sf-08', 'feature-tree', 2, 'You edit an early sketch and a later fillet fails. Why is that common?', 'Later features reference edges and faces made earlier; if those change or vanish, the references break.', ['Fillets always fail after any edit.', 'The sketch was not fully defined, so Onshape deleted it.', 'The part was too small for a fillet.'], 'Features build on earlier results. Changing a parent can remove the edge a child depended on.'),
    ],
  },
  {
    slug: 'patterns-and-references',
    title: 'Patterns and References',
    description: 'Mirrors, patterns, planes and projected geometry.',
    level: 1,
    questions: [
      mc('pr-01', 'mirror', 1, 'Besides what to mirror, what does Mirror need?', 'A mirror plane: a plane or a flat face.', ['An axis of rotation.', 'A pattern count.', 'A path curve.'], 'Mirror reflects features, faces or parts across a plane.'),
      mc('pr-02', 'linear-pattern', 1, 'A linear pattern has 5 instances 10 mm apart. How far is the first center from the last?', '40 mm', ['50 mm', '10 mm', '60 mm'], 'Five instances have four gaps: 4 × 10 = 40 mm.'),
      mc('pr-03', 'circular-pattern', 1, 'Eight holes are spaced equally around a full circle. What is the angle between neighbours?', '45°', ['40°', '60°', '36°'], 'A full circle divided by eight instances: 360° ÷ 8 = 45°.'),
      mc('pr-04', 'planes', 2, 'You need to sketch 25 mm above the Top plane. What do you create?', 'A Plane feature offset 25 mm from Top.', ['A sketch on Top moved up with Transform.', 'A 25 mm extrude, then sketch on the part.', 'A new Part Studio.'], 'An offset plane is a stable reference that does not depend on any part.'),
      mc('pr-05', 'sketch-planes', 1, 'Which of these can you start a sketch on?', 'Any plane or flat face, including Front, Top and Right.', ['Only the Top plane.', 'Only default planes, never part faces.', 'Only faces of the first part.'], 'Onshape lets you sketch on any planar face or plane.'),
      mc('pr-06', 'use-project', 2, 'What does Use (project) do in a sketch?', 'Brings existing edges into the sketch as geometry that stays linked to its source.', ['Copies a sketch into another document.', 'Projects the sketch onto a curved face.', 'Turns sketch lines into construction lines.'], 'Used edges update when the source changes, which keeps related parts in step.'),
      mc('pr-07', 'linear-pattern', 3, 'When should a pattern copy features rather than whole parts?', 'When the copies should add to or cut the same part, like a row of holes in one plate.', ['Whenever the pattern has more than ten instances.', 'Only when the pattern is circular.', 'Never; patterning parts is always better.'], 'A feature pattern repeats the feature on the same part; a part pattern makes new parts.'),
      mc('pr-08', 'mirror', 2, 'Why mirror features about the midplane instead of modelling both sides with their own dimensions?', 'The mirrored side updates automatically, so the part stays symmetric after any change.', ['Mirrored features are lighter.', 'Onshape cannot dimension both sides.', 'Mirroring removes the need for a sketch.'], 'Mirroring captures symmetry as intent rather than as matching numbers.'),
    ],
  },
  {
    slug: 'parametric-thinking',
    title: 'Variables and Configurations',
    description: 'Variables, expressions, configuration inputs and parent-child relationships.',
    level: 2,
    questions: [
      mc('pt-01', 'variables', 1, 'How do you use a variable named len in a dimension?', 'Type #len (or an expression containing it).', ['Type $len.', 'Type len in quotes.', 'Drag the variable onto the dimension.'], 'Variables are referenced with #, for example #len or #len / 2.'),
      mc('pt-02', 'variables', 2, 'Which is a valid dimension expression?', '#len / 2 + 5 mm', ['len ÷ 2 + 5', '=len/2+5', '{len}/2+5mm'], 'Expressions combine # variables, arithmetic and units.'),
      mc('pt-03', 'config-inputs', 2, 'Which configuration input types does Onshape offer?', 'List, Checkbox and Configuration variable', ['Slider, Toggle and Table', 'List, Range and Formula', 'Checkbox, Radio and Text'], 'Lists pick rows, Checkboxes switch options on and off, and Configuration variables hold values.'),
      mc('pt-04', 'config-variables', 3, 'What is a Checkbox configuration input typically used for?', 'Suppressing or unsuppressing features, such as an optional mounting tab.', ['Choosing a material.', 'Changing units.', 'Hiding the configuration panel.'], 'A checkbox maps naturally to a feature being present or not.'),
      mc('pt-05', 'parametric-families', 2, 'Why build a washer family as one configured part rather than separate parts?', 'One model holds every size, so a design fix applies to all of them.', ['Separate parts cannot be used in assemblies.', 'Configured parts are always smaller files.', 'Onshape limits a document to one part.'], 'Families belong in one model; users pick the size when they insert it.'),
      mc('pt-06', 'parent-child', 3, 'What is a feature\'s parent?', 'An earlier feature or sketch it references, so changes to the parent flow into it.', ['The Part Studio that contains it.', 'The next feature in the list.', 'The person who created it.'], 'Parent-child links are how changes propagate, and why deleting a parent breaks children.'),
      mc('pt-07', 'variables', 3, 'Which expression keeps a pattern count at least 1 for any length?', 'max(1, floor((#len - 40 mm) / 15 mm))', ['floor((#len - 40 mm) / 15 mm)', 'min(1, floor((#len - 40 mm) / 15 mm))', 'round(#len)'], 'max(1, …) clamps the result so it never drops below one instance.'),
      mc('pt-08', 'config-inputs', 2, 'How do you make a dimension take different values per configuration?', 'Right-click the dimension or feature parameter and configure it.', ['Create a separate Part Studio per value.', 'Type the values separated by commas.', 'Edit the value in each configuration by hand and save each time.'], 'Configuring a parameter adds it to the configuration table.'),
    ],
  },
  {
    slug: 'advanced-features',
    title: 'Sweeps, Lofts, Helices and Threads',
    description: 'Path-based and blended features, ribs and draft.',
    level: 2,
    questions: [
      mc('af-01', 'sweep', 1, 'What does a sweep need?', 'A profile and a path.', ['Two or more profiles.', 'A profile and an axis.', 'A closed loop of edges.'], 'Sweep moves a profile along a path.'),
      mc('af-02', 'loft', 2, 'How does a loft create its shape?', 'By blending between two or more profiles, optionally steered by guide curves.', ['By spinning a profile about an axis.', 'By moving one profile along a path.', 'By thickening a surface.'], 'Lofts transition between profiles; guides control the shape in between.'),
      mc('af-03', 'helix', 1, 'A helix has a 5 mm pitch and 10 turns. How tall is it?', '50 mm', ['5 mm', '10 mm', '31.4 mm'], 'Height = pitch × turns.'),
      mc('af-04', 'threads', 3, 'Why are threads often not modelled as real helical geometry?', 'Modelled threads add heavy geometry, while drawings and manufacturing use the thread callout anyway.', ['Onshape cannot model helical geometry.', 'Modelled threads cannot be 3D printed.', 'Threads are illegal to model.'], 'A thread specification (for example M6 × 1) tells the shop everything; modelled threads are for when you print or visualise them.'),
      mc('af-05', 'rib', 2, 'What does the Rib feature build?', 'A thin wall from an open sketch profile, extended to meet the part.', ['A fillet along an edge.', 'A pattern of bosses.', 'A hollow shell.'], 'Rib turns an open profile into a stiffening wall of a set thickness.'),
      mc('af-06', 'draft', 2, 'Why do molded and cast parts need draft?', 'So faces release from the mold without scraping or sticking.', ['To make parts lighter.', 'So the part looks less boxy.', 'To add strength at corners.'], 'Faces parallel to the pull direction drag on the mold; a degree or two of draft lets them release.'),
      mc('af-07', 'sweep', 3, 'A sweep of a Ø10 circle fails where the path bends with a 3 mm radius. Why?', 'The bend is tighter than the profile\'s radius, so the swept shape would intersect itself.', ['Sweeps cannot follow curved paths.', 'The profile must be square.', 'The path must be longer than 100 mm.'], 'The path radius must exceed the profile\'s own radius, or the inside of the bend folds over itself.'),
      mc('af-08', 'loft', 3, 'A loft between two profiles twists unexpectedly. What usually fixes it?', 'Matching segment counts or using connections to pair up vertices.', ['Adding more fillets first.', 'Converting the loft into an extrude.', 'Making the profiles construction geometry.'], 'Lofts pair vertices between profiles; controlling that pairing removes the twist.'),
    ],
  },
  {
    slug: 'multi-body-modeling',
    title: 'Multi-Part Modelling',
    description: 'New versus Add, Booleans, Split, Transform, Derived and mate connectors.',
    level: 2,
    questions: [
      mc('mb-01', 'multi-part', 1, 'How do you make an extrude create a separate part in the same Part Studio?', 'Choose New instead of Add.', ['Start a new Part Studio.', 'Choose Remove.', 'Hold Shift while extruding.'], 'New creates a new part; Add merges with parts it touches.'),
      mc('mb-02', 'boolean', 2, 'What does a Boolean Subtract do with a tool part?', 'Removes the tool\'s volume from the target parts.', ['Merges the tool with the targets.', 'Keeps only the overlap.', 'Mirrors the tool.'], 'Subtract cuts; Union merges; Intersect keeps the overlap.'),
      mc('mb-03', 'split', 2, 'What can Split use to divide a part?', 'A plane, a face or a surface.', ['Only a sketch circle.', 'Only another part.', 'Only a construction line.'], 'Split cuts parts into pieces with a planar or surface tool, such as a plane, a mate connector, a face or a surface.'),
      mc('mb-04', 'transform', 2, 'What is Transform used for?', 'Moving, rotating or copying parts inside a Part Studio.', ['Changing units.', 'Converting sketches to surfaces.', 'Making an assembly.'], 'Transform repositions or copies bodies within the studio.'),
      mc('mb-05', 'derived', 3, 'What does the Derived feature do?', 'Brings parts from another Part Studio in, linked to their source.', ['Creates a drawing from a part.', 'Converts a part into sheet metal.', 'Duplicates a document.'], 'Derived parts update when the source studio changes (to the version or workspace you chose).'),
      mc('mb-06', 'mate-connectors', 2, 'Why place mate connectors in a Part Studio?', 'They travel with the part into assemblies and make mating faster and more robust.', ['They fix the part in place in the Part Studio.', 'They are required for every extrude.', 'They set the part\'s material.'], 'Connectors defined once on the part are reused every time it is mated.'),
      mc('mb-07', 'multi-part', 3, 'Why model closely related parts in one Part Studio?', 'They can reference each other\'s geometry, so a change to one updates the others.', ['Parts in one studio cannot be mated.', 'It makes each part lighter.', 'Onshape requires it for drawings.'], 'Shared context keeps interfaces in step; unrelated parts are better kept apart.'),
      mc('mb-08', 'boolean', 2, 'After a Boolean Union of two touching parts with Keep tools off, what remains?', 'One merged part.', ['Two parts, now overlapping.', 'The first part only.', 'An empty studio.'], 'Union merges the bodies into one part.'),
    ],
  },
  {
    slug: 'surface-modeling',
    title: 'Surface Modelling',
    description: 'Surfaces, fills, boundary surfaces, enclosing and continuity.',
    level: 3,
    questions: [
      mc('sm-01', 'surface-basics', 1, 'What is a surface body?', 'Zero-thickness geometry that describes a shape but has no volume.', ['A very thin solid.', 'A sketch on a curved face.', 'A part with a transparent appearance.'], 'Surfaces have area but no volume until they are thickened or enclosed.'),
      mc('sm-02', 'enclose', 2, 'What does Enclose do?', 'Creates a solid from surfaces that together bound a closed volume.', ['Wraps a sketch around a cylinder.', 'Hides internal faces.', 'Puts parts into a folder.'], 'If surfaces close a volume, Enclose turns it into a solid.'),
      mc('sm-03', 'surface-trim', 2, 'Why is surface modelling used for consumer products?', 'It gives direct control of freeform shapes and the continuity between them.', ['Surfaces are faster to machine.', 'Solids cannot be curved.', 'Surface models need no features.'], 'Handles, shells and housings need shapes that solid features alone make hard to control.'),
      mc('sm-04', 'fill', 2, 'What does Fill create?', 'A surface patch across a closed loop of edges, optionally matching tangency or curvature.', ['A solid block filling a cavity.', 'A pattern of fills along an edge.', 'A hatch on a drawing.'], 'Fill patches holes in surface models and can blend smoothly into its neighbours.'),
      mc('sm-05', 'boundary-surface', 3, 'How is a boundary surface defined?', 'By curves in two directions, with continuity conditions at its edges.', ['By a single closed sketch.', 'By an axis and an angle.', 'By a thickness value.'], 'Boundary surfaces take U and V curves and can match neighbouring surfaces at their boundaries.'),
      mc('sm-06', 'continuity', 2, 'What does G1 continuity between two surfaces mean?', 'They are tangent where they meet, but curvature may jump.', ['They touch but form a crease.', 'Their curvature matches too.', 'They are the same surface.'], 'G0 touches, G1 is tangent, G2 also matches curvature.'),
      mc('sm-07', 'continuity', 3, 'Which analysis shows curvature continuity visually?', 'Zebra stripes: stripes that flow smoothly across the joint indicate curvature continuity.', ['Mass properties.', 'Measure between two points.', 'Interference detection.'], 'Broken stripes mean G0, kinked stripes G1, smooth stripes G2.'),
      mc('sm-08', 'surface-basics', 2, 'You thicken a surface by 2 mm. What controls which side the material goes?', 'The thicken direction: one side, the other side, or both.', ['The surface\'s color.', 'The order of the sketches.', 'Nothing; it always goes outward.'], 'Thicken lets you choose the side, which matters when the surface is the outside of a product.'),
    ],
  },
  {
    slug: 'assemblies-and-motion',
    title: 'Assemblies and Motion',
    description: 'Mates, limits, relations, standard hardware and clearance checks.',
    level: 3,
    questions: [
      mc('am-01', 'assembly-basics', 1, 'Why fix one part in an assembly?', 'So there is a stationary reference that everything else mates to.', ['So it can be exported.', 'So Onshape can calculate its mass.', 'To hide it.'], 'One grounded part stops the whole assembly from floating.'),
      mc('am-02', 'fastened-mate', 1, 'How many degrees of freedom does a Fastened mate leave?', 'None: all six are removed.', ['One rotation.', 'One translation.', 'Three rotations.'], 'Fastened locks the two parts together completely.'),
      mc('am-03', 'revolute-mate', 1, 'What motion does a Revolute mate allow?', 'Rotation about one axis.', ['Sliding along one axis.', 'Rotation and sliding along one axis.', 'Free motion in a plane.'], 'Revolute is a hinge.'),
      mc('am-04', 'slider-cylindrical', 2, 'How does a Cylindrical mate differ from a Slider?', 'Cylindrical allows rotation and translation along one axis; Slider allows translation only.', ['They are identical.', 'Slider allows rotation only.', 'Cylindrical removes all motion.'], 'A shaft in a plain bushing is cylindrical; a drawer on rails is a slider.'),
      mc('am-05', 'mate-limits', 2, 'A hinge may open only from 0° to 110°. What do you add?', 'Limits on the revolute mate.', ['A second revolute mate.', 'A Fastened mate at 110°.', 'A Gear relation.'], 'Limits bound a mate\'s motion to a range.'),
      mc('am-06', 'mate-relations', 2, 'What does a Gear relation link?', 'Two rotations at a ratio.', ['A rotation and a translation.', 'Two translations.', 'Two parts\' materials.'], 'Rack and pinion links rotation to translation; Screw does it on one cylindrical mate.'),
      mc('am-07', 'interference', 2, 'Where do you find Interference detection?', 'In the analysis tools at the bottom right of the graphics area.', ['In the sketch toolbar.', 'In the Part Studio feature list.', 'Only in drawings.'], 'Interference detection lives with Measure and Mass properties among the analysis tools.'),
      mc('am-08', 'standard-content', 2, 'Why insert screws from Standard content instead of modelling them?', 'They have correct standard geometry and properties for the BOM, with no modelling time.', ['Modelled screws cannot be mated.', 'Standard content parts weigh nothing.', 'Onshape does not allow modelling screws.'], 'Standard content provides ISO and ANSI hardware with proper names and properties.'),
      mc('am-09', 'mechanism-design', 3, 'In a four-bar linkage with shortest link s, longest l and others p and q, what does s + l ≤ p + q tell you?', 'At least one link can rotate fully (the Grashof condition).', ['The linkage cannot move.', 'All links rotate fully in every arrangement.', 'The linkage is overconstrained.'], 'Grashof linkages have a link that can make full revolutions; which one depends on which link is fixed.'),
    ],
  },
  {
    slug: 'design-intent-and-debugging',
    title: 'Design Intent and Debugging',
    description: 'Robust references, change requests and repairing broken models.',
    level: 4,
    questions: [
      mc('di-01', 'design-intent', 1, 'What is design intent?', 'How a model should behave when it changes, captured in its constraints, references and feature choices.', ['The designer\'s notes in the document.', 'The final appearance of the part.', 'The order of the tabs in a document.'], 'Two models can look identical and behave completely differently when a dimension changes.'),
      mc('di-02', 'robust-modeling', 2, 'Which reference is usually the most robust to sketch on or dimension from?', 'A default plane or a stable face from an early feature.', ['A face created by a late fillet.', 'An edge of a chamfer.', 'The face of a pattern instance.'], 'Faces from late, detail features change often; early, simple geometry changes least.'),
      mc('di-03', 'debug-sketch', 2, 'After adding a dimension, parts of a sketch turn red. What is the likely cause?', 'The sketch is over-defined: the new dimension conflicts with existing constraints or dimensions.', ['The sketch is under-defined.', 'The dimension is in the wrong units.', 'The sketch plane was deleted.'], 'Remove the conflicting dimension or constraint; each size should be defined once.'),
      mc('di-04', 'debug-features', 2, 'A feature fails after you deleted an earlier sketch. What is the first step?', 'Open the failed feature, read the error, and reselect the missing reference.', ['Delete every feature after the failure.', 'Start a new Part Studio.', 'Undo until it works, then stop editing.'], 'Errors name what is missing; repair the reference rather than rebuilding everything.'),
      mc('di-05', 'debug-features', 3, 'A new feature must come before features that already exist. How do you insert it there?', 'Drag the rollback bar above those features, add it, then move the bar back.', ['Add it at the end and reorder later.', 'Copy the whole feature list.', 'Suppress every later feature first.'], 'The rollback bar lets you insert features at the point in history where they belong.'),
      mc('di-06', 'debug-assembly', 2, 'After editing a part, it jumps to a strange position in the assembly. What is the likely cause?', 'A mate referenced geometry that changed or disappeared, so the mate needs new references.', ['The assembly is corrupted.', 'The part changed material.', 'The part was renamed.'], 'Mates attach to faces, edges or connectors; if those change, the mate may solve differently or fail.'),
      mc('di-07', 'robust-modeling', 3, 'A pattern count is floor((#len − 40 mm) / 15 mm). What happens at len = 30 mm?', 'The count becomes −1 and the pattern fails; wrapping it in max(1, …) fixes it.', ['The count becomes 0 and the pattern shows no holes.', 'Onshape rounds it up to 1 automatically.', 'Nothing; patterns accept negative counts.'], 'floor(−10 / 15) = −1. Test extreme inputs and clamp expressions.'),
      mc('di-08', 'design-intent', 2, 'Holes must stay 10 mm from the nearest edges as a plate grows. How should they be dimensioned?', 'From the nearest edges (or symmetric about the center, if that is the intent).', ['From the far edges.', 'From the origin with fixed coordinates.', 'By eye, then fixed.'], 'Dimension from what the intent refers to; then changes keep the relationship.'),
    ],
  },
  {
    slug: 'sheet-metal-and-manufacturing',
    title: 'Sheet Metal and Manufacturing',
    description: 'Bends and flats, and designing for printing, machining, molding, fits and fasteners.',
    level: 4,
    questions: [
      mc('mf-01', 'sheet-metal-model', 1, 'In Onshape sheet metal, which radius is the Bend radius parameter?', 'The inside radius of each bend.', ['The outside radius.', 'The radius at the neutral axis.', 'The radius of the punch tool.'], 'Bend radius is the inside radius; the outside radius is that plus the thickness.'),
      mc('mf-02', 'flat-pattern', 2, 'What does the K factor describe?', 'Where the neutral axis sits across the thickness, as a fraction measured from the inside face.', ['The steel grade.', 'The bend angle in radians.', 'The ratio of flange height to thickness.'], 'The neutral axis neither stretches nor compresses, so its length sets the flat length.'),
      mc('mf-03', 'flat-pattern', 3, 'What is the bend allowance of a 90° bend with inside radius R, thickness T and K factor K?', 'π/2 × (R + K × T)', ['π × (R + T)', 'π/2 × R', '2 × (R + K × T)'], 'The neutral axis runs at R + K × T; a quarter turn of it is π/2 times that radius.'),
      mc('mf-04', 'reliefs', 2, 'Why add corner reliefs where flanges meet?', 'So the material can bend without tearing or overlapping at the corner.', ['To make the part lighter.', 'To add stiffness.', 'To hold screws.'], 'Two bends meeting at a corner compete for material; a relief removes it.'),
      mc('mf-05', 'flanges-bends', 3, 'With Outer alignment, where does a flange sit relative to the base edge?', 'Its outside face is flush with the base edge, so the outside size stays the same.', ['Its inside face is flush with the base edge.', 'It is centered on the base edge.', 'It is offset by the bend radius.'], 'Outer keeps the outside size. With Inner, the flange\'s inner face lines up with the edge instead, so the outside grows by the sheet thickness.'),
      mc('mf-06', 'dfm-machining', 2, 'Why do milled pockets have rounded inside vertical corners?', 'End mills are round, so they cannot cut sharp inside corners.', ['Rounded corners are required by standards.', 'Sharp corners cannot be modelled.', 'To save material.'], 'Make the corner radius a little larger than the tool radius.'),
      mc('mf-07', 'dfm-molding', 2, 'Why should ribs on a molded part be thinner than the wall they support?', 'Thick junctions cool more slowly and shrink more, leaving sink marks on the visible face.', ['Thin ribs are stronger.', 'Molds cannot fill thick ribs.', 'To make the part flexible.'], 'Around half to two-thirds of the nominal wall is a common guideline.'),
      mc('mf-08', 'fits-clearances', 3, 'What kind of fit is H7/g6?', 'A close clearance fit on the hole-basis system.', ['An interference fit.', 'A loose running fit.', 'A transition fit.'], 'H7 hole with a g6 shaft always leaves a small clearance, for precise sliding or locating.'),
      mc('mf-09', 'fasteners', 2, 'What is the ISO 273 medium clearance hole for an M6 screw?', '6.6 mm', ['6.0 mm', '6.4 mm', '7.0 mm'], 'ISO 273 gives 6.4 (fine), 6.6 (medium) and 7.0 mm (coarse) for M6.'),
      mc('mf-10', 'dfm-printing', 2, 'What is a common rule for unsupported overhangs in FDM printing?', 'Keep them within about 45° of vertical.', ['Any angle works if printed slowly.', 'Keep them within 10° of horizontal.', 'Overhangs must be exactly 90°.'], 'Steeper than about 45° from vertical, each layer has too little support below it.'),
    ],
  },
  {
    slug: 'engineering-drawings',
    title: 'Engineering Drawings',
    description: 'Views, sections, dimensions, tolerances and assembly documentation.',
    level: 4,
    questions: [
      mc('dr-01', 'drawing-views', 1, 'What is true of projected views?', 'They stay aligned with their base view and update with the model.', ['They are independent pictures.', 'They must be drawn by hand.', 'They show only hidden lines.'], 'Projected views follow the base view and the model.'),
      mc('dr-02', 'section-detail', 2, 'What is a detail view for?', 'Showing a small region at a larger scale.', ['Showing the inside of a part.', 'Listing the parts.', 'Rotating the model.'], 'Detail views enlarge small features so they can be dimensioned clearly.'),
      mc('dr-03', 'section-detail', 2, 'What does a section view show?', 'The part cut along a line, with the cut material hatched.', ['The part from below.', 'A 3D view of the part.', 'The part at double scale.'], 'Sections reveal internal features such as bores, grooves and keyways.'),
      mc('dr-04', 'drawing-annotation', 2, 'Why dimension from datums rather than in a chain?', 'Chains stack tolerances; dimensions from a datum keep each feature\'s error independent.', ['Datum dimensions take less space.', 'Chains cannot be toleranced.', 'Onshape does not allow chains.'], 'With chains, errors add up along the chain; datum dimensioning avoids that.'),
      mc('dr-05', 'tolerancing', 3, 'What does a position tolerance control?', 'How far a feature\'s axis or center may be from its true position relative to the datums.', ['The feature\'s diameter.', 'The surface finish.', 'The feature\'s color.'], 'Position controls location; size tolerances control size.'),
      mc('dr-06', 'tolerancing', 2, 'What is a datum?', 'A reference feature, such as a face or an axis, from which other features are located and inspected.', ['Any dimension.', 'The drawing\'s title block.', 'A default plane in the Part Studio.'], 'Datums should be functional: what the part sits on or locates by.'),
      mc('dr-07', 'assembly-drawings', 2, 'What do balloons on an assembly drawing do?', 'Link each part in the view to its row in the bill of materials.', ['Show hidden lines.', 'Mark welds.', 'Show the part\'s mass.'], 'Balloon numbers match BOM item numbers.'),
      mc('dr-08', 'drawing-annotation', 2, 'What does a hole callout show?', 'The hole\'s size, type (for example counterbore or thread) and count, in one note.', ['Only the hole\'s depth.', 'The drill\'s brand.', 'The hole\'s location.'], 'Callouts carry the Hole feature\'s data into the drawing.'),
    ],
  },
  {
    slug: 'engineering-design',
    title: 'Engineering Design',
    description: 'Requirements, modelling plans, engineering checks and releasing a design.',
    level: 5,
    questions: [
      mc('ed-01', 'requirements', 2, 'Which of these is a verifiable requirement?', 'Travel at least 600 mm, measured between the carriage limits.', ['The slider should be smooth.', 'Use good-quality rails.', 'The design should look professional.'], 'A requirement is verifiable when it names a quantity, a limit and how it will be checked.'),
      mc('ed-02', 'requirements', 2, 'A "should" conflicts with a "must". What do you do?', 'Meet the must, and record the conflict and the decision.', ['Meet the should; it came first.', 'Ignore both.', 'Pick whichever is easier without noting it.'], 'Musts are non-negotiable; documenting the trade-off keeps everyone informed.'),
      mc('ed-03', 'modeling-strategy', 2, 'What should a modelling plan decide before the first feature?', 'Studios, what drives what (layouts, variables, configurations) and the order of work.', ['Colors and appearances.', 'The drawing template only.', 'Nothing; plans slow you down.'], 'A short plan prevents rework and makes models others can edit.'),
      mc('ed-04', 'engineering-checks', 2, 'A GT2 belt runs on a 20-tooth pulley. How far does the carriage move per pulley revolution?', '40 mm', ['20 mm', '62.8 mm', '12.7 mm'], 'GT2 pitch is 2 mm: 20 teeth × 2 mm = 40 mm per revolution.'),
      mc('ed-05', 'engineering-checks', 3, 'A 200-step motor with 16× microstepping moves 40 mm per revolution. How many microsteps per mm?', '80', ['5', '320', '8'], '200 × 16 = 3200 microsteps per revolution; 3200 ÷ 40 = 80 per mm.'),
      mc('ed-06', 'design-documentation', 2, 'Why export drawings from a version rather than from the workspace?', 'A version is frozen; the workspace keeps changing.', ['Workspaces cannot export PDFs.', 'Versions export faster.', 'Versions hide the title block.'], 'What you send must match a record you can open again later.'),
      mc('ed-07', 'engineering-checks', 3, 'When are CAD measurements and hand calculations not enough?', 'When loads, stresses or temperatures matter: then analysis or testing is needed.', ['Never; CAD checks are always sufficient.', 'Only for parts over 1 kg.', 'Only for sheet metal.'], 'Geometric checks confirm fit and motion; they do not predict strength.'),
      mc('ed-08', 'design-documentation', 2, 'What belongs in a change record?', 'What changed, why, and which version it applies to.', ['Only the new file name.', 'The designer\'s working hours.', 'A copy of every drawing.'], 'Change records let someone understand a revision without asking you.'),
    ],
  },
];
