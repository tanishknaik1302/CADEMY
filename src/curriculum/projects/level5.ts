/* LEVEL 5 · Master / Capstone: 5.1 Engineering Challenges, 5.2 Mechanism Capstones, 5.3 Product Capstones, 5.4 Final Engineering Challenge */
import { A, L, M, N, R, angleEvidence, check, checklist, countEvidence, dims, lengthEvidence, mistakes, project, ratioEvidence, steps, urlEvidence } from '../define';
import { PI, cosd, deg, sind, tand } from '../geometry';
import type { DrawingItem, EvidenceSpec, ProjectSource } from '../types';

const P: ProjectSource[] = [];

const docLink = (help = 'Paste the link to your Onshape document.') => urlEvidence('document', 'Onshape document link', help);

/** Evidence with only a range: used where the learner chooses the value within limits. */
const rangeEvidence = (id: string, label: string, kind: EvidenceSpec['kind'], spec: { min?: number; max?: number }, help: string): EvidenceSpec => ({
  id,
  label,
  kind,
  ...spec,
  required: true,
  help,
});

const volumeOf = (id: string, label: string, expected: number, help: string): EvidenceSpec => ({ id, label, kind: 'volume', expected, relTol: 0.005, required: true, help });

/** Exact pitch length of an open belt around pulleys of pitch radii r1 ≤ r2 at center distance c. */
function beltLength(r1: number, r2: number, c: number) {
  const phi = Math.asin((r2 - r1) / c);
  return 2 * c * Math.cos(phi) + PI * (r1 + r2) + 2 * phi * (r2 - r1);
}

