/**
 * The placement test: five questions per level, easiest level first. Scoring and
 * placement rules live in src/server/engine/scoring.ts (≥ 75 % per level, stop at
 * the first gap, never place beyond level 4).
 */
import { mc } from './quizzes';
import type { AssessmentQuestionSource, AssessmentSource } from './types';

const at =
  (level: AssessmentQuestionSource['level']) =>
  (...args: Parameters<typeof mc>): AssessmentQuestionSource => ({ ...mc(...args), level });

const l1 = at(1);
const l2 = at(2);
const l3 = at(3);
const l4 = at(4);
const l5 = at(5);

export const assessments: AssessmentSource[] = [
  {
    slug: 'placement',
    kind: 'placement',
    title: 'Placement test',
    description: 'Twenty-five questions from all five levels. It finds a starting level and the skills worth reviewing first.',
    level: null,
    questions: [
      l1('pl-1-1', 'fully-constrained', 1, 'Part of your sketch is still blue. What does that mean?', 'It is under-defined: it can still move.', ['It is fully defined.', 'It is over-defined.', 'It is construction geometry.'], 'Blue means under-defined, black means fully defined.'),
      l1('pl-1-2', 'extrude-remove', 1, 'You want Extrude to cut a pocket into an existing part. Which option do you choose?', 'Remove', ['New', 'Add', 'Intersect'], 'Remove subtracts the extruded shape from the part.'),
      l1('pl-1-3', 'revolve', 1, 'Which shape is best made with a single Revolve?', 'A round knob with a curved profile.', ['A rectangular bracket.', 'A plate with a slot.', 'A coil spring.'], 'Revolve spins a profile about an axis, which suits turned, round shapes.'),
      l1('pl-1-4', 'circular-pattern', 1, 'Six holes are spaced equally around a full circle. What angle separates neighbours?', '60°', ['45°', '30°', '72°'], 'A full circle divided by six instances: 360° ÷ 6 = 60°.'),
      l1('pl-1-5', 'hole', 2, 'Why use the Hole feature for a counterbored screw hole?', 'It builds standard sizes and passes the hole data to drawing callouts.', ['It is the only way to make a round hole.', 'It makes the part lighter.', 'Extruded holes cannot be patterned.'], 'The Hole feature knows fastener standards and keeps the specification.'),

      l2('pl-2-1', 'variables', 1, 'What does #w * 2 mean in a dimension field?', 'Twice the value of the variable w.', ['The text "w" twice.', 'The second configuration of w.', 'w squared.'], 'Variables are referenced with # inside expressions.'),
      l2('pl-2-2', 'config-inputs', 2, 'Which configuration inputs does Onshape offer?', 'List, Checkbox and Configuration variable.', ['List and Table only.', 'Slider and Toggle.', 'Number and Text.'], 'Those three input types drive every configured value and suppression state.'),
      l2('pl-2-3', 'loft', 2, 'Which feature makes a smooth transition from a square opening to a round one?', 'Loft', ['Revolve', 'Shell', 'Mirror'], 'A loft blends between profiles of different shapes.'),
      l2('pl-2-4', 'multi-part', 2, 'How do you make a second, separate part in the same Part Studio with Extrude?', 'Choose New.', ['Choose Add.', 'Choose Remove.', 'Open a second Part Studio; one studio holds one part.'], 'New creates a separate part; a Part Studio can hold many parts.'),
      l2('pl-2-5', 'helix', 2, 'A helix has a 4 mm pitch and 12.5 turns. How tall is it?', '50 mm', ['16.5 mm', '48 mm', '3.125 mm'], 'Height = pitch × turns = 4 × 12.5.'),

      l3('pl-3-1', 'continuity', 2, 'What does G2 continuity between two surfaces mean?', 'Their curvature matches where they meet.', ['They only touch.', 'They are tangent but curvature may jump.', 'They are the same surface.'], 'G0 touches, G1 is tangent, G2 matches curvature.'),
      l3('pl-3-2', 'enclose', 2, 'Which feature turns surfaces that bound a closed volume into a solid?', 'Enclose', ['Shell', 'Split', 'Transform'], 'Enclose fills a closed set of surfaces with a solid.'),
      l3('pl-3-3', 'layout-sketches', 3, 'What is the point of a layout sketch in top-down design?', 'Parts reference one shared skeleton, so changing it updates every part.', ['It replaces the need for parts.', 'It is only used in drawings.', 'It stores material data.'], 'A layout captures interfaces once; parts follow it.'),
      l3('pl-3-4', 'mate-relations', 3, 'A pinion has a 20 mm pitch diameter. How far does one turn move the rack?', 'About 62.8 mm (π × 20).', ['20 mm', '10 mm', '125.7 mm'], 'One turn moves the rack the pitch circumference.'),
      l3('pl-3-5', 'mate-limits', 2, 'A lid must open only from 0° to 110°. What do you use?', 'Limits on its revolute mate.', ['A Fastened mate.', 'A Gear relation.', 'A second assembly.'], 'Mate limits bound a motion to a range.'),

      l4('pl-4-1', 'flat-pattern', 3, 'With the same bends, raising the K factor makes the flat pattern…', 'longer', ['shorter', 'unchanged', 'thinner'], 'Bend allowance π/2 × (R + K × T) grows with K.'),
      l4('pl-4-2', 'fits-clearances', 4, 'Hole Ø8 H7 (0 / +0.015) and shaft Ø8 g6 (−0.005 / −0.014). What is the maximum clearance?', '0.029 mm', ['0.005 mm', '0.015 mm', '0.010 mm'], 'Largest hole minus smallest shaft: 8.015 − 7.986 = 0.029 mm.'),
      l4('pl-4-3', 'dfm-molding', 3, 'Why are screw bosses on molded parts cored (hollow)?', 'A solid boss is a thick section that shrinks and leaves sink marks.', ['Cored bosses are easier to paint.', 'Screws need air around them.', 'To make the part heavier.'], 'Uniform wall thickness is the main molding rule; coring keeps bosses thin.'),
      l4('pl-4-4', 'tolerancing', 3, 'Where should datums be placed?', 'On functional features: what the part sits on and locates by.', ['On the largest face, whatever it does.', 'On cosmetic fillets.', 'Anywhere, as long as there are three.'], 'Datums should match how the part works and is inspected.'),
      l4('pl-4-5', 'debug-features', 3, 'Features that referenced fillet edges fail when the fillet is removed. What is the better practice?', 'Reference stable geometry and add cosmetic fillets last.', ['Never use fillets.', 'Add fillets first.', 'Copy the fillet into every sketch.'], 'Detail features change often; references on them are fragile.'),

      l5('pl-5-1', 'requirements', 3, 'Which is a verifiable requirement?', 'Mass without the camera at most 3 kg, from Mass properties with materials assigned.', ['The slider must be light.', 'Use aluminium.', 'It should feel solid.'], 'Verifiable requirements name a quantity, a limit and a check.'),
      l5('pl-5-2', 'engineering-checks', 3, 'A gearbox has two stages of 17 : 51. What is the overall reduction?', '9 : 1', ['6 : 1', '3 : 1', '34 : 1'], 'Stages multiply: 3 × 3 = 9.'),
      l5('pl-5-3', 'modeling-strategy', 3, 'A product comes in three sizes. What is usually the best model structure?', 'One Part Studio with a configuration input driving the sizes.', ['Three copied Part Studios.', 'Three documents.', 'One size, scaled with Transform.'], 'One configured model keeps every size in step.'),
      l5('pl-5-4', 'design-documentation', 3, 'What comes first when releasing a design?', 'Check the drawings against the model, then create a named version.', ['Export PDFs from the workspace.', 'Delete old versions.', 'Rename the document.'], 'Checked drawings, then a frozen version to export from.'),
      l5('pl-5-5', 'engineering-checks', 4, 'A 100 g payload is held 270 mm from a shoulder axis, arm horizontal. Ignoring the arm, what torque is needed?', 'About 0.26 N·m', ['About 2.6 N·m', 'About 27 N·m', 'About 0.027 N·m'], '0.1 kg × 9.81 m/s² × 0.27 m ≈ 0.265 N·m.'),
    ],
  },
];