/** Center distance giving a belt pitch length, by bisection (length grows with distance). */
function centerForBelt(r1: number, r2: number, length: number) {
  let lo = r1 + r2;
  let hi = length / 2;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (beltLength(r1, r2, mid) < length) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/* ═══════════════════════════ 5.1 Engineering Challenges ═══════════════════════════ */

/* P121 ─ From Specification to Dimensions */
{
  const d = dims({
    bl: L(100, 'Board length'),
    bw: L(70, 'Board width'),
    bt: L(1.6, 'Board thickness'),
    bc: L(2, 'Clearance, board edge to inside wall'),
    ch: L(18, 'Tallest component above the board'),
    cu: L(3, 'Tallest component below the board'),
    uc: L(2, 'Clearance under the lowest component'),
    lc: L(3, 'Clearance above the tallest component'),
    sl: L(110, 'Mounting slot length'),
    sw: L(80, 'Mounting slot width'),
    sm: L(0.5, 'Clearance in the slot, per side'),
    mw: L(2, 'Minimum side wall'),
    hw: L(3, 'House-style side wall'),
    fl: L(2.5, 'Floor and lid thickness'),
  });
  const v = d.v;
  const inL = v.bl + 2 * v.bc;
  const inW = v.bw + 2 * v.bc;
  const so = v.cu + v.uc;
  const inH = so + v.bt + v.ch + v.lc;
  const maxWall = Math.min((v.sl - 2 * v.sm - inL) / 2, (v.sw - 2 * v.sm - inW) / 2);
  const items: DrawingItem[] = [
    ['r', 0, 0, inL, inH],
    ['r', v.bc, so, v.bl, v.bt],
    ['r', 30, so + v.bt, 25, v.ch],
    ['r', 70, so - v.cu, 12, v.cu],
    ['r', 4, 0, 5, so, 't'],
    ['r', inL - 9, 0, 5, so, 't'],
    ['dh', 0, 0, v.bc, 0, -7, '{bc}'],
    ['dh', v.bc, so, v.bc + v.bl, so, -15, '{bl}'],
    ['dv', 20, so, 20, so + v.bt, 13, '{bt}'],
    ['dv', 55, so + v.bt, 55, so + v.bt + v.ch, 63, '{ch}'],
    ['dv', 55, so + v.bt + v.ch, 55, inH, 63, '{lc}'],
    ['dv', 82, so - v.cu, 82, so, 90, '{cu}'],
    ['dv', 82, 0, 82, so - v.cu, 90, '{uc}'],
    ['t', inL / 2, inH + 5, 'INSIDE HEIGHT = ?   WALL = ?', 'm'],
  ];
  P.push(
    project({
      slug: 'spec-to-dimensions',
      title: 'From Specification to Dimensions',
      module: 'engineering-challenges',
      type: 'part',
      independence: 'partial',
      difficulty: 7,
      minutes: 90,
      summary: 'An enclosure whose every size comes from a written specification, including one requirement that cannot be met.',
      brief:
        'A controller board ({{dim:bl}} × {{dim:bw}}, {{dim:bt}} thick) needs an enclosure. Components stand {{dim:ch}} above the board and {{dim:cu}} below it. The box must slide into a {{dim:sl}} × {{dim:sw}} mounting slot with {{dim:sm}} clearance per side, and house style says side walls should be {{dim:hw}}. No size is given directly: you derive them, and you find the conflict.',
      skills: { introduces: ['requirements'], practices: ['variables', 'layout-sketches'] },
      prerequisites: ['drawing-package', 'pcb-enclosure'],
      learningObjectives: ['Separate musts from shoulds.', 'Derive dimensions from requirements.', 'Detect and resolve a requirement conflict in writing.'],
      engineeringObjectives: ['Every size traced to a requirement; the conflict resolved in favour of the musts.'],
      onshapeConcepts: ['Variables', 'Layout sketch', 'Extrude and Shell', 'Measure'],
      requirements: [
        'Must: {{dim:bc}} between the board edges and the inside walls.',
        'Must: {{dim:uc}} under the lowest component, {{dim:lc}} above the tallest one.',
        'Must: fit the {{dim:sl}} × {{dim:sw}} slot with at least {{dim:sm}} per side.',
        'Must: side walls at least {{dim:mw}}; floor and lid {{dim:fl}} thick.',
        'Should: side walls {{dim:hw}} (house style).',
      ],
      dimensions: d.list,
      constraints: ['Sizes are variables built from the specification numbers, not typed results.'],
      steps: steps(
        ['Milestone 1: sort the spec', 'List every requirement as must or should and group them: function, interface, envelope. Mark the one conflict. {{skill:requirements}}'],
        ['Milestone 2: derive the numbers', 'Write inside length, inside height and the thickest wall that still fits the slot as expressions of the spec, and create them as variables.'],
        ['Milestone 3: layout and model', 'A layout sketch driven by the variables, then the box and its lid.'],
        ['Milestone 4: verify', 'Measure inside and outside sizes and write down the wall decision and why.'],
      ),
      hints: [
        'Only musts are non-negotiable; a should gives way when it conflicts with one.',
        'Work outward from the board: clearances give the inside, walls give the outside.',
        'Inside length = {{dim:bl}} + 2 × {{dim:bc}}; the slot limits the outside to {{dim:sl}} − 2 × {{dim:sm}}.',
        'With {{dim:hw}} walls the box is exactly as long as the slot, leaving no clearance at all: the should loses.',
      ],
      commonMistakes: mistakes(
        ['Designing the outside first.', 'Start from what goes inside; the envelope then tells you how much wall you can afford.'],
        ['Quietly ignoring the house style.', 'Record the conflict and the decision; that note is part of the work.'],
      ),
      checklist: checklist(['Requirements sorted into musts and shoulds.', 'Conflict found and resolved in writing.', 'Sizes driven by variables.'], ['Inside and outside sizes measured.']),
      evidence: [
        lengthEvidence('inside-l', 'Inside length', { expected: inL, absTol: 0.05 }, 'Measure between opposite inside walls.'),
        lengthEvidence('inside-h', 'Inside height, floor to lid underside', { expected: inH, absTol: 0.05 }, 'Measure with the lid in place, or add the lid recess to the base depth.'),
        lengthEvidence('wall', 'Side wall thickness you chose', { min: v.mw, max: maxWall }, `Any wall from ${v.mw} to ${maxWall} mm meets every must.`),
        lengthEvidence('outside-l', 'Outside length', { max: v.sl - 2 * v.sm }, 'Measure the finished box.'),
      ],
      extensions: ['Add a cable gland on one end: which requirement does it create, and which size changes?'],
      solution:
        'Inside {{dim:bl}} + 2 × {{dim:bc}} by {{dim:bw}} + 2 × {{dim:bc}}; standoffs {{dim:cu}} + {{dim:uc}} tall; inside height = standoffs + {{dim:bt}} + {{dim:ch}} + {{dim:lc}}. The slot allows walls of at most (110 − 1 − 104) / 2 = 2.5 mm, so {{dim:hw}} walls would leave no clearance. Walls of 2.5 mm meet every must and come as close to the house style as the slot allows.',
      drawing: { views: [{ name: 'SCHEMATIC (STACK-UP)', items }] },
      checks: [
        check(Math.abs(maxWall - 2.5) < 1e-9 && inL === 104, 'Solution numbers match the specification.'),
        check(maxWall < v.hw && maxWall >= v.mw, 'The house style really conflicts, and the must is achievable.'),
      ],
      related: ['pcb-enclosure'],
    }),
  );
}

/* P122 ─ Plan First: Storage Box Family */
{
  const d = dims({
    sL: L(100, 'Small: length'),
    sW: L(80, 'Small: width'),
    sH: L(50, 'Small: height'),
    mL: L(150, 'Medium: length'),
    mW: L(100, 'Medium: width'),
    mH: L(60, 'Medium: height'),
    lL: L(200, 'Large: length'),
    lW: L(150, 'Large: width'),
    lH: L(80, 'Large: height'),
    t: L(2, 'Wall and floor thickness'),
    cl: L(0.3, 'Lid plug clearance per side'),
  });
  const v = d.v;
  const body = (l: number, w: number, h: number) => l * w * h - (l - 2 * v.t) * (w - 2 * v.t) * (h - v.t);
  P.push(
    project({
      slug: 'plan-storage-family',
      title: 'Plan First: Storage Box Family',
      module: 'engineering-challenges',
      type: 'part',
      independence: 'partial',
      difficulty: 7,
      minutes: 90,
      parts: 2,
      summary: 'Three box sizes and a lid that fits each of them, from a written modelling plan made before the first feature.',
      brief:
        'A product family is easy to model badly: three copies, three lids, three chances for mistakes. Write the plan first. Decide what drives what, how many Part Studios you need, and which features reference which, and only then open Onshape.',
      skills: { introduces: ['modeling-strategy'], practices: ['config-inputs', 'shell', 'use-project'] },
      prerequisites: ['spec-to-dimensions', 'modular-trays'],
      learningObjectives: ['Write a modelling plan.', 'Choose drivers: configuration, variables, references.', 'Check a plan against every configuration.'],
      engineeringObjectives: ['One studio, one configuration input, a lid that follows every size.'],
      onshapeConcepts: ['Configuration (List)', 'Shell', 'Use (project edges)', 'Mass properties per configuration'],
      requirements: [
        'Sizes S {{dim:sL}} × {{dim:sW}} × {{dim:sH}}, M {{dim:mL}} × {{dim:mW}} × {{dim:mH}}, L {{dim:lL}} × {{dim:lW}} × {{dim:lH}} (outside).',
        'Walls and floor {{dim:t}}, open top.',
        'A lid with a plug {{dim:cl}} smaller than the opening on each side, in the same Part Studio.',
      ],
      dimensions: d.list,
      constraints: ['One Part Studio. The lid never repeats a box number; it references the box.'],
      steps: steps(
        ['Milestone 1: the plan', 'Before any feature, write: studios, the configuration and what it drives, what the lid references, and the feature order. {{skill:modeling-strategy}}'],
        ['Milestone 2: skeleton', 'A List configuration input (S, M, L) driving length, width and height, and a footprint sketch that uses them.'],
        ['Milestone 3: box and lid', 'Box shelled {{dim:t}} from the top face; lid sketched from the box\'s top edges with Use, plug offset {{dim:cl}} inward.'],
        ['Milestone 4: test the plan', 'Switch through S, M and L: nothing fails, the lid fits, and the body volumes match.'],
      ),
      hints: [
        'Decide what drives what before you model anything.',
        'Sizes belong in a configuration; the lid should reference the box rather than repeat its numbers.',
        'A List input with three rows drives three dimensions; the lid sketch uses the box\'s top edges.',
        'Body volume = L × W × H − (L − 2t)(W − 2t)(H − t).',
      ],
      commonMistakes: mistakes(
        ['Three copies of the Part Studio, one per size.', 'One configured studio: a change to the lid happens once.'],
        ['A lid sketched with its own numbers.', 'It breaks in the first size you did not test.'],
      ),
      checklist: checklist(['Plan written before modelling.', 'One studio, one configuration input.', 'Lid references the box.'], ['All three configurations checked.']),
      evidence: [
        volumeOf('vol-s', 'Box body volume, size S', body(v.sL, v.sW, v.sH), 'Select the S configuration, then read Mass properties for the box only.'),
        volumeOf('vol-m', 'Box body volume, size M', body(v.mL, v.mW, v.mH), 'Same, in the M configuration.'),
        volumeOf('vol-l', 'Box body volume, size L', body(v.lL, v.lW, v.lH), 'Same, in the L configuration.'),
      ],
      extensions: ['Add a Checkbox input "Dividers" that adds a center wall in every size.'],
      solution:
        'Plan: one Part Studio; a List input sets length, width and height; the box is extruded from a footprint sketch and shelled {{dim:t}}; the lid sketch uses the box\'s top edges, so it follows each size, and its plug is offset {{dim:cl}} inward. Each body volume is the outside block minus the cavity.',
      checks: [check(body(v.sL, v.sW, v.sH) > 0 && v.t * 4 < v.sH, 'Walls thin compared with the smallest box.')],
      related: ['modular-trays'],
    }),
  );
}

/* P123 ─ Check the Numbers: Belt-Driven Axis */
{
  const d = dims({
    z: N(20, 'Pulley teeth (GT2)'),
    p: L(2, 'Belt pitch (GT2)'),
    fs: N(200, 'Motor full steps per revolution (1.8° motor)'),
    ms: N(16, 'Microstepping'),
    rail: L(500, 'Rail length'),
    car: L(60, 'Carriage length'),
    ec: L(10, 'End clearance at each end'),
  });
  const v = d.v;
  const perRev = v.z * v.p;
  const stepsPerMm = (v.fs * v.ms) / perRev;
  const travel = v.rail - v.car - 2 * v.ec;
  P.push(
    project({
      slug: 'check-linear-axis',
      title: 'Check the Numbers: Belt-Driven Axis',
      module: 'engineering-challenges',
      type: 'assembly',
      independence: 'partial',
      difficulty: 7,
      minutes: 90,
      parts: 5,
      summary: 'Predict travel per revolution, steps per millimetre and usable travel, then measure all three in the assembly.',
      brief:
        'A model that looks right is not a checked design. Here you predict three numbers from theory, build a belt-driven axis, measure the same numbers in Onshape, and record prediction, measurement and difference, which is what an engineering check is.',
      skills: { introduces: ['engineering-checks'], practices: ['mate-limits', 'mate-relations', 'slider-cylindrical'] },
      prerequisites: ['plan-storage-family', 'rack-pinion'],
      learningObjectives: ['Predict drive numbers from first principles.', 'Reproduce them with mates and relations.', 'Record checks in a table.'],
      engineeringObjectives: ['Travel per revolution = teeth × pitch; microsteps per mm; usable travel between limits.'],
      onshapeConcepts: ['Slider mate with limits', 'Relations → Rack and pinion', 'Measure', 'Named positions or animation'],
      requirements: [
        'Rail {{dim:rail}} long; carriage {{dim:car}} long; {{dim:ec}} clearance at each end.',
        'Motor pulley: {{dim:z}}-tooth GT2 ({{dim:p}} pitch), modelled as its pitch cylinder.',
        'A check table: quantity, prediction, measurement, difference.',
      ],
      dimensions: d.list,
      constraints: ['The pulley-to-carriage motion comes from a relation, not from dragging.'],
      steps: steps(
        ['Milestone 1: predict', 'Write travel per revolution ({{dim:z}} × {{dim:p}}), microsteps per mm and usable travel before modelling. {{skill:engineering-checks}}'],
        ['Milestone 2: model', 'Rail, carriage and a pulley whose pitch diameter is {{dim:z}} × {{dim:p}} ÷ π, on a motor bracket (reuse P-053).'],
        ['Milestone 3: relate and limit', 'Slider mate for the carriage with limits from the end clearances; Rack and pinion relation between the pulley revolute and the slider.'],
        ['Milestone 4: check', 'Turn the pulley one revolution and measure the carriage move; drive to both limits and measure the travel. Fill in the table.'],
      ),
      hints: [
        'Every number you can calculate, you can also measure. Do both.',
        'One pulley turn moves the belt by one pitch per tooth.',
        'Rack and pinion relation with the pulley\'s pitch diameter ({{dim:z}} × {{dim:p}} ÷ π).',
        'Usable travel = rail − carriage − 2 × end clearance.',
      ],
      commonMistakes: mistakes(
        ['Using the pulley\'s outside diameter.', 'Belt motion follows the pitch diameter, which is larger than the tooth tips.'],
        ['Checking only the middle position.', 'Check at both limits; that is where things collide.'],
      ),
      checklist: checklist(['Predictions written first.', 'Relation and limits in place.', 'Check table complete.'], ['Differences explained.']),
      evidence: [
        lengthEvidence('per-rev', 'Carriage travel per pulley revolution', { expected: perRev, absTol: 0.01 }, 'Measure the carriage move after one full pulley turn.'),
        ratioEvidence('steps-mm', 'Microsteps per mm', stepsPerMm, 'Full steps × microstepping ÷ travel per revolution.'),
        lengthEvidence('travel', 'Usable travel between the limits', { expected: travel, absTol: 0.1 }, 'Drive the carriage to both limits and measure.'),
      ],
      extensions: ['Swap to a 16-tooth pulley in the table and in the model: what changes, and what does not?'],
      solution: 'Travel per revolution = {{dim:z}} × {{dim:p}} = 40 mm; microsteps per mm = 200 × 16 ÷ 40 = 80; usable travel = {{dim:rail}} − {{dim:car}} − 2 × {{dim:ec}}. A Rack and pinion relation with a pitch diameter of 40/π ≈ 12.73 mm reproduces the first; slider limits reproduce the last.',
      checks: [check(perRev === 40 && stepsPerMm === 80, 'Solution numbers match the dimension table.')],
      related: ['rack-pinion', 'linear-carriage'],
    }),
  );
}

/* P124 ─ Release It: Versions, Properties and Change Records */
{
  const d = dims({
    hA: L(5.5, 'Mounting hole at Rev A (M5 clearance)'),
    hB: L(6.6, 'Mounting hole at Rev B (M6 clearance)'),
    revs: N(2, 'Named versions'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'release-bearing-block',
      title: 'Release It: Versions and Change Records',
      module: 'engineering-challenges',
      type: 'drawing',
      independence: 'partial',
      difficulty: 7,
      minutes: 60,
      summary: 'Release the bearing block as Rev A, then carry a change request through to Rev B with a record of why.',
      brief:
        'A design leaves your hands when someone else can build it without asking you. That takes part properties that fill the BOM, drawings checked against the model, a version that freezes it, and a record of every change. You will release the bearing block, then change it.',
      skills: { introduces: ['design-documentation'], practices: ['assembly-drawings', 'drawing-annotation'] },
      prerequisites: ['check-linear-axis', 'assembly-drawing'],
      learningObjectives: ['Fill part properties.', 'Create named versions.', 'Carry a change through model, drawings and BOM.'],
      engineeringObjectives: ['Rev A and Rev B both reproducible, with the difference written down.'],
      onshapeConcepts: ['Part properties (right-click → Properties)', 'Versions and history → Create version', 'Export drawing as PDF'],
      requirements: [
        'Every part named, with part number, material and description.',
        'Version "Rev A" with release notes; drawing PDFs exported from that version.',
        'Change: M6 hardware. Mounting holes Ø{{dim:hA}} → Ø{{dim:hB}}, hardware swapped, drawings updated, version "Rev B" with a change note.',
      ],
      dimensions: d.list,
      constraints: ['Exports come from a version, never from the changing workspace.'],
      steps: steps(
        ['Milestone 1: properties', 'Name each part and fill part number, material and description, so the BOM fills itself.'],
        ['Milestone 2: release Rev A', 'Check every drawing against the model, then **Create version** "Rev A" with release notes. {{skill:design-documentation}}'],
        ['Milestone 3: export', 'Open Rev A and export each drawing as PDF.'],
        ['Milestone 4: change to Rev B', 'Holes to Ø{{dim:hB}}, M6 hardware from Standard content, drawings updated, then version "Rev B" with a note saying what changed and why.'],
      ),
      hints: [
        'Anyone should be able to rebuild Rev A later, even after Rev B exists.',
        'Properties first: the BOM, drawings and exports all read them.',
        'Versions and history panel → Create version, with a name and description.',
        'Check the BOM after the change: the screw, washer and nut rows must all say M6.',
      ],
      commonMistakes: mistakes(['Exporting PDFs from the workspace.', 'The next edit silently changes what you sent. Export from the version.']),
      checklist: checklist(['Properties filled.', 'Rev A exported.', 'Change carried through BOM and drawings.'], ['Rev B created with a change note.']),
      evidence: [
        countEvidence('versions', 'Named versions (Rev A and Rev B)', { expected: v.revs }, 'Count them in Versions and history.'),
        lengthEvidence('hole', 'Mounting hole diameter at Rev B', { expected: v.hB, absTol: 0.02 }, 'Measure in the Rev B version.'),
        docLink(),
      ],
      extensions: ['Compare Rev A and Rev B with Onshape\'s version comparison and list every difference it finds.'],
      solution: 'Properties on every part; Rev A created after checking drawings, PDFs exported from it; holes opened to Ø{{dim:hB}}, M6 screws, washers and nuts swapped in the assembly, drawings and BOM updated, and Rev B created with a change note.',
      checks: [check(v.hB > v.hA, 'Rev B holes are larger.')],
      related: ['bearing-block-assembly', 'assembly-drawing'],
    }),
  );
}

/* P125 ─ Challenge: Snap-Fit Battery Cover */
{
  const d = dims({
    cellD: L(14.5, 'AA cell diameter (maximum)'),
    cellL: L(50.5, 'AA cell length (maximum)'),
    cells: N(2, 'Cells'),
    y: L(1, 'Hook undercut (arm deflection)'),
    ea: R(1.5, 'Allowable strain for repeated use, % (given for this material)'),
  });
  const v = d.v;
  const exampleStrain = ((1.5 * 1.5 * v.y) / 15 ** 2) * 100;
  P.push(
    project({
      slug: 'snap-fit-cover',
      title: 'Challenge: Snap-Fit Battery Cover',
      module: 'engineering-challenges',
      type: 'part',
      independence: 'challenge',
      difficulty: 8,
      minutes: 150,
      parts: 2,
      summary: 'A battery door that clips in and comes out by hand, with cantilever snaps sized by calculation.',
      brief:
        'Design a battery compartment for {{dim:cells}} AA cells and a cover held by two cantilever snap hooks. The hooks deflect {{dim:y}} as they pass the catch. Size each arm so the strain at its root stays below {{dim:ea}} %, the allowable given for this material, using the standard formula for a rectangular cantilever snap.',
      skills: { applies: ['dfm-molding', 'requirements'], practices: ['engineering-checks', 'fits-clearances', 'draft'] },
      prerequisites: ['release-bearing-block', 'molded-cap'],
      learningObjectives: ['Size a cantilever snap from a strain limit.', 'Design a removable latch.'],
      engineeringObjectives: ['Root strain ε = 1.5 × t × y ÷ l² at or below {{dim:ea}} %.'],
      onshapeConcepts: ['Multi-part design', 'Draft', 'Measure', 'Section view'],
      requirements: [
        'Compartment for {{dim:cells}} × AA cells (Ø{{dim:cellD}} × {{dim:cellL}} max) side by side, with room for contacts.',
        'Cover with two cantilever snap hooks, undercut {{dim:y}}, lead-in and retention faces chosen so a thumb can release it.',
        'Root strain at or below {{dim:ea}} %; calculation in your notes.',
      ],
      dimensions: d.list,
      constraints: ['Moldable: uniform walls, draft on pulled faces.'],
      steps: [],
      hints: [
        'Longer, thinner arms bend further for the same strain.',
        'Choose the arm length first; it is limited by the space, then solve for thickness.',
        'ε = 1.5 × t × y ÷ l². With y = {{dim:y}}, a 15 mm arm at 1.5 mm thick gives 1.0 %.',
        'A shallower retention face lets the cover come off by hand; a square one makes it permanent.',
      ],
      commonMistakes: mistakes(['A short, thick arm.', 'Strain rises with thickness and falls with the square of length.']),
      checklist: checklist(['Strain calculated.', 'Cells fit with contacts.', 'Cover removable by hand in principle.'], ['Calculation recorded in notes.', 'Onshape link submitted.']),
      evidence: [
        rangeEvidence('strain', 'Root strain of your arm, %', 'ratio', { max: v.ea }, 'ε = 1.5 × t × y ÷ l² × 100, with your root thickness t and arm length l.'),
        lengthEvidence('undercut', 'Hook undercut', { expected: v.y, absTol: 0.02 }, 'Measure the catch depth.'),
        docLink(),
      ],
      extensions: ['Taper the arm to half thickness at the tip and look up how the formula changes.'],
      solution: 'One solution: 15 mm arms, 1.5 mm thick at the root, 1 mm undercut: ε = 1.5 × 1.5 × 1 ÷ 225 = 1.0 %, under the {{dim:ea}} % allowable. A 30° lead-in and a 45° retention face let the cover be pressed on and levered off.',
      checks: [check(Math.abs(exampleStrain - 1.0) < 1e-9 && exampleStrain <= v.ea, 'Worked example meets the strain limit.')],
      related: ['molded-cap'],
    }),
  );
}

/* P126 ─ Challenge: Printed Cable Chain */
{
  const d = dims({
    p: L(20, 'Link pitch, pin to pin'),
    th: A(30, 'Maximum bend per joint'),
    links: N(20, 'Links'),
    iw: L(15, 'Inside width for cables'),
    ih: L(10, 'Inside height for cables'),
  });
  const v = d.v;
  const radius = v.p / (2 * sind(v.th / 2));
  const uturn = 180 / v.th;
  P.push(
    project({
      slug: 'cable-chain',
      title: 'Challenge: Printed Cable Chain',
      module: 'engineering-challenges',
      type: 'assembly',
      independence: 'challenge',
      difficulty: 8,
      minutes: 150,
      parts: 20,
      summary: 'Identical links that bend one way to a fixed radius and print without support.',
      brief:
        'Cable chains guide wires to moving machine parts. Each link turns on its neighbour through a limited angle, so the chain curls to a predictable minimum radius and cannot kink. Design one link, prove it assembles to a {{dim:links}}-link chain, and check the bend radius.',
      skills: { applies: ['dfm-printing', 'mate-limits'], practices: ['engineering-checks', 'revolute-mate'] },
      prerequisites: ['snap-fit-cover', 'lamp-arm-limits'],
      learningObjectives: ['Design a repeated joint with built-in stops.', 'Predict the bend radius from pitch and angle.'],
      engineeringObjectives: ['Bend radius at the pin centers = pitch ÷ (2 × sin(angle ÷ 2)).'],
      onshapeConcepts: ['Revolute mate with limits', 'Replicate or linear pattern in the assembly', 'Measure'],
      requirements: [
        'Links {{dim:p}} pitch, bending one way only, 0 to {{dim:th}} per joint.',
        'Inside {{dim:iw}} × {{dim:ih}} for cables.',
        'Printable without support; links snap together.',
        '{{dim:links}}-link chain in an assembly.',
      ],
      dimensions: d.list,
      constraints: ['Stops are in the geometry; the mate limits only mirror them.'],
      steps: [],
      hints: [
        'The stops decide the radius; the pitch sets the scale.',
        'At every joint\'s limit the pins sit on a circle.',
        'Radius = {{dim:p}} ÷ (2 × sin({{dim:th}} ÷ 2)); a U-turn needs 180 ÷ {{dim:th}} joints at their limit.',
        'Build one link, mate the second with a limited revolute, then replicate.',
      ],
      commonMistakes: mistakes(['Limits in the mate but no stop in the part.', 'A printed chain has no mates; the stop must exist in the geometry.']),
      checklist: checklist(['Stops modelled.', 'Chain bends only one way.'], ['Radius measured.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('radius', 'Bend radius at the pin centers in a U-turn', { expected: radius, absTol: 0.1 }, 'Put joints at their limit and measure from the arc center to a pin center.'),
        countEvidence('uturn', 'Joints at their limit in a 180° turn', { expected: uturn }, 'Count them.'),
        docLink(),
      ],
      extensions: ['Add a mounting bracket for each end and check the chain\'s length for 300 mm of travel.'],
      solution: 'Links with a pin on one end and a socket on the other, and stop faces that meet at {{dim:th}}. The pins then sit on a circle of radius 20 ÷ (2 × sin 15°) ≈ 38.6 mm, and six joints at their limit make a U-turn.',
      checks: [check(Math.abs(radius - 38.637) < 0.001, 'Stated radius matches the formula.'), check(Number.isInteger(uturn), 'A U-turn uses whole joints.')],
      related: ['lamp-arm-limits'],
    }),
  );
}

/* P127 ─ Independent: Hand Winch Drum */
{
  const d = dims({
    D: L(40, 'Drum diameter'),
    rd: L(3, 'Rope diameter'),
    W: L(60, 'Width between flanges'),
    rope: L(2000, 'Rope length to store'),
    fr: L(6, 'Flange height above the outer rope layer'),
  });
  const v = d.v;
  const perTurn = PI * (v.D + v.rd);
  const perLayer = Math.floor(v.W / v.rd);
  const turns = Math.ceil(v.rope / perTurn);
  const flangeMin = v.D + 2 * v.rd + 2 * v.fr;
  P.push(
    project({
      slug: 'winch-drum',
      title: 'Independent: Hand Winch Drum',
      module: 'engineering-challenges',
      type: 'assembly',
      independence: 'independent',
      difficulty: 8,
      minutes: 120,
      parts: 8,
      summary: 'A crank-driven drum sized so the rope fits in one layer, on a frame with real bearings.',
      brief:
        'A small hand winch stores {{dim:rope}} of Ø{{dim:rd}} rope on a Ø{{dim:D}} drum between flanges {{dim:W}} apart. Work out how the rope winds, size the flanges, and design the drum, crank and frame with 608 bearings and proper fits.',
      skills: { applies: ['engineering-checks', 'requirements', 'fits-clearances'], practices: ['assembly-basics', 'revolute-mate'] },
      prerequisites: ['cable-chain', 'fits-bearing'],
      learningObjectives: ['Turn a storage requirement into drum geometry.', 'Combine fits, bearings and a frame.'],
      engineeringObjectives: ['Rope per turn π × (D + d); all rope in one layer; flanges {{dim:fr}} above it.'],
      onshapeConcepts: ['Assembly with revolute mates', 'Standard content bearings or modelled 608 envelopes', 'Measure'],
      requirements: [
        'Drum Ø{{dim:D}}, {{dim:W}} between flanges, storing {{dim:rope}} of Ø{{dim:rd}} rope in one layer.',
        'Flanges standing {{dim:fr}} above the outer rope layer.',
        'Crank on an 8 mm shaft in two 608 bearings, housings with the fits from P-112.',
      ],
      dimensions: d.list,
      constraints: ['Numbers from calculation, recorded in notes.'],
      steps: [],
      hints: [
        'Follow the rope\'s centerline, not the drum surface.',
        'One layer holds (width ÷ rope diameter) turns.',
        'Rope per turn = π × ({{dim:D}} + {{dim:rd}}); turns needed = rope length ÷ that, rounded up.',
        'Flange diameter ≥ {{dim:D}} + 2 × {{dim:rd}} + 2 × {{dim:fr}}.',
      ],
      commonMistakes: mistakes(['Using the drum diameter for rope per turn.', 'The rope centerline runs at D + d.']),
      checklist: checklist(['Winding calculated.', 'Bearings and fits specified.', 'Crank turns the drum in the assembly.'], ['Notes record the calculation.']),
      evidence: [
        lengthEvidence('per-turn', 'Rope stored per turn, first layer', { expected: perTurn, absTol: 0.1 }, 'π × (drum diameter + rope diameter).'),
        countEvidence('turns', 'Whole turns to store the rope', { expected: turns }, 'Rope length ÷ rope per turn, rounded up.'),
        lengthEvidence('flange', 'Flange diameter', { min: flangeMin }, 'Measure a flange.'),
        docLink(),
      ],
      extensions: ['Add a ratchet and pawl so the load cannot unwind the drum.'],
      solution: 'Rope per turn π × 43 ≈ 135.1 mm; one layer holds 20 turns (≈ 2702 mm), so 2 m fits in 15 turns of a single layer. Flanges at least Ø58. The drum shaft runs in two 608 bearings with an H7 housing and a k6 shaft seat.',
      checks: [check(perLayer * perTurn >= v.rope, 'All rope fits in one layer.'), check(turns === 15 && flangeMin === 58, 'Solution numbers match.')],
      related: ['fits-bearing'],
    }),
  );
}

/* ═══════════════════════════ 5.2 Mechanism Capstones ═══════════════════════════ */

/* P128 ─ Capstone: Bench Vise */
{
  const d = dims({
    lead: L(4, 'Screw lead (Tr16 × 4, single start)'),
    open: L(100, 'Maximum jaw opening'),
    jw: L(100, 'Jaw width'),
    jh: L(25, 'Jaw height'),
    parts: N(8, 'Minimum parts, hardware included'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'bench-vise',
      title: 'Capstone: Bench Vise',
      module: 'mechanism-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 480,
      parts: 10,
      summary: 'A complete vise: body, sliding jaw, lead screw, handle and jaw plates, documented for manufacture.',
      brief:
        'Design a bench vise with {{dim:jw}} jaws that open to {{dim:open}}. A Tr16 × 4 lead screw drives the moving jaw; a Screw relation reproduces it, and mate limits stop it at closed and fully open. Deliver it as a released design: drawings, BOM and a version.',
      skills: { applies: ['mate-relations', 'mate-limits', 'modeling-strategy', 'fits-clearances', 'fasteners', 'assembly-drawings', 'design-documentation'] },
      prerequisites: ['winch-drum', 'vise-screw'],
      learningObjectives: ['Plan and deliver a complete mechanism.', 'Check travel against the specification.'],
      engineeringObjectives: ['Jaw travel per turn equals the lead; {{dim:open}} ÷ {{dim:lead}} turns from closed to open.'],
      onshapeConcepts: ['Layout-driven Part Studios', 'Cylindrical mate + Screw relation', 'Mate limits', 'Drawings, BOM, versions'],
      requirements: [
        'Jaws {{dim:jw}} × {{dim:jh}}, opening 0 to {{dim:open}}.',
        'Tr16 × 4 lead screw, lead {{dim:lead}}; Screw relation in the assembly.',
        'Replaceable jaw plates held by screws; at least {{dim:parts}} parts.',
        'Drawings for every manufactured part, an assembly drawing with BOM, and a named version.',
      ],
      dimensions: d.list,
      constraints: ['Written modelling plan before modelling.'],
      steps: [],
      hints: [
        'Start from the jaw opening and the screw; everything else houses them.',
        'A layout sketch fixes the screw axis, the jaw faces and the guide.',
        'Cylindrical mate for the screw, Screw relation with the lead, Slider for the jaw with limits.',
        'Turns from closed to open = opening ÷ lead.',
      ],
      commonMistakes: mistakes(['Jaw guided only by the screw.', 'The screw pushes; a guide or slideway keeps the jaw square.']),
      checklist: checklist(['Plan written.', 'Motion and limits correct.', 'Fits on the screw bearing surfaces.'], ['Drawing package and BOM.', 'Named version.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('per-turn', 'Jaw travel per handle turn', { expected: v.lead, absTol: 0.01 }, 'Turn the handle 360° and measure the jaw movement.'),
        countEvidence('turns', 'Handle turns from closed to fully open', { expected: v.open / v.lead }, 'Opening ÷ lead.'),
        lengthEvidence('opening', 'Opening at the open limit', { expected: v.open, absTol: 0.1 }, 'Measure between jaw plates.'),
        docLink(),
      ],
      extensions: ['Add a swivel base with a clamping lever and a detent every 15°.'],
      solution: 'Body with a slideway, moving jaw on a Slider mate limited to 0 to {{dim:open}}, screw on a Cylindrical mate with a Screw relation of {{dim:lead}} per turn (25 turns end to end), screwed jaw plates, a released drawing package and a version.',
      checks: [check(Number.isInteger(v.open / v.lead), 'Whole turns from closed to open.')],
      related: ['vise-screw'],
    }),
  );
}

/* P129 ─ Capstone: Scissor Jack */
{
  const d = dims({
    l: L(150, 'Arm length, pivot to pivot'),
    wMax: L(260, 'Side pivot spacing, lowered'),
    wMin: L(100, 'Side pivot spacing, raised'),
    lead: L(2, 'Screw lead (M14 × 2)'),
  });
  const v = d.v;
  const h = (w: number) => 2 * Math.sqrt(v.l ** 2 - (w / 2) ** 2);
  const hLow = h(v.wMax);
  const hHigh = h(v.wMin);
  const turns = (v.wMax - v.wMin) / v.lead;
  const rhombus = (w: number, name: string, key: 'wMax' | 'wMin') => {
    const hh = h(w) / 2;
    const items: DrawingItem[] = [
      ['p', [-w / 2, 0, 0, hh, w / 2, 0, 0, -hh], true],
      ['cl', -w / 2 - 15, 0, w / 2 + 15, 0],
      ['cm', -w / 2, 0, 5],
      ['cm', w / 2, 0, 5],
      ['cm', 0, hh, 5],
      ['cm', 0, -hh, 5],
      ['dh', -w / 2, 0, w / 2, 0, -hh - 14, `{${key}}`],
      ['ld', -w / 4, hh / 2, -w / 2 - 20, hh / 2 + 25, 'ARM {l}'],
      ['t', 0, hh + 12, 'h = ?', 'm'],
    ];
    return { name, items };
  };
  P.push(
    project({
      slug: 'scissor-jack',
      title: 'Capstone: Scissor Jack',
      module: 'mechanism-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 420,
      parts: 12,
      summary: 'A screw-driven scissor lift whose height you predict at both ends of its range.',
      brief:
        'Four arms of {{dim:l}} form a rhombus. A screw pulls the side pivots from {{dim:wMax}} apart (lowered) to {{dim:wMin}} (raised), and the top pivot rises. Predict the height at both ends and the number of screw turns, build the mechanism, and check it.',
      skills: { applies: ['mechanism-design', 'mate-relations', 'mate-limits', 'engineering-checks', 'modeling-strategy'], practices: ['assembly-drawings'] },
      prerequisites: ['bench-vise', 'four-bar'],
      learningObjectives: ['Model a closed-loop linkage.', 'Predict output from geometry at the extremes.'],
      engineeringObjectives: ['Pivot height h = 2 × √(l² − (w ÷ 2)²) at both limits; turns = (wMax − wMin) ÷ lead.'],
      onshapeConcepts: ['Revolute mates in a closed loop', 'Screw relation', 'Mate limits', 'Measure'],
      requirements: [
        'Arms {{dim:l}} pivot to pivot; side pivots from {{dim:wMax}} to {{dim:wMin}} apart.',
        'M14 screw, lead {{dim:lead}}; one side pivot is the nut, the other bears on a thrust washer.',
        'Base and load pad; arms geared or linked at the base and top so the pad stays level.',
      ],
      dimensions: d.list,
      constraints: ['Height checked at both limits, not only mid-range.'],
      steps: [],
      hints: [
        'The rhombus has a fixed side; the screw sets one diagonal, geometry sets the other.',
        'Half-diagonals and the arm form a right triangle.',
        'h = 2 × √({{dim:l}}² − (w ÷ 2)²).',
        'Turns = ({{dim:wMax}} − {{dim:wMin}}) ÷ {{dim:lead}}.',
      ],
      commonMistakes: mistakes(['Assuming height changes linearly with screw turns.', 'It does not: lift per turn is smallest when the jack is low.']),
      checklist: checklist(['Closed-loop mates solve.', 'Limits at both ends.', 'Pad stays level.'], ['Heights recorded.', 'Drawings and BOM.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('h-low', 'Pivot height (bottom to top pivot) when lowered', { expected: hLow, absTol: 0.1 }, 'Measure between the bottom and top pivot axes.'),
        lengthEvidence('h-high', 'Pivot height when raised', { expected: hHigh, absTol: 0.1 }, 'Same, at the other limit.'),
        countEvidence('turns', 'Screw turns across the range', { expected: turns }, '(wMax − wMin) ÷ lead.'),
        docLink(),
      ],
      extensions: ['Plot height against turns in a spreadsheet and find where lift per turn is smallest.'],
      solution: 'Lowered: h = 2 × √(150² − 130²) ≈ 149.7 mm; raised: h = 2 × √(150² − 50²) ≈ 282.8 mm; 80 turns between them. Gear segments at the arm roots keep the pad level.',
      drawing: { views: [rhombus(v.wMax, 'SCHEMATIC (LOWERED)', 'wMax'), rhombus(v.wMin, 'SCHEMATIC (RAISED)', 'wMin')] },
      checks: [check(Math.abs(hLow - 149.666) < 0.001 && Math.abs(hHigh - 282.843) < 0.001, 'Stated heights match.'), check(Number.isInteger(turns), 'Whole turns.')],
      related: ['four-bar'],
    }),
  );
}

/* P130 ─ Capstone: Rack-Driven Parallel Gripper */
{
  const d = dims({
    m: L(1, 'Gear module'),
    z: N(20, 'Pinion teeth'),
    sweep: A(90, 'Servo rotation used'),
    closed: L(10, 'Jaw gap when closed'),
  });
  const v = d.v;
  const pr = (v.m * v.z) / 2;
  const stroke = 2 * pr * ((v.sweep * PI) / 180);
  P.push(
    project({
      slug: 'parallel-gripper',
      title: 'Capstone: Rack-Driven Parallel Gripper',
      module: 'mechanism-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 420,
      parts: 8,
      summary: 'One pinion, two racks, jaws that stay parallel, and a predicted opening.',
      brief:
        'A servo turns a pinion between two racks; each rack carries a jaw, so the jaws close symmetrically and stay parallel. Predict the opening over {{dim:sweep}} of servo rotation, build it with Rack and pinion relations, and document it. Model the servo as a block from your servo\'s datasheet.',
      skills: { applies: ['mate-relations', 'slider-cylindrical', 'dfm-printing', 'engineering-checks'], practices: ['design-documentation'] },
      prerequisites: ['scissor-jack', 'rack-pinion'],
      learningObjectives: ['Design a symmetric mechanism.', 'Relate rotation to jaw travel.'],
      engineeringObjectives: ['Gap change = 2 × pitch radius × angle (radians).'],
      onshapeConcepts: ['Slider mates', 'Two Rack and pinion relations', 'Mate limits', 'Drawings'],
      requirements: [
        'Pinion module {{dim:m}}, {{dim:z}} teeth; two racks on slideways; jaws parallel.',
        'Gap {{dim:closed}} when closed; servo uses {{dim:sweep}}.',
        'Printable body; servo body and horn modelled from your servo\'s datasheet.',
      ],
      dimensions: d.list,
      constraints: ['Jaw motion comes from relations, not dragging.'],
      steps: [],
      hints: [
        'Each rack moves one pitch arc length per unit of rotation.',
        'The racks move in opposite directions, so the gap changes twice as fast.',
        'Pitch radius = {{dim:m}} × {{dim:z}} ÷ 2; gap change = 2 × radius × angle in radians.',
        'Rack and pinion relation for each rack, one of them reversed.',
      ],
      commonMistakes: mistakes(['One rack relation reversed the wrong way.', 'Check that the jaws close together, not both in one direction.']),
      checklist: checklist(['Jaws stay parallel.', 'Relations and limits correct.'], ['Opening measured.', 'Drawings.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('stroke', 'Jaw gap change over the servo rotation', { expected: stroke, absTol: 0.05 }, 'Measure the gap at both servo limits and subtract.'),
        lengthEvidence('open', 'Jaw gap fully open', { expected: v.closed + stroke, absTol: 0.1 }, 'Measure at the open limit.'),
        docLink(),
      ],
      extensions: ['Add replaceable fingertip pads and a limit so the jaws never close below 2 mm.'],
      solution: 'Pitch radius 10 mm; 90° is π/2 rad, so each rack moves 15.7 mm and the gap opens by ≈ 31.4 mm, from {{dim:closed}} to ≈ 41.4 mm. Two Rack and pinion relations, one reversed; slider limits at both ends.',
      checks: [check(Math.abs(stroke - 31.416) < 0.001, 'Stated stroke matches.')],
      related: ['rack-pinion'],
    }),
  );
}

/* P131 ─ Capstone: Belt Reduction Drive */
{
  const d = dims({
    z1: N(20, 'Motor pulley teeth (GT2)'),
    z2: N(60, 'Output pulley teeth (GT2)'),
    p: L(2, 'Belt pitch (GT2)'),
    bt: N(100, 'Closed-loop belt teeth'),
  });
  const v = d.v;
  const r1 = (v.z1 * v.p) / (2 * PI);
  const r2 = (v.z2 * v.p) / (2 * PI);
  const c = centerForBelt(r1, r2, v.bt * v.p);
  const phi = Math.asin((r2 - r1) / c);
  const wrap = 180 - 2 * deg(phi);
  const u = [-Math.sin(phi), Math.cos(phi)] as const;
  const items: DrawingItem[] = [
    ['c', 0, 0, r1, 't'],
    ['c', c, 0, r2, 't'],
    ['cm', 0, 0, 3],
    ['cm', c, 0, 5],
    ['l', r1 * u[0], r1 * u[1], c + r2 * u[0], r2 * u[1]],
    ['l', r1 * u[0], -r1 * u[1], c + r2 * u[0], -r2 * u[1]],
    ['a', 0, 0, r1, 90 + deg(phi), 270 - deg(phi)],
    ['a', c, 0, r2, -90 - deg(phi), 90 + deg(phi)],
    ['t', 0, -r2 - 8, '{z1}T', 'm'],
    ['t', c, -r2 - 8, '{z2}T', 'm'],
    ['t', c / 2, 4, 'C = ?', 'm'],
  ];
  P.push(
    project({
      slug: 'belt-drive',
      title: 'Capstone: Belt Reduction Drive',
      module: 'mechanism-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 360,
      parts: 8,
      summary: 'A 3:1 timing-belt reduction whose center distance is set by the belt you can buy.',
      brief:
        'Timing belts come in fixed lengths, so the center distance is an output, not a choice. With GT2 pulleys of {{dim:z1}} and {{dim:z2}} teeth and a {{dim:bt}}-tooth closed belt, calculate the center distance and the wrap on the small pulley, then design the plate, shafts, bearings and a tensioner.',
      skills: { applies: ['engineering-checks', 'requirements', 'fits-clearances', 'fasteners', 'design-documentation'] },
      prerequisites: ['parallel-gripper', 'check-linear-axis'],
      learningObjectives: ['Derive center distance from belt length.', 'Check wrap and teeth in mesh.'],
      engineeringObjectives: ['Pitch length 2C cos φ + π(r1 + r2) + 2φ(r2 − r1) = belt length, with sin φ = (r2 − r1) ÷ C.'],
      onshapeConcepts: ['Layout sketch with tangent lines', 'Gear relation', 'Slots for tension', 'Drawings'],
      requirements: [
        'GT2 pulleys {{dim:z1}}T and {{dim:z2}}T, belt {{dim:bt}} teeth ({{dim:p}} pitch).',
        'Motor plate with slots giving at least ±2 mm of tension adjustment around the nominal center distance.',
        'Output shaft in two bearings; Gear relation reproducing the ratio.',
      ],
      dimensions: d.list,
      constraints: ['Nominal center distance from calculation, recorded in notes.'],
      steps: [],
      hints: [
        'Pitch diameters are teeth × pitch ÷ π; the belt runs on them.',
        'The belt length is fixed; solve the length equation for the center distance.',
        'Iterate C in a spreadsheet, or sketch the pitch circles and tangents and adjust C until the path is {{dim:bt}} × {{dim:p}} long.',
        'Wrap on the small pulley = 180° − 2φ; aim for at least 6 teeth in mesh.',
      ],
      commonMistakes: mistakes(['Using the approximate formula without checking.', 'Fine for a first guess; confirm with the exact length or a sketch measurement.']),
      checklist: checklist(['Center distance calculated.', 'Tension slots around it.', 'Wrap and teeth in mesh checked.'], ['Drawings.', 'Onshape link submitted.']),
      evidence: [
        ratioEvidence('ratio', 'Speed ratio, motor ÷ output', v.z2 / v.z1, 'Teeth driven ÷ teeth driving.'),
        lengthEvidence('center', 'Nominal center distance', { expected: c, absTol: 0.1 }, 'From your calculation; confirm in the layout.'),
        angleEvidence('wrap', 'Belt wrap on the small pulley', { expected: wrap, absTol: 0.5 }, 'From your layout sketch.'),
        docLink(),
      ],
      extensions: ['Add an idler that raises the wrap on the small pulley to 180° and recompute the belt length.'],
      solution: 'Pitch radii 20/π ≈ 6.37 and 60/π ≈ 19.10 mm. Solving the exact length equation for a 200 mm belt gives C ≈ 58.6 mm, φ ≈ 12.5°, and a wrap of ≈ 154.9° on the small pulley, about 8.6 teeth in mesh.',
      drawing: { views: [{ name: 'SCHEMATIC (BELT PATH)', items }] },
      checks: [check(Math.abs(c - 58.61) < 0.01, 'Stated center distance matches.'), check((v.z1 * wrap) / 360 >= 6, 'At least six teeth in mesh.')],
      related: ['check-linear-axis'],
    }),
  );
}

/* P132 ─ Capstone: Two-Stage Spur Gearbox */
{
  const d = dims({
    m: L(1, 'Module'),
    z1: N(17, 'Stage 1 pinion teeth'),
    z2: N(51, 'Stage 1 gear teeth'),
    z3: N(17, 'Stage 2 pinion teeth'),
    z4: N(51, 'Stage 2 gear teeth'),
    nin: R(1500, 'Input speed, rpm'),
    sd: L(8, 'Shaft diameter (608 bearings)'),
  });
  const v = d.v;
  const ratio = (v.z2 / v.z1) * (v.z4 / v.z3);
  const a1 = (v.m * (v.z1 + v.z2)) / 2;
  P.push(
    project({
      slug: 'spur-gearbox',
      title: 'Capstone: Two-Stage Spur Gearbox',
      module: 'mechanism-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 9,
      minutes: 540,
      parts: 14,
      summary: 'A 9:1 gearbox with a split housing, bearing seats with real fits, and involute gears.',
      brief:
        'Level 3 modelled gears as pitch cylinders. Now build the product: involute gears, three shafts in 608 bearings, a housing split along the shaft plane, fits on every bearing seat, fasteners, and a drawing package. The ratio and center distances come from the tooth counts.',
      skills: { applies: ['mechanism-design', 'mate-relations', 'fits-clearances', 'fasteners', 'dfm-machining', 'tolerancing', 'design-documentation'] },
      prerequisites: ['belt-drive', 'gear-train'],
      learningObjectives: ['Turn a gear train into a manufacturable gearbox.', 'Specify fits and tolerances on bearing seats.'],
      engineeringObjectives: ['Ratio (z2/z1)(z4/z3); center distance m(z1 + z2) ÷ 2 per stage.'],
      onshapeConcepts: ['Gears from a spur gear custom feature or your own involute sketch', 'Split housing', 'Gear relations', 'Drawings with fits'],
      requirements: [
        'Module {{dim:m}}: {{dim:z1}}/{{dim:z2}} then {{dim:z3}}/{{dim:z4}}.',
        'Ø{{dim:sd}} shafts in 608 bearings; seats H7 in the housing, k6 on the shafts.',
        'Housing split through the shaft plane, doweled and bolted; oil-tight seams are not required.',
        'Drawing package with fits and a general tolerance note.',
      ],
      dimensions: d.list,
      constraints: ['17 teeth is about the fewest a standard 20° spur gear can have without undercut; do not go smaller.'],
      steps: [],
      hints: [
        'Stages multiply; center distances follow from module and teeth.',
        'Lay out the three shaft axes first, then the housing around them.',
        'Stage 1 center distance = {{dim:m}} × ({{dim:z1}} + {{dim:z2}}) ÷ 2.',
        'Output speed = input speed ÷ ratio.',
      ],
      commonMistakes: mistakes(['Bearing seats modelled with clearance.', 'Model nominal and put H7/k6 on the drawing.']),
      checklist: checklist(['Axes from a layout.', 'Fits on every seat.', 'Gears mesh without interference.'], ['Drawing package.', 'Named version.', 'Onshape link submitted.']),
      evidence: [
        ratioEvidence('ratio', 'Overall reduction', ratio, '(z2 ÷ z1) × (z4 ÷ z3).'),
        lengthEvidence('a1', 'Stage 1 center distance', { expected: a1, absTol: 0.01 }, 'Measure between the shaft axes.'),
        ratioEvidence('out', 'Output speed at the input speed, rpm', v.nin / ratio, 'Input rpm ÷ ratio.'),
        docLink(),
      ],
      extensions: ['Add a hand-crank input and check the output torque ratio against your notes.'],
      solution: 'Each stage is 51 ÷ 17 = 3, overall 9:1; center distances 34 mm; output ≈ 166.7 rpm at 1500 rpm input. The housing splits on the shaft plane with dowels; bearing seats are H7, shaft seats k6.',
      checks: [check(ratio === 9 && a1 === 34, 'Stated ratio and center distance match.')],
      related: ['gear-train'],
    }),
  );
}

/* P133 ─ Challenge: Universal Joint */
{
  const d = dims({
    beta: A(20, 'Angle between the shafts'),
    th: A(45, 'Input rotation for the check'),
  });
  const v = d.v;
  const out = deg(Math.atan(tand(v.th) / cosd(v.beta)));
  P.push(
    project({
      slug: 'universal-joint',
      title: 'Challenge: Universal Joint',
      module: 'mechanism-capstones',
      type: 'assembly',
      independence: 'challenge',
      difficulty: 8,
      minutes: 180,
      parts: 5,
      summary: 'A Cardan joint whose output speed is not constant, and you can measure why.',
      brief:
        'A universal joint connects shafts at an angle, but the output does not turn at a constant speed: it runs ahead and behind the input twice per turn. Build one at {{dim:beta}} with revolute mates, then measure the output angle when the input has turned {{dim:th}}.',
      skills: { applies: ['mechanism-design', 'revolute-mate', 'engineering-checks'], practices: ['mate-limits'] },
      prerequisites: ['spur-gearbox'],
      learningObjectives: ['Build a spatial mechanism from revolute mates.', 'Measure a non-linear motion relationship.'],
      engineeringObjectives: ['tan(output) = tan(input) ÷ cos β, with both angles measured from the plane of the shafts.'],
      onshapeConcepts: ['Revolute mates (four)', 'Mate values', 'Measure (angle)'],
      requirements: ['Two yokes, a cross and two shaft supports; shafts at {{dim:beta}}.', 'The joint turns a full revolution without interference.'],
      dimensions: d.list,
      constraints: ['Start with the input yoke\'s cross-pin axis in the plane that contains both shafts.'],
      steps: [],
      hints: [
        'The cross has two perpendicular arms; each yoke holds one.',
        'Four revolutes: two shafts in their supports, two yokes on the cross.',
        'Set the input revolute to {{dim:th}} and measure the output rotation from its start.',
        'Speed ratio swings between cos β and 1 ÷ cos β twice per turn.',
      ],
      commonMistakes: mistakes(['Measuring from a different start position.', 'The formula assumes the input yoke\'s pin axis starts in the plane of both shafts.']),
      checklist: checklist(['Full revolution without clashes.', 'Angle measured.'], ['Onshape link submitted.']),
      evidence: [
        angleEvidence('out', 'Output rotation when the input has turned the check angle', { expected: out, absTol: 0.1 }, 'Measure between the output yoke\'s start and current positions.'),
        ratioEvidence('min', 'Lowest output ÷ input speed ratio', cosd(v.beta), 'cos β.'),
        ratioEvidence('max', 'Highest output ÷ input speed ratio', 1 / cosd(v.beta), '1 ÷ cos β.'),
        docLink(),
      ],
      extensions: ['Add a second joint in phase and show that the output of the pair turns at constant speed.'],
      solution: 'tan θ2 = tan 45° ÷ cos 20° = 1.064, so the output has turned ≈ 46.78° when the input has turned 45°. The speed ratio ranges from cos 20° ≈ 0.940 to 1 ÷ cos 20° ≈ 1.064.',
      checks: [check(Math.abs(out - 46.78) < 0.01, 'Stated output angle matches.')],
      related: ['spur-gearbox'],
    }),
  );
}

/* P134 ─ Challenge: Quick-Return Mechanism */
{
  const d = dims({
    r: L(30, 'Crank radius'),
    d: L(60, 'Crank center to lever pivot'),
    Lv: L(150, 'Lever length'),
  });
  const v = d.v;
  const alpha = 2 * deg(Math.acos(v.r / v.d));
  const timeRatio = (360 - alpha) / alpha;
  const swing = 2 * deg(Math.asin(v.r / v.d));
  const stroke = 2 * v.Lv * sind(swing / 2);
  const tp = Math.sqrt(v.d ** 2 - v.r ** 2);
  const pin = [tp * sind(swing / 2), tp * cosd(swing / 2)] as const;
  const tip = [v.Lv * sind(swing / 2), v.Lv * cosd(swing / 2)] as const;
  const items: DrawingItem[] = [
    ['cm', 0, 0, 4],
    ['cm', 0, v.d, 4],
    ['c', 0, v.d, v.r, 'c'],
    ['l', 0, 0, tip[0], tip[1]],
    ['l', 0, 0, -tip[0], tip[1], 'h'],
    ['c', pin[0], pin[1], 3],
    ['dv', 0, 0, 0, v.d, -25, '{d}'],
    ['dr', 0, v.d, v.r, 150, 'R{r}'],
    ['ld', tip[0] / 2, tip[1] / 2, tip[0] / 2 + 40, tip[1] / 2 - 10, 'LEVER {Lv}'],
  ];
  P.push(
    project({
      slug: 'quick-return',
      title: 'Challenge: Quick-Return Mechanism',
      module: 'mechanism-capstones',
      type: 'assembly',
      independence: 'challenge',
      difficulty: 8,
      minutes: 180,
      parts: 5,
      summary: 'A crank and slotted lever that work slowly one way and return fast.',
      brief:
        'Shaping machines cut on a slow stroke and return quickly. A crank pin sliding in a slotted lever does it: the crank turns steadily, but spends more of each revolution on one stroke than the other. Predict the time ratio and the lever swing, then build and measure it.',
      skills: { applies: ['mechanism-design', 'other-mates', 'engineering-checks'], practices: ['animation'] },
      prerequisites: ['universal-joint', 'crank-slider'],
      learningObjectives: ['Analyse an inversion of the slider-crank.', 'Relate crank angles to stroke times.'],
      engineeringObjectives: ['Return-stroke crank angle α = 2 × acos(r ÷ d); time ratio (360° − α) ÷ α.'],
      onshapeConcepts: ['Revolute mates', 'Pin slot mate', 'Measure (angle and distance)', 'Animate'],
      requirements: ['Crank radius {{dim:r}}, crank center {{dim:d}} above the lever pivot, lever {{dim:Lv}} long.', 'Crank pin in the lever slot with a Pin slot mate.', 'Lever extremes found and measured.'],
      dimensions: d.list,
      constraints: ['Crank turns a full revolution; the lever only swings.'],
      steps: [],
      hints: [
        'The lever reaches an extreme when it is tangent to the crank pin\'s circle.',
        'At the extremes the crank radius is perpendicular to the lever.',
        'cos(α ÷ 2) = {{dim:r}} ÷ {{dim:d}}; swing = 2 × asin({{dim:r}} ÷ {{dim:d}}).',
        'Stroke of the tip (straight line) = 2 × {{dim:Lv}} × sin(swing ÷ 2).',
      ],
      commonMistakes: mistakes(['Timing the strokes by lever angle.', 'Time follows the crank, which turns at constant speed.']),
      checklist: checklist(['Full crank revolution.', 'Extremes measured.'], ['Onshape link submitted.']),
      evidence: [
        ratioEvidence('time', 'Time ratio, slow stroke ÷ quick stroke', timeRatio, 'Crank angle for the slow stroke ÷ crank angle for the quick one.'),
        angleEvidence('swing', 'Total lever swing', { expected: swing, absTol: 0.2 }, 'Measure the lever at both extremes.'),
        lengthEvidence('stroke', 'Lever tip travel, straight line between the extremes', { expected: stroke, absTol: 0.2 }, 'Measure between tip positions.'),
        docLink(),
      ],
      extensions: ['Add a ram driven by the lever tip through a link and plot its speed through one revolution.'],
      solution: 'cos(α ÷ 2) = 30 ÷ 60, so the quick stroke uses α = 120° of crank rotation and the slow stroke 240°: a 2:1 time ratio. The lever swings ±30° (60° total) and its tip travels 2 × 150 × sin 30° = 150 mm.',
      drawing: { views: [{ name: 'SCHEMATIC (EXTREME POSITION)', items }] },
      checks: [check(Math.abs(timeRatio - 2) < 1e-9 && Math.abs(swing - 60) < 1e-9 && Math.abs(stroke - 150) < 1e-9, 'Stated values match.')],
      related: ['crank-slider'],
    }),
  );
}

/* P135 ─ Challenge: Geneva Drive */
{
  const d = dims({
    n: N(4, 'Slots in the wheel'),
    C: L(60, 'Center distance'),
    pd: L(5, 'Drive pin diameter'),
  });
  const v = d.v;
  const a = v.C * Math.sin(PI / v.n);
  const b = v.C * Math.cos(PI / v.n);
  const index = 180 - 360 / v.n;
  const entry = [b * Math.cos(PI / v.n), b * Math.sin(PI / v.n)] as const;
  const items: DrawingItem[] = [
    ['c', 0, 0, b, 't'],
    ...Array.from({ length: v.n }, (_, k): DrawingItem => {
      const t = PI / v.n + (2 * PI * k) / v.n;
      return ['l', 0.4 * b * Math.cos(t), 0.4 * b * Math.sin(t), b * Math.cos(t), b * Math.sin(t)];
    }),
    ['c', v.C, 0, a, 'c'],
    ['l', v.C, 0, entry[0], entry[1]],
    ['c', entry[0], entry[1], v.pd / 2],
    ['cm', 0, 0, 4],
    ['cm', v.C, 0, 4],
    ['dh', 0, 0, v.C, 0, -b - 12, '{C}'],
    ['t', entry[0] - 4, entry[1] + 10, 'b = ?', 'e'],
    ['t', v.C - 6, entry[1] - 4, 'a = ?', 's'],
  ];
  P.push(
    project({
      slug: 'geneva-drive',
      title: 'Challenge: Geneva Drive',
      module: 'mechanism-capstones',
      type: 'assembly',
      independence: 'challenge',
      difficulty: 9,
      minutes: 240,
      parts: 4,
      summary: 'Continuous rotation in, one-quarter steps out, with a pin that enters each slot without a shock.',
      brief:
        'A Geneva drive turns steady rotation into intermittent steps: film projectors and indexing tables use it. The pin must enter each slot tangentially, which fixes the crank radius and the wheel size from the center distance and slot count. Derive them, then build and check the engagement.',
      skills: { applies: ['mechanism-design', 'engineering-checks', 'layout-sketches'], practices: ['other-mates'] },
      prerequisites: ['quick-return'],
      learningObjectives: ['Derive mechanism geometry from a motion condition.', 'Check engagement positions.'],
      engineeringObjectives: ['Tangential entry: crank radius a = C sin(π ÷ n), wheel radius b = C cos(π ÷ n).'],
      onshapeConcepts: ['Layout sketch', 'Revolute mates', 'Measure', 'Named positions'],
      requirements: [
        '{{dim:n}}-slot wheel, center distance {{dim:C}}, pin Ø{{dim:pd}}.',
        'Locking disc on the drive and concave arcs on the wheel that hold it still between steps.',
        'Entry and exit positions shown as named positions.',
      ],
      dimensions: d.list,
      constraints: ['At entry, the crank radius is perpendicular to the slot.'],
      steps: [],
      hints: [
        'At entry the pin moves along the slot, so crank and slot are at right angles.',
        'Crank radius, wheel radius and center distance form a right triangle.',
        'a = {{dim:C}} × sin(180° ÷ {{dim:n}}), b = {{dim:C}} × cos(180° ÷ {{dim:n}}).',
        'The wheel moves while the crank turns 180° − 360° ÷ {{dim:n}}; the rest is dwell.',
      ],
      commonMistakes: mistakes(['Slots not aimed at the wheel center.', 'Radial slots are what make tangential entry work.']),
      checklist: checklist(['Tangential entry.', 'Locking arcs hold the wheel between steps.'], ['Onshape link submitted.']),
      evidence: [
        lengthEvidence('a', 'Crank (pin circle) radius', { expected: a, absTol: 0.01 }, 'From your layout.'),
        lengthEvidence('b', 'Wheel radius to the slot mouths', { expected: b, absTol: 0.01 }, 'From your layout.'),
        angleEvidence('index', 'Crank rotation while the wheel moves', { expected: index, absTol: 0.5 }, 'Between the entry and exit named positions.'),
        docLink(),
      ],
      extensions: ['Change to 6 slots at the same center distance and compare step angle and dwell.'],
      solution: 'a = 60 × sin 45° ≈ 42.43 mm and b = 60 × cos 45° ≈ 42.43 mm; the wheel indexes 90° while the crank turns 90°, then dwells for the remaining 270°.',
      drawing: { views: [{ name: 'SCHEMATIC (PIN ENTERING A SLOT)', items }] },
      checks: [check(Math.abs(a - 42.426) < 0.001 && index === 90, 'Stated values match.')],
      related: ['quick-return'],
    }),
  );
}

/* ═══════════════════════════ 5.3 Product Capstones ═══════════════════════════ */

/* P136 ─ Capstone: Rechargeable Flashlight */
{
  const d = dims({
    cd: L(18, 'Cell diameter (18650, nominal)'),
    cl: L(65, 'Cell length (18650, nominal; protected cells are longer)'),
    bc: L(0.5, 'Minimum diametral clearance around the cell'),
    wmin: L(1.5, 'Minimum wall'),
    parts: N(5, 'Minimum parts'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'flashlight',
      title: 'Capstone: Rechargeable Flashlight',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 540,
      parts: 7,
      summary: 'A sealed, threaded flashlight around an 18650 cell, with a surfaced head and a drawing package.',
      brief:
        'Design a flashlight for one 18650 cell: body tube, threaded tail cap with an O-ring, head with a reflector and lens, and a grip pattern. Take cell and O-ring sizes from datasheets, not guesses. Deliver drawings and a released version.',
      skills: { applies: ['threads', 'boundary-surface', 'continuity', 'fits-clearances', 'dfm-machining', 'design-documentation', 'requirements'] },
      prerequisites: ['geneva-drive', 'screwdriver-handle'],
      learningObjectives: ['Design around a standard component.', 'Combine threads, seals and surfaces in one product.'],
      engineeringObjectives: ['Bore at least {{dim:cd}} + {{dim:bc}}; walls at least {{dim:wmin}}; O-ring groove from the supplier\'s table.'],
      onshapeConcepts: ['Revolve', 'Thread feature', 'Boundary surface / Loft for the head', 'Assembly', 'Drawings'],
      requirements: [
        'Cell bore for an 18650 (Ø{{dim:cd}} × {{dim:cl}} nominal) with {{dim:bc}} diametral clearance and room for a spring.',
        'Threaded tail cap sealed with an O-ring; groove sized from the O-ring supplier\'s groove table.',
        'Head with reflector and lens retained by a threaded bezel; grip pattern on the body.',
        'At least {{dim:parts}} parts; drawings and a named version.',
      ],
      dimensions: d.list,
      constraints: ['Walls at least {{dim:wmin}} everywhere, including thread roots.'],
      steps: [],
      hints: [
        'Start from the cell and work outward: bore, wall, thread, grip.',
        'The thread root, not the outside, sets the thinnest wall.',
        'Revolve the body, cut the threads with the Thread feature, and loft or boundary-surface the head.',
        'Check the wall at the thread root with Measure and a section view.',
      ],
      commonMistakes: mistakes(['Bore sized to the nominal cell diameter.', 'Cells vary; protected cells are longer too. Add clearance and check a datasheet.']),
      checklist: checklist(['Cell fits with spring.', 'Seal designed from a table.', 'Walls checked at thread roots.'], ['Drawings.', 'Named version.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('bore', 'Cell bore diameter', { min: v.cd + v.bc, max: v.cd + 1.5 }, 'Measure the bore.'),
        lengthEvidence('wall', 'Thinnest wall, including thread roots', { min: v.wmin }, 'Measure in a section view.'),
        countEvidence('parts', 'Parts in the assembly', { min: v.parts }, 'Count them in the assembly list.'),
        docLink(),
      ],
      extensions: ['Add a knurled grip with the Wrap feature and check the thinnest wall again.'],
      solution: 'A revolved body with an 18.5 to 19 mm bore, a threaded tail cap with an O-ring groove taken from the supplier\'s table, a lofted head with reflector and lens held by a threaded bezel, a spring contact, and a drawing package released as a version.',
      checks: [check(v.cd + v.bc < v.cd + 1.5, 'Bore range is valid.')],
      related: ['screwdriver-handle'],
    }),
  );
}

/* P137 ─ Capstone: Sheet Metal Bench Enclosure */
{
  const d = dims({
    T: L(1.2, 'Sheet thickness'),
    iL: L(200, 'Minimum inside length'),
    iW: L(150, 'Minimum inside width'),
    iH: L(80, 'Minimum inside height'),
    flats: N(2, 'Minimum flat patterns'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'bench-enclosure',
      title: 'Capstone: Sheet Metal Bench Enclosure',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 480,
      parts: 6,
      summary: 'A folded base and cover with panel cutouts, ventilation and hardware, delivered as flats and drawings.',
      brief:
        'Design the enclosure for a bench instrument: a folded base with mounting holes for the internal module, a U-cover, front and rear panel cutouts sized from the datasheets of the connectors you choose, ventilation slots, and feet. Deliver flat patterns as DXF plus drawings.',
      skills: { applies: ['sheet-metal-design', 'flat-pattern', 'tabs-hems', 'fasteners', 'drawing-annotation', 'design-documentation', 'in-context-design'] },
      prerequisites: ['flashlight', 'sheet-enclosure-challenge'],
      learningObjectives: ['Deliver a complete sheet metal product.', 'Size cutouts from datasheets.'],
      engineeringObjectives: ['Inside at least {{dim:iL}} × {{dim:iW}} × {{dim:iH}}; every hole and flange meets the P-107 rules.'],
      onshapeConcepts: ['Sheet metal model, Flange, Hem, Tab, Corner', 'In-context cover', 'Export DXF/DWG of flat pattern', 'Drawings'],
      requirements: [
        'Inside at least {{dim:iL}} × {{dim:iW}} × {{dim:iH}}; sheet {{dim:T}}.',
        'Front and rear panel cutouts from connector datasheets; ventilation slots.',
        'Cover fixed with screws into self-clinching nuts or tapped tabs; feet on the base.',
        'Flats as DXF, drawings, BOM and a named version.',
      ],
      dimensions: d.list,
      constraints: ['Hole-to-bend and flange rules from P-107 checked with Measure.'],
      steps: [],
      hints: [
        'Size the inside from what goes in; the outside follows.',
        'Base first, cover in context of the base.',
        'Cutout sizes come from datasheets: note each source in the part description.',
        'Export both flats from the flat view and check them for overlaps first.',
      ],
      commonMistakes: mistakes(['Cutouts guessed from photos.', 'Use the manufacturer\'s panel cutout drawing.']),
      checklist: checklist(['Inside size checked.', 'Design rules checked.', 'Cutouts sourced.'], ['DXF flats exported.', 'Drawings and BOM.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('in-l', 'Inside length', { min: v.iL }, 'Measure inside the assembled enclosure.'),
        lengthEvidence('in-w', 'Inside width', { min: v.iW }, 'Measure.'),
        lengthEvidence('in-h', 'Inside height', { min: v.iH }, 'Measure.'),
        countEvidence('flats', 'Flat patterns exported', { min: v.flats }, 'One per sheet metal part.'),
        docLink(),
      ],
      extensions: ['Add a hinged tilt stand made from a folded wire or a bent strip.'],
      solution: 'A base with flanged sides and a hemmed front edge, a U-cover built in context with clearance, datasheet-sized panel cutouts, slot patterns for air, self-clinching nuts for the cover screws, and DXF flats plus drawings released as a version.',
      checks: [check(v.T > 0, 'Positive thickness.')],
      related: ['sheet-enclosure-challenge'],
    }),
  );
}

/* P138 ─ Capstone: Extrusion Frame */
{
  const d = dims({
    s: L(400, 'Outside size of the cube frame'),
    pf: L(20, 'Profile size (20 × 20 T-slot)'),
    posts: N(4, 'Vertical posts'),
    beams: N(8, 'Horizontal beams'),
  });
  const v = d.v;
  const beam = v.s - 2 * v.pf;
  const total = v.posts * v.s + v.beams * beam;
  P.push(
    project({
      slug: 'extrusion-frame',
      title: 'Capstone: Extrusion Frame',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 8,
      minutes: 360,
      parts: 13,
      summary: 'A T-slot frame built with the Frame feature, trimmed for butt joints, with a cut list to order from.',
      brief:
        'Aluminium T-slot frames hold machines, enclosures and test rigs. Onshape\'s Frame feature sweeps a profile along sketch lines, trims the joints and produces a cut list you can order from. Build a {{dim:s}} cube frame with full-height posts and beams between them, add corner brackets and panels.',
      skills: { applies: ['modeling-strategy', 'layout-sketches', 'standard-content', 'fasteners', 'design-documentation'] },
      prerequisites: ['bench-enclosure'],
      learningObjectives: ['Use the Frame feature and a profile library.', 'Produce a cut list.'],
      engineeringObjectives: ['Posts {{dim:s}}; beams {{dim:s}} − 2 × {{dim:pf}}; total length from the cut list.'],
      onshapeConcepts: ['3D sketch or construction lines for the frame path', 'Frame (profile from Libraries)', 'Frame trim', 'Cut list'],
      requirements: [
        'Cube frame {{dim:s}} outside, 20 × 20 T-slot profile.',
        '{{dim:posts}} posts full height; {{dim:beams}} beams butting between them.',
        'Corner brackets and one side panel with fasteners; cut list table on a drawing.',
      ],
      dimensions: d.list,
      constraints: ['One Frame feature per member group; lengths come from the cut list, not by hand.'],
      steps: [],
      hints: [
        'Frame members follow sketch lines; draw the cube\'s edges first.',
        'Decide which members run through (posts) and which butt (beams).',
        'Frame with a T-slot profile from the Onshape frame profiles library; Frame trim or corner overrides for butt joints.',
        'Cut list: expect 12 members, posts {{dim:s}}, beams {{dim:s}} − 2 × {{dim:pf}}.',
      ],
      commonMistakes: mistakes(['Mitered corners on T-slot.', 'T-slot frames are usually butt-jointed with brackets; miters need special connectors.']),
      checklist: checklist(['12 members.', 'Butt joints.', 'Brackets and panel.'], ['Cut list on a drawing.', 'Onshape link submitted.']),
      evidence: [
        countEvidence('members', 'Members in the cut list', { expected: v.posts + v.beams }, 'Count the rows × quantities.'),
        lengthEvidence('beam', 'Beam length', { expected: beam, absTol: 0.1 }, 'From the cut list.'),
        lengthEvidence('total', 'Total profile length', { expected: total, absTol: 0.5 }, 'Sum of the cut list.'),
        docLink(),
      ],
      extensions: ['Add a door with hinges and a magnetic catch, and a second cut list for the door frame.'],
      solution: 'Four posts of {{dim:s}} and eight beams of 360 mm (4480 mm of profile) from one frame sketch, butt joints trimmed against the posts, corner brackets and a panel from Standard content or a supplier model, and a cut list table on the drawing.',
      checks: [check(beam === 360 && total === 4480, 'Stated lengths match.')],
      related: ['bench-enclosure'],
    }),
  );
}

/* P139 ─ Capstone: Balanced Desk Lamp */
{
  const d = dims({
    bd: L(160, 'Base diameter'),
    mg: L(10, 'Stability margin inside the base edge'),
    reach: L(400, 'Required reach, base axis to head center'),
    tilt: A(45, 'Head tilt each way'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'desk-lamp',
      title: 'Capstone: Balanced Desk Lamp',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 9,
      minutes: 600,
      parts: 14,
      summary: 'An articulated lamp that reaches out without tipping over, checked with mass properties.',
      brief:
        'A lamp is a mechanism, a surface model and a stability problem. Design an articulated desk lamp that reaches {{dim:reach}} from its base axis. With real materials assigned, its center of mass at full reach must stay at least {{dim:mg}} inside the edge of a Ø{{dim:bd}} base.',
      skills: { applies: ['mechanism-design', 'mate-limits', 'surface-trim', 'engineering-checks', 'dfm-molding', 'design-documentation'] },
      prerequisites: ['extrusion-frame', 'lamp-arm-limits'],
      learningObjectives: ['Check stability with mass properties.', 'Combine mechanism, surfaces and documentation.'],
      engineeringObjectives: ['Center of mass at full reach within {{dim:bd}} ÷ 2 − {{dim:mg}} of the base axis.'],
      onshapeConcepts: ['Materials on parts', 'Assembly Mass properties (center of mass)', 'Mate limits', 'Surfaced head'],
      requirements: [
        'Reach at least {{dim:reach}}; head tilts ±{{dim:tilt}}.',
        'Base Ø{{dim:bd}}; center of mass at full reach at least {{dim:mg}} inside the base edge.',
        'Joints with friction or springs described in notes; cable path through the arms.',
      ],
      dimensions: d.list,
      constraints: ['Materials assigned to every part before the stability check.'],
      steps: [],
      hints: [
        'Stability is a center-of-mass question.',
        'Put the heavy parts low and the arms light.',
        'Assembly Mass properties shows the center of mass; measure its horizontal distance from the base axis at full reach.',
        'A steel base insert moves the center of mass back toward the axis.',
      ],
      commonMistakes: mistakes(['Checking stability with the arm folded.', 'Check at full reach, the worst case.']),
      checklist: checklist(['Materials assigned.', 'Worst case checked.', 'Limits set.'], ['Stability numbers in notes.', 'Drawings.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('reach', 'Reach at full extension', { min: v.reach }, 'Base axis to head center.'),
        lengthEvidence('com', 'Center of mass offset from the base axis at full reach', { max: v.bd / 2 - v.mg }, 'Horizontal distance, from assembly Mass properties.'),
        docLink(),
      ],
      extensions: ['Add a counterweight linkage and compare the base mass it saves.'],
      solution: 'Two arms with limited revolutes, a surfaced head tilting ±{{dim:tilt}}, a steel base insert, and a mass check showing the center of mass within 70 mm of the axis at full reach, documented in notes and drawings.',
      checks: [check(v.bd / 2 - v.mg === 70, 'Stated limit matches.')],
      related: ['lamp-arm-limits'],
    }),
  );
}

/* P140 ─ Capstone: Three-Axis Robot Arm */
{
  const d = dims({
    l1: L(150, 'Upper arm length, shoulder to elbow'),
    l2: L(120, 'Forearm length, elbow to gripper center'),
    mp: M(100, 'Payload at the gripper center'),
    m1: M(120, 'Upper arm mass budget (acts at its middle)'),
    m2: M(80, 'Forearm and gripper mass budget (acts at the forearm middle)'),
    me: M(55, 'Elbow servo mass (acts at the elbow)'),
  });
  const v = d.v;
  const g = 9.81;
  const torque = (g / 1e6) * (v.mp * (v.l1 + v.l2) + v.m2 * (v.l1 + v.l2 / 2) + v.me * v.l1 + v.m1 * (v.l1 / 2));
  P.push(
    project({
      slug: 'robot-arm',
      title: 'Capstone: Three-Axis Robot Arm',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 9,
      minutes: 720,
      parts: 16,
      summary: 'Base, shoulder and elbow joints with the P-130 gripper, and a torque check before choosing servos.',
      brief:
        'Design a desktop robot arm: rotating base, shoulder and elbow, carrying your parallel gripper. Before choosing servos, calculate the static shoulder torque with the arm straight out, using the mass budget in this brief, then compare it with your servo\'s datasheet rating and your model\'s real masses.',
      skills: { applies: ['mechanism-design', 'mate-limits', 'engineering-checks', 'modeling-strategy', 'dfm-printing', 'design-documentation'] },
      prerequisites: ['desk-lamp', 'parallel-gripper'],
      learningObjectives: ['Plan a multi-joint product.', 'Estimate joint torque from masses and distances.'],
      engineeringObjectives: ['Shoulder torque = g × Σ(mass × horizontal distance) with the arm horizontal.'],
      onshapeConcepts: ['Sub-assemblies', 'Revolute mates with limits', 'Mass properties', 'Named positions'],
      requirements: [
        'Upper arm {{dim:l1}}, forearm {{dim:l2}}; base rotation, shoulder and elbow with limits.',
        'Torque check with the budget: payload {{dim:mp}}, upper arm {{dim:m1}}, forearm {{dim:m2}}, elbow servo {{dim:me}}.',
        'Gripper from P-130 as a sub-assembly; cable routing; drawings.',
      ],
      dimensions: d.list,
      constraints: ['Servo choice justified with the torque check plus a safety margin.'],
      steps: [],
      hints: [
        'The worst case for the shoulder is the arm straight out horizontally.',
        'Each mass acts at its own distance from the shoulder axis.',
        'Torque = 9.81 × (mp × (l1 + l2) + m2 × (l1 + l2 ÷ 2) + me × l1 + m1 × l1 ÷ 2), in kg and m.',
        'Servo ratings are often in kg·cm; 1 N·m ≈ 10.2 kg·cm.',
      ],
      commonMistakes: mistakes(['Only counting the payload.', 'The arm and the elbow servo are usually heavier than the payload\'s moment suggests.']),
      checklist: checklist(['Torque calculated with the budget.', 'Recalculated with modelled masses.', 'Servo margin stated.'], ['Drawings.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('reach', 'Reach, shoulder axis to gripper center', { expected: v.l1 + v.l2, absTol: 0.5 }, 'Measure with the arm straight.'),
        ratioEvidence('torque', 'Shoulder torque with the budget masses, N·m', torque, 'With the arm horizontal.'),
        docLink(),
      ],
      extensions: ['Add a counterspring at the shoulder and recompute the torque the servo must supply.'],
      solution: 'With the budget: 9.81 × (0.1 × 0.27 + 0.08 × 0.21 + 0.055 × 0.15 + 0.12 × 0.075) ≈ 0.60 N·m (≈ 6.1 kg·cm) at the shoulder, before any safety margin. Recompute with the modelled masses and choose a servo rated comfortably above it.',
      checks: [check(Math.abs(torque - 0.5989) < 0.0001, 'Stated torque matches.')],
      related: ['parallel-gripper'],
    }),
  );
}

/* P141 ─ Capstone: 250-Class Quadcopter Frame */
{
  const d = dims({
    diag: L(250, 'Motor-to-motor diagonal'),
    prop: L(127, 'Propeller diameter (5 in)'),
    ms: L(16, 'Motor hole spacing, short side'),
    ml: L(19, 'Motor hole spacing, long side'),
    fc: L(30.5, 'Flight controller hole square'),
    mass: M(120, 'Frame mass limit'),
  });
  const v = d.v;
  const tipGap = v.diag / Math.SQRT2 - v.prop;
  P.push(
    project({
      slug: 'quadcopter-frame',
      title: 'Capstone: 250-Class Quadcopter Frame',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 9,
      minutes: 480,
      parts: 12,
      summary: 'A light plate frame with standard motor and electronics patterns and props that never touch.',
      brief:
        '"250 class" means {{dim:diag}} between diagonally opposite motors. Design a true-X frame for 5-inch props: arms, top and bottom plates, standoffs, motor mounts with the common {{dim:ms}} × {{dim:ml}} pattern and a {{dim:fc}} stack. Check prop clearance and keep the frame under {{dim:mass}}.',
      skills: { applies: ['modeling-strategy', 'config-variables', 'engineering-checks', 'dfm-machining', 'fasteners', 'design-documentation'] },
      prerequisites: ['robot-arm'],
      learningObjectives: ['Design to standard interfaces.', 'Check clearance and mass against limits.'],
      engineeringObjectives: ['Adjacent motors {{dim:diag}} ÷ √2 apart; prop tip gap = that − prop diameter.'],
      onshapeConcepts: ['Layout sketch', 'Multi-part studio', 'Material density', 'Mass properties', 'Drawings / DXF for plate cutting'],
      requirements: [
        'True X: motors on a square with a {{dim:diag}} diagonal.',
        'Motor mounts M3 on {{dim:ms}} × {{dim:ml}}; flight controller stack M3 on {{dim:fc}} square.',
        'Frame mass (plates, arms, standoffs, screws) at most {{dim:mass}} with your plate material\'s density.',
      ],
      dimensions: d.list,
      constraints: ['Plates cuttable from flat stock: export DXFs.'],
      steps: [],
      hints: [
        'Start from the motor square; everything else hangs off it.',
        'Adjacent motors are a square\'s side apart: diagonal ÷ √2.',
        'Assign your plate material\'s density before reading Mass properties.',
        'Tip gap = {{dim:diag}} ÷ √2 − {{dim:prop}}.',
      ],
      commonMistakes: mistakes(['Measuring prop clearance to the frame instead of between props.', 'Props on adjacent arms are the closest pair.']),
      checklist: checklist(['Standard patterns.', 'Prop clearance checked.', 'Mass checked with a real density.'], ['DXFs and drawings.', 'Onshape link submitted.']),
      evidence: [
        lengthEvidence('diag', 'Motor-to-motor diagonal', { expected: v.diag, absTol: 0.2 }, 'Between motor axes.'),
        lengthEvidence('tip-gap', 'Gap between adjacent prop tips', { expected: tipGap, absTol: 0.3 }, 'Model the props as discs and measure.'),
        rangeEvidence('mass', 'Frame mass', 'mass', { max: v.mass }, 'From Mass properties with materials assigned.'),
        docLink(),
      ],
      extensions: ['Make the arm length a configuration variable and find the smallest frame that still gives 10 mm prop clearance.'],
      solution: 'Motors on a square of side 250 ÷ √2 ≈ 176.8 mm leave ≈ 49.8 mm between adjacent 5-inch prop tips. Plates with the 30.5 mm stack pattern, arms with 16 × 19 mm motor patterns, standoffs, and a mass check under {{dim:mass}}.',
      checks: [check(Math.abs(tipGap - 49.78) < 0.01, 'Stated gap matches.')],
      related: ['robot-arm'],
    }),
  );
}

/* P142 ─ Capstone: Portable Speaker Housing */
{
  const d = dims({
    air: { value: 400000, label: 'Minimum internal air volume (0.4 L)', kind: 'volume' as const },
    wall: L(2, 'Nominal wall'),
    rib: L(1.2, 'Rib thickness'),
    draft: A(1, 'Minimum draft'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'speaker-housing',
      title: 'Capstone: Portable Speaker Housing',
      module: 'product-capstones',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 9,
      minutes: 600,
      parts: 10,
      summary: 'A two-part molded housing with a sealed air volume, bosses, ribs and a driver from its datasheet.',
      brief:
        'A small speaker is an injection-molding exercise with an acoustic requirement: the sealed internal air volume must be at least {{dim:air}}. Design the front and back shells, driver mounting from the driver\'s datasheet, battery and board mounts, and a seam that seals.',
      skills: { applies: ['dfm-molding', 'enclose', 'surface-trim', 'fasteners', 'engineering-checks', 'design-documentation'] },
      prerequisites: ['quadcopter-frame', 'molded-cap'],
      learningObjectives: ['Measure an internal cavity volume.', 'Apply molding rules across a product.'],
      engineeringObjectives: ['Internal air volume ≥ {{dim:air}}; walls {{dim:wall}}, ribs {{dim:rib}}, draft ≥ {{dim:draft}}.'],
      onshapeConcepts: ['Shell and draft', 'Enclose (to make the cavity a part)', 'Mass properties (volume)', 'Section view'],
      requirements: [
        'Front and back shells, nominal wall {{dim:wall}}, ribs {{dim:rib}}, draft at least {{dim:draft}}.',
        'Driver cutout and screw pattern from the driver datasheet you choose.',
        'Air volume at least {{dim:air}}, measured as a part made from the cavity.',
      ],
      dimensions: d.list,
      constraints: ['Cavity volume excludes the driver\'s own volume and all internal parts.'],
      steps: [],
      hints: [
        'The air volume is what is left after everything inside is subtracted.',
        'Make the cavity a part so Mass properties can measure it.',
        'Enclose the inside faces (or subtract the shells from a block) to get the cavity as a solid.',
        'Subtract the driver\'s rear volume from the datasheet if you model it as a block.',
      ],
      commonMistakes: mistakes(['Measuring the outside volume.', 'Only the sealed air inside counts.']),
      checklist: checklist(['Air volume measured.', 'Molding rules applied.', 'Seam seals.'], ['Drawings.', 'Onshape link submitted.']),
      evidence: [
        rangeEvidence('air', 'Internal air volume', 'volume', { min: v.air }, 'Volume of the cavity part, in mm³.'),
        lengthEvidence('wall', 'Nominal wall', { expected: v.wall, absTol: 0.05 }, 'Measure a flat area of shell.'),
        angleEvidence('draft', 'Smallest draft on the shells', { min: v.draft }, 'Draft analysis against the pull direction.'),
        docLink(),
      ],
      extensions: ['Add a passive radiator or a port and note which formula you would use to tune it.'],
      solution: 'Two drafted shells with {{dim:wall}} walls and {{dim:rib}} ribs, a driver mounted to its datasheet pattern, bosses for screws, and a cavity part made with Enclose whose volume exceeds {{dim:air}} after internal parts are subtracted.',
      checks: [check(v.rib < v.wall, 'Ribs thinner than walls.')],
      related: ['molded-cap'],
    }),
  );
}

/* P143 ─ Challenge: Ergonomic Mouse Shell */
{
  const d = dims({
    len: L(120, 'Maximum length'),
    wid: L(65, 'Maximum width'),
    hgt: L(40, 'Maximum height'),
    sh: L(1.8, 'Shell thickness'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'mouse-shell',
      title: 'Challenge: Ergonomic Mouse Shell',
      module: 'product-capstones',
      type: 'surface',
      independence: 'challenge',
      difficulty: 9,
      minutes: 300,
      parts: 3,
      summary: 'A curvature-continuous top shell split into a body and two buttons.',
      brief:
        'A mouse is held for hours, so its top surface has to flow without visible creases. Model the top as surfaces within a {{dim:len}} × {{dim:wid}} × {{dim:hgt}} envelope, make the palm area curvature continuous, then split it into a shell and two buttons and thicken it to {{dim:sh}}.',
      skills: { applies: ['boundary-surface', 'continuity', 'surface-trim', 'enclose', 'split'], practices: ['dfm-molding'] },
      prerequisites: ['speaker-housing', 'curvature-blend'],
      learningObjectives: ['Control surface continuity on a product.', 'Split surfaces into parts with consistent gaps.'],
      engineeringObjectives: ['Curvature continuity across the palm area; buttons separated by a consistent gap.'],
      onshapeConcepts: ['Boundary surface with continuity conditions', 'Zebra stripes / Curvature analysis', 'Split', 'Thicken'],
      requirements: ['Within {{dim:len}} × {{dim:wid}} × {{dim:hgt}}.', 'Palm area curvature continuous (checked with zebra stripes).', 'Shell {{dim:sh}} thick, split into body and two buttons with a 0.3 mm gap.'],
      dimensions: d.list,
      constraints: ['No flat patches on the palm area.'],
      steps: [],
      hints: [
        'Curves first, surfaces second: good curves make good surfaces.',
        'Build the palm from a few boundary surfaces with curvature conditions at shared edges.',
        'Check with zebra stripes: stripes should flow smoothly across edges.',
        'Split the surface before thickening so every button gets the same thickness.',
      ],
      commonMistakes: mistakes(['One huge loft with many sections.', 'It ripples. Fewer, well-placed curves give smoother surfaces.']),
      checklist: checklist(['Continuity checked.', 'Envelope respected.'], ['Onshape link submitted.']),
      evidence: [
        lengthEvidence('len', 'Overall length', { max: v.len }, 'Measure.'),
        lengthEvidence('shell', 'Shell thickness', { expected: v.sh, absTol: 0.05 }, 'Measure in a section view.'),
        docLink(),
      ],
      extensions: ['Add a thumb rest on one side and keep continuity into it.'],
      solution: 'Guide curves for the profile and plan outline, three boundary surfaces with curvature continuity at shared edges, zebra-checked, then split into body and buttons with a 0.3 mm gap and thickened to {{dim:sh}}.',
      checks: [check(v.sh > 1, 'Moldable shell thickness.')],
      related: ['curvature-blend'],
    }),
  );
}

/* ═══════════════════════════ 5.4 Final Engineering Challenge ═══════════════════════════ */

/** The camera slider specification, shared by every phase of the final project. */
const sliderSpec = () =>
  dims({
    travel: L(600, 'Minimum camera travel'),
    overall: L(900, 'Maximum overall length (fits the case)'),
    payload: M(1500, 'Payload: camera and head'),
    mass: M(3000, 'Slider mass limit, without camera'),
    z: N(20, 'Motor pulley teeth (GT2)'),
    p: L(2, 'Belt pitch (GT2)'),
    fs: N(200, 'Motor full steps per revolution (1.8° NEMA 17)'),
    ms: N(16, 'Microstepping'),
    vmax: R(50, 'Top speed, mm/s'),
    vmin: R(0.05, 'Slowest timelapse speed, mm/s'),
    adj: L(10, 'Minimum belt tension adjustment'),
    com: L(25, 'Tripod mount to center of mass, maximum (camera at mid-travel)'),
  });

const SLIDER_BRIEF =
  'The specification: at least {{dim:travel}} of camera travel, at most {{dim:overall}} long, a {{dim:payload}} camera and head, under {{dim:mass}} without the camera. A NEMA 17 stepper drives a {{dim:z}}-tooth GT2 belt pulley; speeds from {{dim:vmin}} mm/s (timelapse) to {{dim:vmax}} mm/s (video). The camera mounts on a 1/4"-20 UNC screw; the slider sits on a tripod.';

/* P144 ─ Final 1: Requirements */
{
  const d = sliderSpec();
  const v = d.v;
  const perRev = v.z * v.p;
  const stepsPerMm = (v.fs * v.ms) / perRev;
  P.push(
    project({
      slug: 'slider-requirements',
      title: 'Final 1: Camera Slider Requirements',
      module: 'final-project',
      type: 'capstone',
      independence: 'independent',
      difficulty: 8,
      minutes: 120,
      summary: 'Turn the camera slider specification into numbered, verifiable requirements and the drive numbers that follow.',
      brief: `Your final project is a motorized camera slider, delivered over seven phases. ${SLIDER_BRIEF} Phase 1: before any CAD, write the requirements table and calculate what the drive must do.`,
      skills: { applies: ['requirements', 'engineering-checks'] },
      prerequisites: ['mouse-shell', 'spec-to-dimensions'],
      learningObjectives: ['Write verifiable requirements.', 'Derive drive parameters from them.'],
      engineeringObjectives: ['Every requirement has a verification method: calculation, measurement, or inspection.'],
      onshapeConcepts: ['None yet: a document with notes, or a spreadsheet'],
      requirements: ['A numbered table: requirement, must/should, verification method.', 'Drive numbers: travel per revolution, microsteps per mm, motor rpm at top speed, step rates at both speeds.'],
      dimensions: d.list,
      constraints: ['No modelling in this phase.'],
      steps: [],
      hints: [
        'A requirement you cannot verify is a wish.',
        'Group requirements: function, interfaces, envelope, mass, manufacturing.',
        'Travel per revolution = {{dim:z}} × {{dim:p}}; microsteps per mm = {{dim:fs}} × {{dim:ms}} ÷ that.',
        'rpm = speed ÷ travel per revolution × 60; step rate = speed × microsteps per mm.',
      ],
      commonMistakes: mistakes(['Requirements written as design choices ("use 2020 extrusion").', 'State the need (stiffness, travel); the design chooses how.']),
      checklist: checklist(['Table numbered and grouped.', 'Every requirement has a verification method.', 'Drive numbers calculated.'], ['Table saved in the document.']),
      evidence: [
        ratioEvidence('steps-mm', 'Microsteps per mm', stepsPerMm, 'Full steps × microstepping ÷ travel per revolution.'),
        ratioEvidence('rpm', 'Motor speed at the top speed, rpm', (v.vmax / perRev) * 60, 'Top speed ÷ travel per revolution × 60.'),
        ratioEvidence('rate-min', 'Step rate at the slowest speed, steps per second', v.vmin * stepsPerMm, 'Slowest speed × microsteps per mm.'),
        countEvidence('reqs', 'Numbered requirements in your table', { min: 10 }, 'Count them.'),
      ],
      extensions: ['Add a requirement for noise or battery operation and note how you would verify it.'],
      solution: 'Travel per revolution 40 mm; 80 microsteps per mm; 75 rpm at 50 mm/s; 4000 steps/s at top speed and 4 steps/s at 0.05 mm/s. A requirements table of at least ten rows, each with must/should and a verification method.',
      checks: [check(stepsPerMm === 80 && (v.vmax / perRev) * 60 === 75 && Math.abs(v.vmin * stepsPerMm - 4) < 1e-9, 'Stated drive numbers match.')],
      related: ['check-linear-axis'],
    }),
  );
}

/* P145 ─ Final 2: Layout and Plan */
{
  const d = sliderSpec();
  const v = d.v;
  P.push(
    project({
      slug: 'slider-layout',
      title: 'Final 2: Layout and Modelling Plan',
      module: 'final-project',
      type: 'capstone',
      independence: 'independent',
      difficulty: 8,
      minutes: 150,
      summary: 'Choose the architecture, write the modelling plan, and build a layout that proves travel and length.',
      brief: `${SLIDER_BRIEF} Phase 2: choose rails (round rods with linear bearings, or extrusion with wheels), write the modelling plan, and build a layout driven by a Variable Studio that proves the travel and overall length.`,
      skills: { applies: ['modeling-strategy', 'layout-sketches', 'variable-studio', 'requirements'] },
      prerequisites: ['slider-requirements'],
      learningObjectives: ['Choose an architecture against requirements.', 'Drive a product layout from shared variables.'],
      engineeringObjectives: ['Travel ≥ {{dim:travel}} and overall ≤ {{dim:overall}} proven in the layout.'],
      onshapeConcepts: ['Variable Studio', 'Layout sketches', 'Document structure (folders, tabs)'],
      requirements: ['Written architecture decision with at least two options compared.', 'Modelling plan: studios, drivers, order of work.', 'Layout with rails, carriage, end blocks, motor and belt path.'],
      dimensions: d.list,
      constraints: ['Key numbers live in the Variable Studio only.'],
      steps: [],
      hints: [
        'Overall length = travel + carriage length + both end blocks.',
        'Compare options on stiffness, cost, parts you can buy, and length.',
        'Put travel, carriage length and end block lengths in the Variable Studio.',
        'Prove the numbers with dimensions in the layout, not in your head.',
      ],
      commonMistakes: mistakes(['Choosing rails first and discovering the length problem later.', 'The layout tells you whether travel and length both fit.']),
      checklist: checklist(['Options compared.', 'Plan written.', 'Layout driven by variables.'], ['Layout shows travel and length.']),
      evidence: [
        lengthEvidence('travel', 'Travel between the carriage limits in the layout', { min: v.travel }, 'Measure in the layout.'),
        lengthEvidence('overall', 'Overall length', { max: v.overall }, 'Measure in the layout.'),
        docLink(),
      ],
      extensions: ['Add a configuration for a shorter 400 mm travel version and check it still works.'],
      solution: 'A decision note comparing at least two rail options, a modelling plan, and a Variable Studio-driven layout where travel ≥ 600 mm and overall length ≤ 900 mm are both shown by dimensions.',
      checks: [check(v.overall > v.travel, 'Envelope is longer than the travel.')],
      related: ['slider-requirements'],
    }),
  );
}

/* P146 ─ Final 3: Drive */
{
  const d = sliderSpec();
  const v = d.v;
  P.push(
    project({
      slug: 'slider-drive',
      title: 'Final 3: Motor End, Idler and Tensioner',
      module: 'final-project',
      type: 'assembly',
      independence: 'independent',
      difficulty: 9,
      minutes: 240,
      summary: 'The belt drive: motor mount, idler end, and a tensioner with real adjustment range.',
      brief: `${SLIDER_BRIEF} Phase 3: design the motor end, the idler end and a belt tensioner with at least {{dim:adj}} of adjustment, with enough belt wrapped on the motor pulley.`,
      skills: { applies: ['fasteners', 'fits-clearances', 'dfm-machining', 'dfm-printing', 'in-context-design'] },
      prerequisites: ['slider-layout', 'belt-drive'],
      learningObjectives: ['Design for adjustment and assembly.', 'Check belt engagement.'],
      engineeringObjectives: ['At least 6 teeth in mesh on the motor pulley; tension adjustment ≥ {{dim:adj}}.'],
      onshapeConcepts: ['In-context design from the layout', 'Slots for adjustment', 'Standard content', 'Mate limits'],
      requirements: ['Motor end and idler end built in context of the layout.', 'Tensioner with at least {{dim:adj}} of travel.', 'Belt path with at least 6 teeth in mesh on the motor pulley.'],
      dimensions: d.list,
      constraints: ['Motor removable without disassembling the rails.'],
      steps: [],
      hints: [
        'Belts stretch; the design must let you take up slack.',
        'Put the adjustment where a tool can reach it with the slider assembled.',
        'Teeth in mesh = pulley teeth × wrap angle ÷ 360°.',
        'Model the tensioner travel as a slider with limits and measure it.',
      ],
      commonMistakes: mistakes(['Tensioner that needs the carriage removed.', 'Adjust from outside.']),
      checklist: checklist(['Built in context.', 'Motor removable.', 'Adjustment measured.'], ['Onshape link submitted.']),
      evidence: [
        countEvidence('mesh', 'Belt teeth in mesh on the motor pulley', { min: 6 }, 'Pulley teeth × wrap ÷ 360°, rounded down.'),
        lengthEvidence('adjust', 'Tensioner adjustment range', { min: v.adj }, 'Measure between the limits.'),
        docLink(),
      ],
      extensions: ['Add a limit switch mount at each end with adjustable position.'],
      solution: 'A motor plate with slotted holes, an idler on a sliding block with a captured adjusting screw (≥ {{dim:adj}} of travel), and a belt path giving 10 teeth in mesh with 180° of wrap on the 20-tooth pulley.',
      checks: [check(v.z / 2 >= 6, 'A 180° wrap on this pulley gives at least 6 teeth.')],
      related: ['belt-drive'],
    }),
  );
}

/* P147 ─ Final 4: Carriage and Camera Mount */
{
  const d = sliderSpec();
  P.push(
    project({
      slug: 'slider-carriage',
      title: 'Final 4: Carriage and Camera Mount',
      module: 'final-project',
      type: 'assembly',
      independence: 'independent',
      difficulty: 9,
      minutes: 240,
      summary: 'A carriage that runs the full travel without clashes, with a belt clamp and a camera screw.',
      brief: `${SLIDER_BRIEF} Phase 4: design the carriage, the belt clamp and the camera mount, and prove with interference detection that nothing clashes at either end of travel.`,
      skills: { applies: ['interference', 'mate-limits', 'fasteners', 'dfm-printing', 'dfm-machining'] },
      prerequisites: ['slider-drive'],
      learningObjectives: ['Design the moving part of a product.', 'Check clearances at the extremes.'],
      engineeringObjectives: ['No interference anywhere in the travel; camera screw 1/4"-20 UNC.'],
      onshapeConcepts: ['Slider mate with limits', 'Interference detection', 'Named positions at both ends'],
      requirements: ['Carriage on your rails with bearings or wheels.', 'Belt clamp that grips both belt ends.', '1/4"-20 UNC camera screw or a standard quick-release plate interface.'],
      dimensions: d.list,
      constraints: ['Checked at both limits with named positions.'],
      steps: [],
      hints: [
        'The ends of travel are where parts meet.',
        'Save a named position at each limit.',
        'Run Interference detection in both named positions.',
        'Belt clamps grip teeth in a matching toothed slot; plain friction slips.',
      ],
      commonMistakes: mistakes(['Checking clashes only mid-travel.', 'Check at both ends.']),
      checklist: checklist(['Named positions at both ends.', 'No interference.'], ['Onshape link submitted.']),
      evidence: [countEvidence('clashes', 'Interferences found at either end of travel', { expected: 0 }, 'Interference detection in both named positions.'), docLink()],
      extensions: ['Add a pan axis to the carriage and check the camera clears the rails through 360°.'],
      solution: 'A carriage plate on four bearings or wheels, a toothed belt clamp for both ends, a 1/4"-20 screw in a slot for balancing, named positions at both limits and a clean interference report in each.',
      checks: [],
      related: ['slider-drive'],
    }),
  );
}

/* P148 ─ Final 5: Engineering Checks */
{
  const d = sliderSpec();
  const v = d.v;
  P.push(
    project({
      slug: 'slider-checks',
      title: 'Final 5: Verification',
      module: 'final-project',
      type: 'assembly',
      independence: 'independent',
      difficulty: 9,
      minutes: 150,
      summary: 'Every requirement from phase 1 checked against the model, with numbers.',
      brief: `${SLIDER_BRIEF} Phase 5: fill in the verification column of your requirements table. Measure travel at the limits, read mass with materials assigned, find the center of mass with a camera-sized block at mid-travel, and place the tripod mount under it.`,
      skills: { applies: ['engineering-checks', 'requirements', 'interference'] },
      prerequisites: ['slider-carriage'],
      learningObjectives: ['Verify a design against its requirements.', 'Report results honestly, including failures.'],
      engineeringObjectives: ['Travel, mass and balance measured; every requirement marked pass or fail with evidence.'],
      onshapeConcepts: ['Measure', 'Mass properties (with materials)', 'Center of mass', 'Named positions'],
      requirements: ['Travel measured between the limits.', 'Mass without camera, with real materials.', 'Tripod mount within {{dim:com}} of the center of mass with a {{dim:payload}} camera block at mid-travel.'],
      dimensions: d.list,
      constraints: ['A failed check is reported and fixed, never hidden.'],
      steps: [],
      hints: [
        'A verification table has three columns that matter: requirement, method, result.',
        'Assign materials first; default densities are meaningless.',
        'Model the camera as a block of the right mass to check balance.',
        'If a check fails, change the design and record the change.',
      ],
      commonMistakes: mistakes(['Reporting mass without materials.', 'Assign real materials, then read Mass properties.']),
      checklist: checklist(['Materials assigned.', 'Every requirement has a result.', 'Failures fixed or explained.'], ['Verification table complete.']),
      evidence: [
        lengthEvidence('travel', 'Measured travel between the limits', { min: v.travel }, 'Measure between named positions.'),
        rangeEvidence('mass', 'Slider mass without camera', 'mass', { max: v.mass }, 'Mass properties with materials assigned.'),
        lengthEvidence('com', 'Tripod mount to center of mass, along the rail', { max: v.com }, 'With the camera block at mid-travel.'),
        docLink(),
      ],
      extensions: ['Estimate how far the rail sags at mid-span with the camera on it, and state which tool you would use to check it properly.'],
      solution: 'A completed verification table: travel measured at the limits (≥ {{dim:travel}}), mass read with materials (≤ {{dim:mass}}), and the tripod mount placed under the loaded center of mass, with any failed check fixed and recorded.',
      checks: [],
      related: ['slider-requirements'],
    }),
  );
}

/* P149 ─ Final 6: Drawing Package */
{
  const d = sliderSpec();
  P.push(
    project({
      slug: 'slider-drawings',
      title: 'Final 6: Drawing Package',
      module: 'final-project',
      type: 'drawing',
      independence: 'challenge',
      difficulty: 9,
      minutes: 240,
      summary: 'Drawings for every manufactured part and an assembly drawing someone else could build from.',
      brief: `${SLIDER_BRIEF} Phase 6: document it. One drawing per manufactured part, an assembly drawing with an exploded view, BOM and balloons, fits where parts locate, and a general tolerance note.`,
      skills: { applies: ['drawing-views', 'section-detail', 'drawing-annotation', 'tolerancing', 'assembly-drawings'] },
      prerequisites: ['slider-checks'],
      learningObjectives: ['Document a product completely.'],
      engineeringObjectives: ['A stranger could order the parts and build it.'],
      onshapeConcepts: ['Drawings', 'BOM table and balloons', 'Hole callouts', 'Fits and geometric tolerances'],
      requirements: ['One sheet per manufactured part; bought parts only in the BOM.', 'Assembly sheet with exploded view, BOM and balloons.', 'Fits on locating features; a general tolerance note on every sheet.'],
      dimensions: d.list,
      constraints: ['One template and one set of standards across all sheets.'],
      steps: [],
      hints: [
        'List the sheets before drawing any.',
        'Bought parts need a BOM row, not a drawing.',
        'Dimension from datums; hole callouts carry hole data.',
        'Ask: could someone make this without asking me?',
      ],
      commonMistakes: mistakes(['Drawing the stepper motor.', 'Bought parts go in the BOM with a supplier part number.']),
      checklist: checklist(['Every manufactured part drawn.', 'Assembly sheet complete.'], ['PDF set exported.', 'Onshape link submitted.']),
      evidence: [countEvidence('sheets', 'Drawing sheets', { min: 5 }, 'Count them.'), docLink()],
      extensions: ['Have someone else read the package and list every question they would ask.'],
      solution: 'Part sheets with views, datum-based dimensions, hole callouts, fits and a general tolerance note; an assembly sheet with an exploded view, BOM (bought parts with supplier numbers) and balloons; all exported as PDFs.',
      checks: [],
      related: ['drawing-package'],
    }),
  );
}

/* P150 ─ Final 7: Motorized Camera Slider (release) */
{
  const d = sliderSpec();
  P.push(
    project({
      slug: 'camera-slider',
      title: 'Final Project: Motorized Camera Slider',
      module: 'final-project',
      type: 'capstone',
      independence: 'capstone',
      difficulty: 10,
      minutes: 300,
      parts: 30,
      summary: 'Release the complete camera slider: model, verification, drawings and a design report.',
      brief: `${SLIDER_BRIEF} Final phase: release it. Freeze the design as a version, and write a short design report: the requirements and their verification results, the key decisions and why, and what you would change in Rev B.`,
      skills: { applies: ['requirements', 'modeling-strategy', 'engineering-checks', 'design-documentation'] },
      prerequisites: ['slider-drawings'],
      learningObjectives: ['Deliver a complete engineering design.', 'Explain decisions and trade-offs in writing.'],
      engineeringObjectives: ['Every requirement verified, or its failure explained with a plan.'],
      onshapeConcepts: ['Versions', 'Animation or named positions for a demo', 'Export'],
      requirements: [
        'Named version "Rev A" of the whole document.',
        'Design report: requirements with verification results, key decisions, known issues, Rev B plans.',
        'A demonstration: animation or named positions showing the full travel.',
      ],
      dimensions: d.list,
      constraints: ['The report cites measurements from phase 5, not estimates.'],
      steps: [],
      hints: [
        'The report is short; the evidence is in your tables and drawings.',
        'Lead with the requirements table and its results.',
        'Explain each major decision in one or two sentences with the alternative you rejected.',
        'Known issues are a strength when paired with a plan.',
      ],
      commonMistakes: mistakes(['A report that describes features instead of decisions.', 'Readers want why, not what; the model shows what.']),
      checklist: checklist(['Requirements verified.', 'Decisions explained.'], ['Version "Rev A" created.', 'Design report written.', 'Onshape link submitted.']),
      evidence: [countEvidence('verified', 'Requirements with a verification result', { min: 10 }, 'Count rows with a result.'), docLink()],
      extensions: ['Build it. Record what the model predicted correctly and what it missed.'],
      solution: 'A released Rev A: layout-driven parts, a verified requirements table from phase 5, the drawing package from phase 6, a demo of the full travel, and a one-page report explaining decisions, known issues and Rev B plans.',
      checks: [],
      related: ['slider-requirements', 'slider-checks'],
    }),
  );
}

export const level5 = P;
