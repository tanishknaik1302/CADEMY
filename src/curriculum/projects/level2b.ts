/* LEVEL 2 · Modules 2.3 Multi-Body Modeling, 2.4 Mechanical Components, 2.5 Intermediate Review */
import { L, N, check, checklist, countEvidence, dims, lengthEvidence, mistakes, project, steps, urlEvidence, volumeEvidence } from '../define';
import { PI, arcPts, circleArea, outerChamferVolume, rrArea, simpson, slotArea } from '../geometry';
import type { DrawingItem, EvidenceSpec, ProjectSource } from '../types';

const P: ProjectSource[] = [];

const volume = (id: string, label: string, expected: number, help: string, relTol = 0.005): EvidenceSpec => ({ id, label, kind: 'volume', expected, relTol, required: true, help });

/* ═══════════════════════════ 2.3 Multi-Body Modeling ═══════════════════════════ */

/* P45 ─ Two-Part Enclosure from One Body */
{
  const d = dims({
    L: L(90, 'Length'),
    W: L(60, 'Width'),
    H: L(40, 'Total height, closed'),
    cr: L(8, 'Vertical corner radius'),
    hs: L(28, 'Split height (base height)'),
    hl: L(12, 'Lid height'),
    t: L(2, 'Wall thickness'),
  });
  const v = d.v;
  const outer = rrArea(v.L, v.W, v.cr);
  const inner = rrArea(v.L - 2 * v.t, v.W - 2 * v.t, v.cr - v.t);
  P.push(
    project({
      slug: 'split-enclosure',
      title: 'Two-Part Enclosure from One Body',
      module: 'multi-body-modeling',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 40,
      summary: 'Model the outside once, split it into base and lid, and shell each part.',
      brief:
        'Base and lid of an enclosure must match perfectly at the parting line. If you model them separately, every change has to be made twice. Model the closed outside shape as one body, split it, and both parts inherit the same outline forever.',
      skills: { introduces: ['multi-part', 'split'], practices: ['shell', 'planes', 'feature-tree'] },
      prerequisites: ['soap-dish', 'parametric-box'],
      learningObjectives: ['Split one part into two with a plane.', 'Work with several parts in one Part Studio.', 'Measure a single part with Mass properties.'],
      engineeringObjectives: ['Guarantee identical outlines at the parting line.'],
      onshapeConcepts: ['Split', 'Parts list', 'Shell (per part)', 'Mass properties (single part)'],
      requirements: ['Closed body {{dim:L}} × {{dim:W}} × {{dim:H}}, R{{dim:cr}} vertical corners.', 'Split at {{dim:hs}}: base {{dim:hs}} tall, lid {{dim:hl}} tall.', 'Both parts shelled {{dim:t}}, open at the parting line.'],
      dimensions: d.list,
      constraints: ['One sketch defines the outline of both parts.'],
      steps: steps(
        ['Closed body', 'Sketch on **Top**: center point rectangle {{dim:L}} × {{dim:W}} with R{{dim:cr}} sketch fillets. Extrude {{dim:H}}.'],
        ['Split plane', '**Plane**: Offset from Top by {{dim:hs}}.'],
        ['Split', '**Split**: parts to split = the body, split with = the plane. The Parts list now shows two parts. Rename them "Base" and "Lid". {{skill:split}}'],
        ['Shell each', '**Shell** the Base, removing its top face; a second **Shell** on the Lid, removing its bottom face. Both {{dim:t}}. {{skill:multi-part}}'],
        ['Verify each part', 'In Mass properties select only the Base, read its volume; then only the Lid.'],
      ),
      hints: [
        'Parts that must match should share their defining geometry.',
        'One outside body, one split, then shell each half toward the parting line.',
        'Extrude → Plane → Split → Shell (Base, top face) → Shell (Lid, bottom face).',
        'If Mass properties shows the sum, both parts are selected. Click the part in the Parts list to isolate it.',
      ],
      commonMistakes: mistakes(['One Shell with both parting faces selected across two parts.', 'Shell each part in its own feature.'], ['Sketching the lid again.', 'The split already made it.']),
      checklist: checklist(['Exactly two parts, named.', 'Walls {{dim:t}} on both.'], ['Both part volumes verified.']),
      evidence: [
        volume('base', 'Base volume', outer * v.hs - inner * (v.hs - v.t), 'Select only the Base in Mass properties.'),
        volume('lid', 'Lid volume', outer * v.hl - inner * (v.hl - v.t), 'Select only the Lid.'),
        countEvidence('parts', 'Number of parts in the Part Studio', { expected: 2 }, 'Count the entries in the Parts list.'),
      ],
      extensions: ['Add a 1.5 mm lip on the base that fits a 1.6 mm recess in the lid, with 0.1 mm of clearance per side.'],
      solution: 'One rounded box, split by a plane at {{dim:hs}} into Base and Lid, each shelled {{dim:t}} toward the parting face. Because both come from the same sketch, the outlines always match.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.L / 2, 0, v.L, v.hs],
              ['r', -v.L / 2, v.hs, v.L, v.hl],
              ['p', [-v.L / 2 + v.t, v.hs, -v.L / 2 + v.t, v.t, v.L / 2 - v.t, v.t, v.L / 2 - v.t, v.hs], false, 'h'],
              ['p', [-v.L / 2 + v.t, v.hs, -v.L / 2 + v.t, v.H - v.t, v.L / 2 - v.t, v.H - v.t, v.L / 2 - v.t, v.hs], false, 'h'],
              ['dh', -v.L / 2, 0, v.L / 2, 0, -10, '{L}'],
              ['dv', v.L / 2, 0, v.L / 2, v.hs, v.L / 2 + 8, '{hs}'],
              ['dv', v.L / 2, v.hs, v.L / 2, v.H, v.L / 2 + 8, '{hl}'],
              ['dv', -v.L / 2, 0, -v.L / 2, v.H, -v.L / 2 - 10, '{H}'],
              ['ld', -v.L / 2 + v.t, v.hs / 2, -v.L / 2 - 20, v.hs / 2 + 22, 'WALL {t}'],
            ],
          },
          { name: 'TOP', items: [['rr', -v.L / 2, -v.W / 2, v.L, v.W, v.cr], ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 8, '{W}'], ['dr', v.L / 2 - v.cr, v.W / 2 - v.cr, v.cr, 45, 'R{cr}']] },
        ],
      },
      checks: [check(v.hs + v.hl === v.H, 'Base and lid heights must add up to the total.'), check(v.cr > v.t, 'Corners stay rounded inside.')],
      related: ['enclosure-bosses'],
    }),
  );
}

/* P46 ─ Equal Pipe Tee */
{
  const d = dims({
    D: L(30, 'Outside diameter'),
    di: L(24, 'Bore'),
    Lm: L(100, 'Run length'),
    Lb: L(50, 'Branch length from the run axis'),
  });
  const v = d.v;
  const R = v.D / 2;
  const r = v.di / 2;
  const vol = PI * (R * R - r * r) * (v.Lm + v.Lb) - (8 * (R ** 3 - r ** 3)) / 3;
  P.push(
    project({
      slug: 'pipe-tee',
      title: 'Equal Pipe Tee with Booleans',
      module: 'multi-body-modeling',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'Build solids as separate parts, then union and subtract them with Boolean.',
      brief:
        'Some shapes are easiest described as other shapes combined: a tee is two pipes, a bore is a cylinder taken away. Building each piece as its own part and combining them with Boolean keeps every piece editable, and shows you exactly what Add and Remove do inside Extrude.',
      skills: { practices: ['boolean', 'multi-part', 'extrude', 'planes'] },
      prerequisites: ['split-enclosure'],
      learningObjectives: ['Create tool bodies as separate parts.', 'Union and Subtract with Boolean.', 'Predict the volume of intersecting cylinders.'],
      engineeringObjectives: ['Keep a continuous {{dim:di}} bore through the run and the branch.'],
      onshapeConcepts: ['Extrude (New)', 'Boolean (Union, Subtract)', 'Keep tools'],
      requirements: ['Run Ø{{dim:D}} × {{dim:Lm}} along the Right plane normal, centered.', 'Branch Ø{{dim:D}} from the run axis, {{dim:Lb}} long.', 'Ø{{dim:di}} bore through both, open at all three ends.'],
      dimensions: d.list,
      constraints: ['Every cylinder is its own part until a Boolean combines it.'],
      steps: steps(
        ['Run', 'Sketch on **Right**: Ø{{dim:D}} circle on the origin; Extrude **New**, Symmetric {{dim:Lm}}.'],
        ['Branch', 'Sketch on **Top**: Ø{{dim:D}} circle on the origin; Extrude **New**, {{dim:Lb}} up. Two separate parts overlap in the middle.'],
        ['Union', '**Boolean** → Union, select both. One part remains. {{skill:boolean}}'],
        ['Bore tools', 'Two more **New** extrudes: Ø{{dim:di}} on Right (Symmetric {{dim:Lm}}) and Ø{{dim:di}} on Top ({{dim:Lb}} up).'],
        ['Subtract', '**Boolean** → Subtract: targets = the tee, tools = the two bore cylinders. Leave "Keep tools" off.'],
        ['Verify', 'Read the volume.'],
      ),
      hints: [
        'Think of the tee as material added and material taken away.',
        'Outer cylinders as parts → union; bore cylinders as parts → subtract.',
        'Extrude New ×2, Boolean Union, Extrude New ×2, Boolean Subtract.',
        'If the branch bore does not open into the run, the branch bore starts above the run axis; it must start at the axis.',
      ],
      commonMistakes: mistakes(['Branch extruded from the outside surface.', 'Start it at the axis so the union is clean.'], ['Keep tools left on.', 'The bore cylinders stay as extra parts.']),
      checklist: checklist(['Boolean Union and Subtract used.', 'One part at the end.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true, help: 'Two cylinders of equal radius R crossing at right angles share half a Steinmetz solid, 8R³/3, when one ends at the other\'s axis.' })],
      extensions: ['Make the branch smaller (reducing tee, Ø20 outside, Ø16 bore) and see why the simple formula no longer applies.'],
      solution: 'Run and branch are separate New extrudes combined by Boolean Union; two bore cylinders are removed by Boolean Subtract. The overlap of equal cylinders meeting at the axis is half a Steinmetz solid, so the volume is π(R² − r²)({{dim:Lm}} + {{dim:Lb}}) − 8(R³ − r³)/3.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [-v.Lm / 2, -R, v.Lm / 2, -R, v.Lm / 2, R, R, R, R, v.Lb, -R, v.Lb, -R, R, -v.Lm / 2, R], true],
              ['l', -v.Lm / 2, -r, v.Lm / 2, -r, 'h'],
              ['l', -v.Lm / 2, r, -r, r, 'h'],
              ['l', r, r, v.Lm / 2, r, 'h'],
              ['l', -r, r, -r, v.Lb, 'h'],
              ['l', r, r, r, v.Lb, 'h'],
              ['cl', -v.Lm / 2 - 4, 0, v.Lm / 2 + 4, 0],
              ['cl', 0, -R - 4, 0, v.Lb + 4],
              ['dh', -v.Lm / 2, -R, v.Lm / 2, -R, -R - 10, '{Lm}'],
              ['dv', R, 0, R, v.Lb, R + 12, '{Lb}'],
              ['dv', v.Lm / 2, -R, v.Lm / 2, R, v.Lm / 2 + 8, 'Ø{D}'],
              ['dh', -r, v.Lb, r, v.Lb, v.Lb + 8, 'Ø{di}'],
            ],
          },
        ],
      },
      checks: [check(v.di < v.D - 4, 'Wall at least 2 mm.'), check(v.Lb > R + 5, 'Branch must extend beyond the run.')],
      related: ['split-enclosure'],
    }),
  );
}

/* P47 ─ Lid with a Fitted Gasket */
{
  const d = dims({
    pl: L(100, 'Lid length'),
    pw: L(70, 'Lid width'),
    pt: L(6, 'Lid thickness'),
    pr: L(6, 'Lid corner radius'),
    gl: L(84, 'Groove outer length'),
    gw: L(54, 'Groove outer width'),
    gr: L(8, 'Groove outer corner radius'),
    gs: L(3, 'Groove width'),
    gd: L(2.4, 'Groove depth'),
    proud: L(0.6, 'Gasket standing proud of the lid'),
  });
  const v = d.v;
  const ring = rrArea(v.gl, v.gw, v.gr) - rrArea(v.gl - 2 * v.gs, v.gw - 2 * v.gs, v.gr - v.gs);
  P.push(
    project({
      slug: 'gasket-lid',
      title: 'Lid with a Fitted Gasket',
      module: 'multi-body-modeling',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'A gasket part whose shape is projected from the groove it sits in.',
      brief:
        'A seal must follow its groove exactly. Drawing it a second time invites mismatch; projecting the groove edges into the gasket sketch with Use keeps them linked, so resizing the groove resizes the gasket.',
      skills: { introduces: ['use-project'], practices: ['multi-part', 'sketch-editing', 'extrude-remove'] },
      prerequisites: ['pipe-tee'],
      learningObjectives: ['Project existing edges into a sketch with Use.', 'Create a second part from projected geometry.', 'Keep parts linked through references.'],
      engineeringObjectives: ['Gasket stands {{dim:proud}} proud so it compresses when the lid closes.'],
      onshapeConcepts: ['Offset (sketch)', 'Use (project/convert)', 'Extrude (New)', 'Mass properties (single part)'],
      requirements: [
        'Lid {{dim:pl}} × {{dim:pw}} × {{dim:pt}}, R{{dim:pr}} corners.',
        'Centered groove, outer boundary {{dim:gl}} × {{dim:gw}} R{{dim:gr}}, {{dim:gs}} wide, {{dim:gd}} deep.',
        'Gasket part filling the groove and standing {{dim:proud}} above the lid top.',
      ],
      dimensions: d.list,
      constraints: ['The gasket sketch contains only projected (Use) geometry.'],
      steps: steps(
        ['Lid', 'Sketch on **Top**: {{dim:pl}} × {{dim:pw}} center point rectangle, R{{dim:pr}} fillets; extrude {{dim:pt}}.'],
        ['Groove', 'Sketch on the lid top: {{dim:gl}} × {{dim:gw}} centered rectangle with R{{dim:gr}} fillets; **Offset** [[O]] it {{dim:gs}} inward. Extrude Remove the ring region {{dim:gd}}.'],
        ['Project', 'New sketch on the **groove floor**. Press [[U]] (**Use**) and click the groove floor face: both boundary loops are projected and stay linked. {{skill:use-project}}'],
        ['Gasket part', 'Extrude the ring region **New**, {{dim:gd}} + {{dim:proud}} up. Rename the part "Gasket".'],
        ['Verify', 'Read the gasket volume, then the lid volume, each selected alone.'],
      ),
      hints: [
        'The gasket\'s shape already exists: it is the groove.',
        'Project the groove floor into a new sketch and extrude it as a new part.',
        'Sketch on the groove floor, Use on the floor face, Extrude New {{dim:gd}} + {{dim:proud}}.',
        'If the gasket merges into the lid, the extrude was Add; set it to New.',
      ],
      commonMistakes: mistakes(['Redrawing the gasket outline.', 'Use projects it and keeps it linked.'], ['Gasket height equal to the groove depth.', 'It needs to stand proud to compress.']),
      checklist: checklist(['Gasket sketch uses only projected edges.', 'Two parts: lid and gasket.'], ['Both volumes verified.']),
      evidence: [
        volume('gasket', 'Gasket volume', ring * (v.gd + v.proud), 'Select only the gasket in Mass properties.'),
        volume('lid', 'Lid volume', rrArea(v.pl, v.pw, v.pr) * v.pt - ring * v.gd, 'Select only the lid.'),
      ],
      extensions: ['Change the groove width to 3.5 and confirm the gasket follows without editing its sketch.'],
      solution: 'The groove is a ring made by offsetting a rounded rectangle {{dim:gs}} inward. The gasket sketch sits on the groove floor and uses Use to project both loops; extruded New by {{dim:gd}} + {{dim:proud}}, it fills the groove and stands proud.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', -v.pl / 2, -v.pw / 2, v.pl, v.pw, v.pr],
              ['rr', -v.gl / 2, -v.gw / 2, v.gl, v.gw, v.gr],
              ['rr', -v.gl / 2 + v.gs, -v.gw / 2 + v.gs, v.gl - 2 * v.gs, v.gw - 2 * v.gs, v.gr - v.gs],
              ['dh', -v.pl / 2, -v.pw / 2, v.pl / 2, -v.pw / 2, -v.pw / 2 - 10, '{pl}'],
              ['dv', v.pl / 2, -v.pw / 2, v.pl / 2, v.pw / 2, v.pl / 2 + 18, '{pw}'],
              ['dh', -v.gl / 2, v.gw / 2, v.gl / 2, v.gw / 2, v.pw / 2 + 8, '{gl}'],
              ['dv', -v.gl / 2, -v.gw / 2, -v.gl / 2, v.gw / 2, -v.pl / 2 - 10, '{gw}'],
              ['dh', v.gl / 2 - v.gs, 0, v.gl / 2, 0, 0, '{gs}'],
              ['dr', v.gl / 2 - v.gr, v.gw / 2 - v.gr, v.gr, 45, 'R{gr}'],
              ['cp', -v.pl / 2 - 6, 0, v.pl / 2 + 6, 0, 'A', 90],
            ],
          },
          {
            name: 'SECTION A-A',
            items: [
              ['hatch', [-v.pl / 2, 0, v.pl / 2, 0, v.pl / 2, v.pt, v.gl / 2, v.pt, v.gl / 2, v.pt - v.gd, v.gl / 2 - v.gs, v.pt - v.gd, v.gl / 2 - v.gs, v.pt, -v.gl / 2 + v.gs, v.pt, -v.gl / 2 + v.gs, v.pt - v.gd, -v.gl / 2, v.pt - v.gd, -v.gl / 2, v.pt, -v.pl / 2, v.pt]],
              ...[v.gl / 2 - v.gs, -v.gl / 2].map((x) => ['hatch', [x, v.pt - v.gd, x + v.gs, v.pt - v.gd, x + v.gs, v.pt + v.proud, x, v.pt + v.proud], 135] as DrawingItem),
              ['dv', v.pl / 2, 0, v.pl / 2, v.pt, v.pl / 2 + 20, '{pt}'],
              // groove depth inside, overall thickness outside, so neither one's extension lines cross the other's label
              ['dv', v.gl / 2, v.pt - v.gd, v.gl / 2, v.pt, v.pl / 2 + 8, '{gd}'],
              ['dv', v.gl / 2 - v.gs, v.pt, v.gl / 2 - v.gs, v.pt + v.proud, v.gl / 2 - v.gs - 10, '{proud}'],
            ],
          },
        ],
      },
      checks: [check(v.gd < v.pt - 2, 'Leave 2 mm under the groove.'), check((v.pl - v.gl) / 2 >= 6, 'Groove must be 6 mm inside the edge.'), check(v.gr > v.gs, 'Inner groove corners stay rounded.')],
      related: ['split-enclosure'],
    }),
  );
}

/* P48 ─ Move, Copy and Scale a Wheel */
{
  const d = dims({
    wd: L(40, 'Wheel diameter'),
    wt: L(10, 'Wheel thickness'),
    hd: L(14, 'Hub diameter'),
    hl: L(16, 'Hub length'),
    ad: L(5, 'Axle hole diameter'),
    dx: L(60, 'Copy offset along X'),
  });
  const v = d.v;
  const wheel = circleArea(v.wd) * v.wt + circleArea(v.hd) * (v.hl - v.wt) - circleArea(v.ad) * v.hl;
  P.push(
    project({
      slug: 'transform-wheels',
      title: 'Move, Copy and Scale a Wheel',
      module: 'multi-body-modeling',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 25,
      summary: 'Transform parts instead of remodeling them: translate, copy, rotate and scale.',
      brief:
        'Parts often arrive in the wrong place: imported, derived or modeled on a convenient plane. Transform moves, rotates, copies and scales whole parts. It is also the quickest way to make a scale model of an existing part.',
      skills: { introduces: ['transform'], practices: ['multi-part', 'revolve', 'verification'] },
      prerequisites: ['gasket-lid'],
      learningObjectives: ['Translate and rotate parts.', 'Copy a part with Transform.', 'Scale a part uniformly and predict its volume.'],
      engineeringObjectives: ['A 1.5× scale copy must have exactly 1.5³ times the volume.'],
      onshapeConcepts: ['Transform (Translate by XYZ, Rotate, Scale uniformly)', 'Copy part', 'Measure'],
      requirements: ['Wheel Ø{{dim:wd}} × {{dim:wt}}, hub Ø{{dim:hd}} × {{dim:hl}} (centered), Ø{{dim:ad}} axle hole.', 'Standing upright (axle horizontal).', 'A copy {{dim:dx}} along X, and a 1.5× scaled copy.'],
      dimensions: d.list,
      constraints: ['The wheel is modeled once.'],
      steps: steps(
        ['Model flat', 'Sketch on **Top**: Ø{{dim:wd}} circle, extrude Symmetric {{dim:wt}}; hub Ø{{dim:hd}} Symmetric {{dim:hl}} (Add); axle hole Ø{{dim:ad}} Through all.'],
        ['Stand it up', '**Transform** → **Rotate**: axis = the X axis (select the Right plane normal or a mate connector), 90°. The axle is now horizontal. {{skill:transform}}'],
        ['Copy', '**Transform** → **Translate by XYZ**: X = {{dim:dx}}, **Copy part** checked.'],
        ['Scale', '**Transform** → **Scale uniformly**: scale 1.5 about the origin, Copy part checked. Measure the new wheel diameter: 60.'],
        ['Verify', 'Read the volume of the original and of the scaled copy, and measure the distance between the two same-size wheels\' axes.'],
      ),
      hints: [
        'Transform acts on whole parts; the part keeps its shape and history.',
        'Rotate first, then copy and scale, each with its own Transform feature.',
        'Transform: Rotate 90° about X; Translate by XYZ with Copy part; Scale uniformly 1.5 with Copy part.',
        'Volume scales with the cube of the factor: 1.5³ = 3.375.',
      ],
      commonMistakes: mistakes(['Scaling by typing new dimensions.', 'Scale uniformly does it in one step and keeps the original.'], ['Copy part unchecked.', 'The original moves instead of being copied.']),
      checklist: checklist(['Three wheels: original, copy, scaled copy.', 'Axles horizontal.'], ['Scaled volume verified.']),
      evidence: [
        volumeEvidence(wheel, { required: true, help: 'Select the original wheel only.' }),
        volume('scaled', 'Scaled copy volume', wheel * 1.5 ** 3, 'Select only the 1.5× wheel.'),
        lengthEvidence('spacing', 'Axis-to-axis distance, original to copy', { expected: v.dx, absTol: 0.01 }, 'Measure between the two axle hole faces of the same-size wheels.'),
      ],
      extensions: ['Use Transform by mate connectors to place the wheel on an axle part defined by its own mate connector.'],
      solution: 'The wheel is modeled flat, rotated 90° about X, copied {{dim:dx}} along X, and copied again with Scale uniformly 1.5. The scaled copy has 1.5³ = 3.375 times the volume.',
      drawing: {
        views: [
          { name: 'RIGHT', items: [['c', 0, 0, v.wd / 2], ['c', 0, 0, v.hd / 2], ['c', 0, 0, v.ad / 2], ['dd', 0, 0, v.wd / 2, 40, 'Ø{wd}'], ['dd', 0, 0, v.ad / 2, 220, 'Ø{ad}']] },
          { name: 'FRONT', items: [['r', -v.wt / 2, -v.wd / 2, v.wt, v.wd], ['r', -v.hl / 2, -v.hd / 2, v.hl, v.hd], ['cl', -v.hl / 2 - 4, 0, v.hl / 2 + 4, 0], ['dh', -v.wt / 2, -v.wd / 2, v.wt / 2, -v.wd / 2, -v.wd / 2 - 8, '{wt}'], ['dh', -v.hl / 2, v.hd / 2, v.hl / 2, v.hd / 2, v.wd / 2 + 8, '{hl}'], ['dv', v.hl / 2, -v.hd / 2, v.hl / 2, v.hd / 2, v.hl / 2 + 8, 'Ø{hd}']] },
        ],
      },
      checks: [check(v.hd > v.ad + 4, 'Hub must surround the axle with 2 mm of wall.'), check(v.dx > v.hl * 1.5, 'Copies must not overlap.')],
      related: ['derived-hinge'],
    }),
  );
}

/* P49 ─ Hinge Leaf Built Around a Derived Pin */
{
  const d = dims({
    lw: L(50, 'Leaf length (along the hinge axis)'),
    lh: L(40, 'Leaf width'),
    lt: L(3, 'Leaf thickness'),
    kd: L(8, 'Knuckle diameter'),
    pd: L(4, 'Pin diameter'),
    cl: L(0.15, 'Radial clearance'),
    hd: L(4.3, 'Knuckle hole diameter (pin + 2 × clearance)'),
  });
  const v = d.v;
  const R = v.kd / 2;
  // where the leaf faces meet the knuckle, for the drawing
  const xj = Math.sqrt(R * R - (v.lt / 2) ** 2);
  const phi = (Math.asin(v.lt / 2 / R) * 180) / Math.PI;
  const overlap = simpson((z) => Math.sqrt(R * R - z * z), -v.lt / 2, v.lt / 2);
  const leaf = (v.lt * v.lh + PI * R * R - overlap - circleArea(v.hd)) * v.lw;
  P.push(
    project({
      slug: 'derived-hinge',
      title: 'Hinge Leaf Built Around a Derived Pin',
      module: 'multi-body-modeling',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'Bring a part from another Part Studio into this one, and size a hole from it.',
      brief:
        'A standard part, like a hinge pin, lives in its own Part Studio. Other parts that fit it should reference it, not a copy of its numbers. Derived inserts the pin here, linked to its source, so the hole around it can be projected and offset for clearance.',
      skills: { introduces: ['derived'], practices: ['use-project', 'sketch-editing', 'multi-part'] },
      prerequisites: ['transform-wheels'],
      learningObjectives: ['Insert a part from another Part Studio with Derived.', 'Build geometry from a derived part.', 'Add a fit clearance with Offset.'],
      engineeringObjectives: ['Give the pin {{dim:cl}} of radial clearance so the hinge turns freely.'],
      onshapeConcepts: ['Part Studio tabs', 'Derived', 'Use', 'Offset', 'Extrude (Remove)'],
      requirements: [
        'Part Studio "Pin": Ø{{dim:pd}} × {{dim:lw}} pin.',
        'Part Studio "Leaf": {{dim:lw}} × {{dim:lh}} × {{dim:lt}} leaf with a Ø{{dim:kd}} knuckle along one long edge, centered on the leaf thickness.',
        'Knuckle hole Ø{{dim:hd}}: projected from the derived pin and offset {{dim:cl}}.',
      ],
      dimensions: d.list,
      constraints: ['The pin is not redrawn in the Leaf Part Studio.'],
      steps: steps(
        ['Pin', 'Rename "Part Studio 1" to "Pin". Sketch on **Right**: Ø{{dim:pd}} circle on the origin; extrude {{dim:lw}}. Name the part "Pin".'],
        ['Second Part Studio', 'Tab bar **+** → **Create Part Studio**; name it "Leaf".'],
        ['Derived', '**Derived**: choose the Pin Part Studio and the Pin part. It appears here, in the same place, linked to its source. {{skill:derived}}'],
        ['Leaf and knuckle', 'Sketch on **Right** (the pin\'s end plane): the leaf section ({{dim:lh}} × {{dim:lt}}, centered on the pin axis vertically, starting at the axis) and a Ø{{dim:kd}} circle concentric with the pin. Extrude **New** {{dim:lw}}.'],
        ['Hole from the pin', 'Sketch on the knuckle end face: **Use** the pin\'s circular edge, **Offset** it {{dim:cl}} outward and turn the projected circle into construction. Extrude Remove the Ø{{dim:hd}} region Through all.'],
        ['Verify', 'Hide the derived pin and read the leaf\'s volume.'],
      ),
      hints: [
        'Fit geometry should come from the part it fits.',
        'Derive the pin, project its edge, offset by the clearance, cut.',
        'Derived (Pin) → leaf/knuckle sketch → Use + Offset {{dim:cl}} → Extrude Remove.',
        'If the leaf and knuckle end up as two parts, the knuckle circle and leaf rectangle were extruded separately; select both regions in one Extrude.',
      ],
      commonMistakes: mistakes(['Typing Ø4.3 without referencing the pin.', 'If the pin size changes, the hole will not follow.'], ['Offset applied inward.', 'The hole would be smaller than the pin.']),
      checklist: checklist(['Two Part Studios.', 'Pin present in Leaf via Derived.', 'Hole built from Use + Offset.'], ['Leaf volume verified.']),
      evidence: [volumeEvidence(leaf, { required: true, help: 'Leaf only. The section is the rectangle plus the knuckle circle minus their overlap, minus the hole.' })],
      extensions: ['Change the pin to Ø5 in its own Part Studio and watch the leaf hole update after the Derived feature refreshes.'],
      solution: 'The pin lives in its own Part Studio. In "Leaf", Derived brings it in; the leaf section and Ø{{dim:kd}} knuckle are extruded together; the hole sketch projects the pin edge and offsets it {{dim:cl}}, giving Ø{{dim:hd}}.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [xj, -v.lt / 2, v.lh, -v.lt / 2, v.lh, v.lt / 2, xj, v.lt / 2], false],
              ['a', 0, 0, R, phi, 360 - phi],
              ['c', 0, 0, v.hd / 2],
              ['c', 0, 0, v.pd / 2, 't'],
              ['dh', 0, v.lt / 2, v.lh, v.lt / 2, v.lt / 2 + 10, '{lh}'],
              ['dv', v.lh, -v.lt / 2, v.lh, v.lt / 2, v.lh + 6, '{lt}'],
              ['dd', 0, 0, R, 130, 'Ø{kd}'],
              ['dd', 0, 0, v.hd / 2, 230, 'Ø{hd}'],
            ],
          },
          { name: 'TOP', items: [['r', -R, 0, R + v.lh, v.lw], ['l', xj, 0, xj, v.lw], ['l', -v.hd / 2, 0, -v.hd / 2, v.lw, 'h'], ['l', v.hd / 2, 0, v.hd / 2, v.lw, 'h'], ['cl', 0, -3, 0, v.lw + 3], ['dv', v.lh, 0, v.lh, v.lw, v.lh + 8, '{lw}']] },
        ],
      },
      checks: [check(Math.abs(v.pd + 2 * v.cl - v.hd) < 1e-9, 'Hole = pin + 2 × clearance.'), check(v.kd - v.hd >= 3, 'Knuckle wall at least 1.5 mm.')],
      related: ['transform-wheels'],
    }),
  );
}

/* P50 ─ Motor Plate with Mate Connectors */
{
  const d = dims({
    s: L(60, 'Plate size (square)'),
    t: L(5, 'Plate thickness'),
    pilot: L(22.5, 'Pilot hole (NEMA 17 boss Ø22 + clearance)'),
    hs: L(31, 'NEMA 17 hole spacing'),
    hd: L(3.4, 'M3 clearance hole'),
  });
  const v = d.v;
  const vol = v.s * v.s * v.t - circleArea(v.pilot) * v.t - 4 * circleArea(v.hd) * v.t;
  const h = v.hs / 2;
  P.push(
    project({
      slug: 'motor-plate-connectors',
      title: 'Motor Plate with Mate Connectors',
      module: 'multi-body-modeling',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 25,
      summary: 'A NEMA 17 mounting plate that carries its own attachment points for assemblies.',
      brief:
        'When this plate goes into an assembly, the motor must land on the pilot hole and the plate on its mounting face. Explicit mate connectors placed in the Part Studio mark those locations once, so every assembly that uses the plate mates to the same, intended points.',
      skills: { introduces: ['mate-connectors'], practices: ['hole', 'circular-pattern', 'extrude'] },
      prerequisites: ['derived-hinge'],
      learningObjectives: ['Create explicit mate connectors on a part.', 'Orient a connector\'s Z axis deliberately.', 'Model a standard motor interface.'],
      engineeringObjectives: ['Match the NEMA 17 interface: Ø22 pilot, four M3 on a {{dim:hs}} square.'],
      onshapeConcepts: ['Mate connector (feature)', 'Hole', 'Linear pattern', 'Mass properties'],
      requirements: ['Plate {{dim:s}} × {{dim:s}} × {{dim:t}}.', 'Centered Ø{{dim:pilot}} pilot hole; four Ø{{dim:hd}} holes on a {{dim:hs}} square.', 'Mate connector "Motor" at the pilot center on the front face, Z out of the face; "Mount" at the center of the bottom edge face.'],
      dimensions: d.list,
      constraints: ['Connectors are created with the Mate connector feature, not inferred later.'],
      steps: steps(
        ['Plate', 'Sketch on **Front**: center point rectangle {{dim:s}} × {{dim:s}}; extrude {{dim:t}}.'],
        ['Holes', 'Pilot Ø{{dim:pilot}} Through; one Ø{{dim:hd}} hole at ({{dim:hs}}/2, {{dim:hs}}/2) patterned to the four corners of the {{dim:hs}} square.'],
        ['Motor connector', '**Mate connector** feature: origin = the pilot hole edge on the front face (it snaps to the center). Check that its Z axis points out of the face. Rename it "Motor". {{skill:mate-connectors}}'],
        ['Mount connector', 'Another **Mate connector** at the center of the bottom face, named "Mount".'],
        ['Verify', 'Read the volume. Count the mate connectors in the feature list.'],
      ),
      hints: [
        'A mate connector is a coordinate system attached to a part: where things attach and which way they face.',
        'Put connectors where other parts will attach, and name them for what attaches there.',
        'Mate connector feature → origin on the pilot edge (center) → rename; repeat on the bottom face.',
        'If the Z axis points into the plate, use the flip option in the connector dialog.',
      ],
      commonMistakes: mistakes(['Relying on inferred connectors in the assembly.', 'Explicit connectors keep the intent with the part.'], ['Connector at a hole edge point instead of its center.', 'Hover the edge and pick the center inference.']),
      checklist: checklist(['Two named mate connectors.', 'Motor connector Z out of the face.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true }), countEvidence('connectors', 'Explicit mate connectors on the part', { expected: 2 }, 'Count Mate connector features in the feature list.')],
      extensions: ['Add a third connector on one M3 hole that an assembly can use to align a screw.'],
      solution: 'A {{dim:s}} × {{dim:s}} × {{dim:t}} plate with the NEMA 17 pattern (Ø{{dim:pilot}} pilot, 4 × Ø{{dim:hd}} on {{dim:hs}}) and two explicit, named mate connectors: "Motor" at the pilot center with Z outward, "Mount" at the bottom face center.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.s / 2, -v.s / 2, v.s, v.s],
              ['c', 0, 0, v.pilot / 2],
              ...([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sy]) => ['c', sx * h, sy * h, v.hd / 2] as DrawingItem),
              ['cm', 0, 0, 6],
              ['dh', -v.s / 2, -v.s / 2, v.s / 2, -v.s / 2, -v.s / 2 - 10, '{s}'],
              ['dh', -h, h, h, h, v.s / 2 + 8, '{hs}'],
              ['dv', h, -h, h, h, v.s / 2 + 8, '{hs}'],
              ['dd', 0, 0, v.pilot / 2, 200, 'Ø{pilot} THRU'],
              ['dd', h, h, v.hd / 2, 45, '4X Ø{hd} THRU'],
            ],
          },
          { name: 'RIGHT', items: [['r', 0, -v.s / 2, v.t, v.s], ['dh', 0, -v.s / 2, v.t, -v.s / 2, -v.s / 2 - 8, '{t}']] },
        ],
      },
      checks: [check(h + v.hd / 2 < v.s / 2 - 5, 'Mounting holes need 5 mm to the edge.'), check(v.pilot > 22, 'Pilot must clear the 22 mm boss.')],
      related: ['nema17-bracket'],
    }),
  );
}

/* ═══════════════════════════ 2.4 Mechanical Components ═══════════════════════════ */

/* P51 ─ Stepped Shaft with Keyway */
{
  const d = dims({
    d1: L(12, 'Bearing seat diameter'),
    l1: L(20, 'Bearing seat length'),
    d2: L(16, 'Body diameter'),
    l2: L(60, 'Body length'),
    d3: L(12, 'Pulley seat diameter'),
    l3: L(25, 'Pulley seat length'),
    c: L(0.5, 'End chamfers, 45°'),
    kw: L(4, 'Keyway width (DIN 6885, 4 × 4 key)'),
    kd: L(2.5, 'Keyway depth in the shaft'),
    kl: L(18, 'Keyway length'),
    kx: L(3, 'Keyway start from the shaft end'),
  });
  const v = d.v;
  // section A-A: the shaft circle with the keyway cut from the top, for hatching
  const keySection = (() => {
    const r = v.d3 / 2;
    const yk = Math.sqrt(r * r - (v.kw / 2) ** 2);
    const ts = (Math.atan2(yk, v.kw / 2) * 180) / Math.PI;
    return [...arcPts(0, 0, r, ts, -180 - ts, 48), -v.kw / 2, r - v.kd, v.kw / 2, r - v.kd];
  })();
  const R = v.d3 / 2;
  const a = v.kw / 2;
  const floorZ = R - v.kd;
  const section = simpson((y) => Math.sqrt(R * R - y * y) - floorZ, -a, a);
  const ends = simpson((y) => 2 * Math.sqrt(a * a - y * y) * (Math.sqrt(R * R - y * y) - floorZ), -a, a);
  const key = (v.kl - v.kw) * section + ends;
  const vol = circleArea(v.d1) * v.l1 + circleArea(v.d2) * v.l2 + circleArea(v.d3) * v.l3 - outerChamferVolume(v.d1 / 2, v.c) - outerChamferVolume(v.d3 / 2, v.c) - key;
  const x1 = v.l1;
  const x2 = v.l1 + v.l2;
  const x3 = v.l1 + v.l2 + v.l3;
  P.push(
    project({
      slug: 'stepped-shaft',
      title: 'Stepped Shaft with Keyway',
      module: 'mechanical-components',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 40,
      summary: 'A revolved drive shaft with bearing and pulley seats and a standard keyway.',
      brief:
        'Shafts are revolved profiles with steps where bearings, pulleys and gears sit. Torque passes through a key, so the pulley seat gets a keyway sized to a standard key. The keyway is cut from a plane tangent to the shaft, which is how it is dimensioned on a drawing.',
      skills: { practices: ['revolve', 'chamfer', 'extrude-remove', 'slots-polygons', 'planes'] },
      prerequisites: ['motor-plate-connectors', 'v-belt-pulley'],
      learningObjectives: ['Revolve a stepped shaft profile.', 'Cut a keyway from a tangent plane.', 'Relate standard key sizes to shaft diameters.'],
      engineeringObjectives: ['Size the keyway for a DIN 6885 4 × 4 key on a Ø{{dim:d3}} seat.'],
      onshapeConcepts: ['Revolve', 'Chamfer', 'Plane (Offset)', 'Slot', 'Extrude (Remove)'],
      requirements: [
        'Steps: Ø{{dim:d1}} × {{dim:l1}}, Ø{{dim:d2}} × {{dim:l2}}, Ø{{dim:d3}} × {{dim:l3}}.',
        '{{dim:c}} × 45° chamfers on both shaft ends.',
        'Keyway on the Ø{{dim:d3}} seat: {{dim:kw}} wide, {{dim:kd}} deep, {{dim:kl}} long with round ends, starting {{dim:kx}} from the end.',
      ],
      dimensions: d.list,
      constraints: ['One Revolve for the whole shaft.'],
      steps: steps(
        ['Profile', 'Sketch on **Front** the upper half of the shaft: steps along the X axis from the origin, radii {{dim:d1}}/2, {{dim:d2}}/2, {{dim:d3}}/2, lengths {{dim:l1}}, {{dim:l2}}, {{dim:l3}}. Close the profile along the axis.'],
        ['Revolve', '**Revolve** about the X-axis line, Full.'],
        ['Chamfers', '**Chamfer** both end edges {{dim:c}}.'],
        ['Tangent plane', '**Plane** → Offset from **Top** by {{dim:d3}}/2: it touches the top of the Ø{{dim:d3}} seat.'],
        ['Keyway', 'Sketch on that plane: a **Slot** {{dim:kw}} wide, {{dim:kl}} long overall, centered on the shaft axis, starting {{dim:kx}} from the shaft end. Extrude Remove Blind {{dim:kd}} into the shaft.'],
        ['Verify', 'Read the volume.'],
      ),
      hints: [
        'A shaft is a revolved outline; features that are not round (keyways, flats) come after.',
        'Revolve the stepped half-profile, chamfer, then cut the keyway from a plane tangent to the seat.',
        'Revolve, Chamfer, Plane offset {{dim:d3}}/2 from Top, Slot sketch, Extrude Remove {{dim:kd}}.',
        'Keyway depth is measured from the top of the shaft, so the tangent plane makes the dimension exact.',
      ],
      commonMistakes: mistakes(['Keyway sketched on the Top plane through the axis.', 'Depth would then be measured from the axis; use a tangent plane.'], ['Square-ended keyway.', 'An end mill leaves round ends: use the Slot tool.']),
      checklist: checklist(['Single Revolve.', 'Keyway on the Ø{{dim:d3}} seat.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true })],
      extensions: ['Add a retaining-ring groove on the bearing seat: 1.1 wide, Ø11.5, 1.5 from the step.'],
      solution: 'One revolved profile with three steps, {{dim:c}} chamfers at both ends, and a {{dim:kw}}-wide slot cut {{dim:kd}} deep from a plane tangent to the Ø{{dim:d3}} seat. The keyway volume is the slot footprint times the height of material above the floor, which varies across the width because the shaft is round.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [0, -v.d1 / 2 + v.c, v.c, -v.d1 / 2, x1, -v.d1 / 2, x1, -v.d2 / 2, x2, -v.d2 / 2, x2, -v.d3 / 2, x3 - v.c, -v.d3 / 2, x3, -v.d3 / 2 + v.c, x3, v.d3 / 2 - v.c, x3 - v.c, v.d3 / 2, x2, v.d3 / 2, x2, v.d2 / 2, x1, v.d2 / 2, x1, v.d1 / 2, v.c, v.d1 / 2, 0, v.d1 / 2 - v.c], true],
              ['r', x3 - v.kx - v.kl, v.d3 / 2 - v.kd, v.kl, v.kd, 'h'],
              ['cl', -4, 0, x3 + 4, 0],
              ['dh', 0, -v.d1 / 2, x1, -v.d1 / 2, -v.d2 / 2 - 8, '{l1}'],
              ['dh', x1, -v.d2 / 2, x2, -v.d2 / 2, -v.d2 / 2 - 8, '{l2}'],
              ['dh', x2, -v.d3 / 2, x3, -v.d3 / 2, -v.d2 / 2 - 8, '{l3}'],
              ['dv', x1 + 6, -v.d2 / 2, x1 + 6, v.d2 / 2, x1 + 10, 'Ø{d2}'],
              ['dv', 4, -v.d1 / 2, 4, v.d1 / 2, 8, 'Ø{d1}'],
              ['dv', x3 - 12, -v.d3 / 2, x3 - 12, v.d3 / 2, x3 + 8, 'Ø{d3}'],
              ['dh', x3 - v.kx - v.kl, v.d3 / 2, x3 - v.kx, v.d3 / 2, v.d2 / 2 + 8, '{kl}'],
              ['dh', x3 - v.kx, v.d3 / 2, x3, v.d3 / 2, v.d2 / 2 + 16, '{kx}'],
              ['cp', x3 - v.kx - v.kl / 2, -v.d3 / 2 - 5, x3 - v.kx - v.kl / 2, v.d3 / 2 + 5, 'A', 180],
            ],
          },
          {
            name: 'SECTION A-A',
            items: [['hatch', keySection], ['cl', -v.d3 / 2 - 3, 0, v.d3 / 2 + 3, 0], ['cl', 0, -v.d3 / 2 - 3, 0, v.d3 / 2 + 3], ['dh', -v.kw / 2, v.d3 / 2, v.kw / 2, v.d3 / 2, v.d3 / 2 + 6, '{kw}'], ['dv', v.kw / 2, v.d3 / 2 - v.kd, v.kw / 2, v.d3 / 2, v.d3 / 2 + 6, '{kd}']],
          },
        ],
      },
      checks: [check(v.kx + v.kl <= v.l3 - 2, 'Keyway must stay on the pulley seat.'), check(v.d2 > v.d1 && v.d2 > v.d3, 'Body must be the largest step (shoulders for bearing and pulley).')],
      related: ['shaft-coupler'],
    }),
  );
}

/* P52 ─ Rigid Shaft Coupler */
{
  const d = dims({
    D: L(20, 'Outside diameter'),
    Lc: L(25, 'Length'),
    b1: L(5, 'Motor-side bore (NEMA 17 shaft)'),
    b2: L(8, 'Lead-screw-side bore'),
  });
  const v = d.v;
  const half = v.Lc / 2;
  const vol = circleArea(v.D) * v.Lc - circleArea(v.b1) * half - circleArea(v.b2) * half;
  P.push(
    project({
      slug: 'shaft-coupler',
      title: 'Rigid Shaft Coupler, 5 to 8 mm',
      module: 'mechanical-components',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 30,
      summary: 'Two bores of different size in one body, clamped by tapped set-screw holes.',
      brief:
        'A stepper motor with a 5 mm shaft driving an 8 mm lead screw needs a coupler. It is a cylinder with a bore from each end and radial set screws. Tapped holes carry cosmetic threads, and measuring the body before the holes shows what the Hole feature adds.',
      skills: { practices: ['hole', 'threads', 'extrude', 'extrude-remove'] },
      prerequisites: ['stepped-shaft'],
      learningObjectives: ['Place radial tapped holes.', 'Model coaxial bores from both ends.', 'Measure the model before a feature with the rollback bar.'],
      engineeringObjectives: ['Keep both bores coaxial so the shafts do not wobble.'],
      onshapeConcepts: ['Extrude (Remove)', 'Hole (Tapped, Up to next)', 'Rollback bar'],
      requirements: ['Ø{{dim:D}} × {{dim:Lc}} body.', 'Ø{{dim:b1}} bore from one end and Ø{{dim:b2}} from the other, each half the length.', 'Two M3 tapped set-screw holes, one per half, at the middle of each half, into the bore.'],
      dimensions: d.list,
      constraints: ['Both bores on the same axis.'],
      steps: steps(
        ['Body', 'Sketch on **Top**: Ø{{dim:D}} circle; extrude {{dim:Lc}}.'],
        ['Bores', 'On the bottom face: Ø{{dim:b1}} circle, concentric; Extrude Remove {{dim:Lc}}/2. On the top face: Ø{{dim:b2}}, Extrude Remove {{dim:Lc}}/2.'],
        ['Verify the body', 'Read the volume now, before any holes.'],
        ['Set screws', 'A plane tangent to the side, or sketch points on the Front plane: **Hole** → Tapped, ISO M3 × 0.5, termination **Up to next**, at mid-height of each half, aimed at the axis. {{skill:threads}}'],
      ),
      hints: [
        'A coupler is a cylinder with a bore from each end; the set screws are radial holes.',
        'Cut each bore from its own end face, half the length deep.',
        'Extrude, two concentric Extrude Removes, then Hole (Tapped M3, Up to next) twice.',
        'Up to next stops each set-screw hole at the bore, which is exactly where a set screw ends.',
      ],
      commonMistakes: mistakes(['Set screws modeled as plain holes.', 'Tapped holes carry the thread callout for drawings.'], ['Bores not concentric.', 'Sketch each on the end face with a Concentric constraint.']),
      checklist: checklist(['Two coaxial bores.', 'Two tapped M3 holes.'], ['Body volume read before the holes.']),
      evidence: [volumeEvidence(vol, { required: true, help: 'Before the tapped holes (or with the rollback bar above them).' })],
      extensions: ['Replace one set screw with a clamp: a radial slit and a tangential M3 screw.'],
      solution: 'A Ø{{dim:D}} × {{dim:Lc}} cylinder with a Ø{{dim:b1}} bore from one end and Ø{{dim:b2}} from the other, each {{dim:Lc}}/2 deep, plus two M3 tapped holes, Up to next, one per half.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.D / 2, 0, v.D, v.Lc],
              ['r', -v.b1 / 2, 0, v.b1, half, 'h'],
              ['r', -v.b2 / 2, half, v.b2, half, 'h'],
              ['cl', 0, -3, 0, v.Lc + 3],
              ['dh', -v.D / 2, 0, v.D / 2, 0, -8, 'Ø{D}'],
              ['dv', v.D / 2, 0, v.D / 2, v.Lc, v.D / 2 + 8, '{Lc}'],
              ['dh', -v.b1 / 2, half / 2, v.b1 / 2, half / 2, -v.D / 2 - 6, 'Ø{b1}'],
              ['dh', -v.b2 / 2, 1.5 * half, v.b2 / 2, 1.5 * half, v.Lc + 8, 'Ø{b2}'],
              ...[half / 2, 1.5 * half].flatMap((z) => [['c', 0, z, 1.25], ['c', 0, z, 1.5, 'h']] as DrawingItem[]),
              ['ld', 1.25 * 0.707, half / 2 - 1.25 * 0.707, v.D / 2 + 8, half / 2 - 6, '2X M3 SET SCREW'],
            ],
          },
        ],
      },
      checks: [check(v.D - v.b2 >= 8, 'Wall at the larger bore at least 4 mm for M3 threads.')],
      related: ['stepped-shaft', 'nema17-bracket'],
    }),
  );
}

/* P53 ─ NEMA 17 Motor Bracket */
{
  const d = dims({
    W: L(60, 'Bracket width'),
    bd: L(50, 'Base depth'),
    t: L(5, 'Thickness'),
    H: L(65, 'Upright height'),
    zc: L(35, 'Motor axis height'),
    pilot: L(22.5, 'Pilot hole'),
    hs: L(31, 'NEMA 17 hole spacing'),
    hd: L(3.4, 'M3 clearance'),
    sx: L(30, 'Base slots from the back of the upright'),
    sy: L(20, 'Base slots off the centerline'),
    sw: L(4.5, 'Slot width (M4 clearance)'),
    sc: L(10, 'Slot length, center to center'),
  });
  const v = d.v;
  const vol = (v.bd * v.t + v.t * (v.H - v.t)) * v.W - circleArea(v.pilot) * v.t - 4 * circleArea(v.hd) * v.t - 2 * slotArea(v.sc, v.sw) * v.t;
  const h = v.hs / 2;
  P.push(
    project({
      slug: 'nema17-bracket',
      title: 'NEMA 17 Motor Bracket',
      module: 'mechanical-components',
      type: 'part',
      independence: 'partial',
      difficulty: 6,
      minutes: 50,
      summary: 'An L-bracket with a standard motor face, adjustable slots and connectors for assembly.',
      brief:
        'Belt drives need adjustment, so the bracket mounts with slots instead of holes. The motor face repeats the NEMA 17 pattern from the motor plate project; this time you decide the feature order yourself from milestones.',
      skills: { practices: ['mate-connectors', 'hole', 'slots-polygons', 'extrude', 'extrude-remove'], applies: ['sketch-dimensions'] },
      prerequisites: ['shaft-coupler'],
      learningObjectives: ['Plan features from milestones.', 'Use slots for adjustability.', 'Place connectors for later assemblies.'],
      engineeringObjectives: ['Keep the motor body ({{dim:hs}} hole square, 42.3 mm frame) clear of the base.'],
      onshapeConcepts: ['Extrude', 'Hole', 'Slot', 'Mate connector'],
      requirements: [
        'L-bracket {{dim:W}} wide: base {{dim:bd}} deep, upright {{dim:H}} tall, both {{dim:t}}.',
        'Motor axis {{dim:zc}} above the base underside: Ø{{dim:pilot}} pilot, four Ø{{dim:hd}} on {{dim:hs}}.',
        'Two base slots {{dim:sw}} wide, {{dim:sc}} center to center (along the depth), centered {{dim:sx}} from the back of the upright and ±{{dim:sy}} off center.',
        'Mate connectors "Motor" (pilot center) and "Mount" (base underside center).',
      ],
      dimensions: d.list,
      constraints: ['Motor frame (42.3 mm square) must clear the base top.'],
      steps: steps(
        ['Milestone 1: the L', 'One L-profile sketch on the Front plane, extruded Symmetric {{dim:W}}.'],
        ['Milestone 2: motor face', 'Pilot and four holes on the upright, centered {{dim:zc}} up.'],
        ['Milestone 3: slots', 'Two slots in the base, Through.'],
        ['Milestone 4: connectors and check', 'Two named mate connectors; volume verified.'],
      ),
      hints: [
        'Adjustable mounts use slots; fixed mounts use holes.',
        'One L extrude, then the upright pattern, then the base slots, then connectors.',
        'Pilot + 4 holes on the upright; Slot tool in the base sketch; Mate connectors last.',
        'The motor frame is 42.3 mm square: its lower edge sits at {{dim:zc}} − 21.15 = 13.85 mm, above the {{dim:t}} base.',
      ],
      commonMistakes: mistakes(['Slots oriented across the belt direction.', 'Slots run along the base depth so the motor can slide to tension the belt.']),
      checklist: checklist(['Motor clears the base.', 'Slots allow {{dim:sc}} of travel.', 'Connectors named.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true }), countEvidence('connectors', 'Mate connectors on the part', { expected: 2 }, 'Count the Mate connector features.')],
      extensions: ['Add a triangular rib on each side of the upright and check how much volume it adds.'],
      solution: 'An L-profile extruded Symmetric {{dim:W}}; the NEMA 17 pattern centered {{dim:zc}} up on the upright; two {{dim:sw}} slots in the base along the depth; two named mate connectors.',
      drawing: {
        views: [
          { name: 'FRONT', items: [['p', [0, 0, v.bd, 0, v.bd, v.t, v.t, v.t, v.t, v.H, 0, v.H], true], ['cl', -3, v.zc, v.t + 3, v.zc], ['dh', 0, 0, v.bd, 0, -10, '{bd}'], ['dv', 0, 0, 0, v.H, -10, '{H}'], ['dv', v.t, 0, v.t, v.zc, v.bd * 0.6, '{zc}'], ['dh', 0, v.H, v.t, v.H, v.H + 8, '{t}'], ['dh', 0, 0, v.sx, 0, -20, '{sx}'], ['cl', v.sx, -3, v.sx, v.t + 3]] },
          {
            name: 'RIGHT (MOTOR FACE)',
            items: [
              ['r', -v.W / 2, 0, v.W, v.H],
              ['l', -v.W / 2, v.t, v.W / 2, v.t],
              ['c', 0, v.zc, v.pilot / 2],
              ...([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sy]) => ['c', sx * h, v.zc + sy * h, v.hd / 2] as DrawingItem),
              ['dh', -v.W / 2, 0, v.W / 2, 0, -8, '{W}'],
              ['dh', -h, v.zc + h, h, v.zc + h, v.H + 8, '{hs}'],
              ['dd', 0, v.zc, v.pilot / 2, 220, 'Ø{pilot} THRU'],
              ['dd', h, v.zc + h, v.hd / 2, 45, '4X Ø{hd} THRU'],
            ],
          },
          { name: 'TOP', items: [['r', 0, -v.W / 2, v.bd, v.W], ['l', v.t, -v.W / 2, v.t, v.W / 2], ['sl', v.sx - v.sc / 2, v.sy, v.sx + v.sc / 2, v.sy, v.sw / 2], ['sl', v.sx - v.sc / 2, -v.sy, v.sx + v.sc / 2, -v.sy, v.sw / 2], ['dv', v.bd, 0, v.bd, v.sy, v.bd + 8, '{sy}'], ['dh', v.sx - v.sc / 2, v.sy + 6, v.sx + v.sc / 2, v.sy + 6, v.W / 2 + 6, '{sc}']] },
        ],
      },
      checks: [check(v.zc - 21.15 > v.t + 2, 'Motor frame must clear the base by 2 mm.'), check(v.zc + 21.15 <= v.H, 'Motor frame must not overhang the upright.'), check(v.sx + v.sc / 2 + v.sw / 2 < v.bd - 3, 'Slots need 3 mm to the base edge.')],
      related: ['motor-plate-connectors', 'shaft-coupler'],
    }),
  );
}

/* P54 ─ Pillow Block for a 608 Bearing */
{
  const d = dims({
    wb: L(60, 'Base width'),
    hb: L(8, 'Base height'),
    wh: L(36, 'Housing width'),
    zc: L(22, 'Bearing axis height'),
    dep: L(14, 'Depth'),
    bo: L(22, 'Bearing seat Ø (608: 8 × 22 × 7)'),
    bw: L(7, 'Bearing seat depth'),
    sh: L(14, 'Shaft clearance hole'),
    mh: L(5.5, 'Mounting hole (M5 clearance)'),
    mx: L(24, 'Mounting holes from the center'),
  });
  const v = d.v;
  const profile = v.wb * v.hb + v.wh * (v.zc - v.hb) + (PI * (v.wh / 2) ** 2) / 2;
  const vol = profile * v.dep - circleArea(v.bo) * v.bw - circleArea(v.sh) * (v.dep - v.bw) - 2 * circleArea(v.mh) * v.hb;
  P.push(
    project({
      slug: 'pillow-block',
      title: 'Pillow Block for a 608 Bearing',
      module: 'mechanical-components',
      type: 'part',
      independence: 'partial',
      difficulty: 6,
      minutes: 45,
      summary: 'A bearing housing with a seat sized to a standard bearing and a shoulder to locate it.',
      brief:
        'A 608 bearing (8 mm bore, 22 mm outside, 7 mm wide) is everywhere, from skateboards to 3D printers. The housing gives it a seat, a shoulder to stop against, and a base with mounting holes. Fits (how tight the seat is) come in Level 4; here the seat is nominal.',
      skills: { practices: ['extrude', 'hole', 'extrude-remove', 'tangent'], applies: ['sketch-dimensions'] },
      prerequisites: ['nema17-bracket'],
      learningObjectives: ['Design around a standard component.', 'Use a counterbore-style seat with a shoulder.', 'Combine lines and a tangent arc in one profile.'],
      engineeringObjectives: ['Leave at least 7 mm of material around the bearing and 3 mm beyond the mounting holes.'],
      onshapeConcepts: ['Extrude', 'Extrude (Remove)', 'Hole'],
      requirements: [
        'Profile: base {{dim:wb}} × {{dim:hb}}; housing {{dim:wh}} wide with a semicircular top centered {{dim:zc}} up; depth {{dim:dep}}.',
        'Ø{{dim:bo}} bearing seat, {{dim:bw}} deep from the front; Ø{{dim:sh}} through the rest as a shoulder.',
        'Two Ø{{dim:mh}} vertical holes at ±{{dim:mx}}.',
      ],
      dimensions: d.list,
      constraints: ['The bearing seat and shaft hole are coaxial with the housing arc.'],
      steps: steps(
        ['Milestone 1: body', 'One profile sketch on Front: base rectangle plus housing with a semicircular top. Extrude {{dim:dep}}.'],
        ['Milestone 2: seat and shoulder', 'Ø{{dim:bo}} × {{dim:bw}} from the front face, Ø{{dim:sh}} through.'],
        ['Milestone 3: mounting', 'Two Ø{{dim:mh}} holes through the base.'],
      ),
      hints: [
        'The bearing is the starting point: seat diameter, seat depth, shaft clearance.',
        'Sketch the whole outline in one profile so housing and base are one extrude.',
        'Profile with a tangent arc on top; two concentric cuts from the front face; two holes.',
        'The shoulder hole must clear the bearing inner ring (about Ø12) but not the outer ring: Ø{{dim:sh}} does both.',
      ],
      commonMistakes: mistakes(['Seat cut through the whole depth.', 'The bearing then has nothing to stop against.']),
      checklist: checklist(['Seat {{dim:bw}} deep with a shoulder.', 'Mounting holes clear of the housing.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true })],
      extensions: ['Add a 0.5 × 45° lead-in chamfer on the seat so the bearing starts straight when pressed in.'],
      solution: 'One extruded profile (base plus housing with a semicircular top of radius {{dim:wh}}/2 centered {{dim:zc}} up), a Ø{{dim:bo}} × {{dim:bw}} seat, a Ø{{dim:sh}} shoulder hole through the rest, and two Ø{{dim:mh}} holes at ±{{dim:mx}}.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [-v.wb / 2, 0, v.wb / 2, 0, v.wb / 2, v.hb, v.wh / 2, v.hb, v.wh / 2, v.zc], false],
              ['a', 0, v.zc, v.wh / 2, 0, 180],
              ['p', [-v.wh / 2, v.zc, -v.wh / 2, v.hb, -v.wb / 2, v.hb, -v.wb / 2, 0], false],
              ['c', 0, v.zc, v.bo / 2],
              ['c', 0, v.zc, v.sh / 2],
              ['l', -v.mx - v.mh / 2, 0, -v.mx - v.mh / 2, v.hb, 'h'],
              ['l', -v.mx + v.mh / 2, 0, -v.mx + v.mh / 2, v.hb, 'h'],
              ['l', v.mx - v.mh / 2, 0, v.mx - v.mh / 2, v.hb, 'h'],
              ['l', v.mx + v.mh / 2, 0, v.mx + v.mh / 2, v.hb, 'h'],
              ['dh', -v.wb / 2, 0, v.wb / 2, 0, -20, '{wb}'],
              ['dv', v.wb / 2, 0, v.wb / 2, v.hb, v.wb / 2 + 8, '{hb}'],
              ['dv', -v.wh / 2, 0, -v.wh / 2, v.zc, -v.wb / 2 - 10, '{zc}'],
              ['dh', -v.wh / 2, v.zc, v.wh / 2, v.zc, v.zc + v.wh / 2 + 8, '{wh}'],
              ['dd', 0, v.zc, v.bo / 2, 30, 'Ø{bo}'],
              ['dd', 0, v.zc, v.sh / 2, 250, 'Ø{sh}'],
              ['dh', 0, 0, v.mx, 0, -10, '{mx}'],
            ],
          },
          { name: 'TOP', items: [['r', -v.wb / 2, 0, v.wb, v.dep], ['l', -v.wh / 2, 0, -v.wh / 2, v.dep], ['l', v.wh / 2, 0, v.wh / 2, v.dep], ['c', -v.mx, v.dep / 2, v.mh / 2], ['c', v.mx, v.dep / 2, v.mh / 2], ['dv', v.wb / 2, 0, v.wb / 2, v.dep, v.wb / 2 + 8, '{dep}'], ['dd', v.mx, v.dep / 2, v.mh / 2, 45, '2X Ø{mh} THRU']] },
        ],
      },
      checks: [check(v.wh / 2 - v.bo / 2 >= 7, 'At least 7 mm around the bearing.'), check(v.mx - v.mh / 2 > v.wh / 2 + 2, 'Mounting holes clear the housing.'), check(v.wb / 2 - v.mx - v.mh / 2 >= 3, '3 mm beyond the mounting holes.'), check(v.bw < v.dep, 'Seat shallower than the block.')],
      related: ['stepped-shaft'],
    }),
  );
}

/* P55 ─ Eccentric Cam */
{
  const d = dims({
    D: L(40, 'Cam diameter'),
    t: L(8, 'Cam thickness'),
    e: L(5, 'Eccentricity (bore offset)'),
    bd: L(8, 'Bore'),
    hd: L(16, 'Hub diameter'),
    hh: L(6, 'Hub height above the cam'),
  });
  const v = d.v;
  const vol = circleArea(v.D) * v.t + circleArea(v.hd) * v.hh - circleArea(v.bd) * (v.t + v.hh);
  P.push(
    project({
      slug: 'eccentric-cam',
      title: 'Eccentric Cam',
      module: 'mechanical-components',
      type: 'part',
      independence: 'partial',
      difficulty: 5,
      minutes: 30,
      summary: 'A disk turning off-center: the simplest way to turn rotation into a back-and-forth stroke.',
      brief:
        'An eccentric is a round disk on an offset shaft. As it turns, a follower resting on it moves up and down by twice the offset. The shaft and hub are the reference; the disk is placed relative to them, which is how the stroke becomes a design parameter.',
      skills: { practices: ['circles-arcs', 'extrude', 'hole', 'sketch-dimensions'] },
      prerequisites: ['pillow-block'],
      learningObjectives: ['Model relative to the rotation axis, not the disk center.', 'Relate eccentricity to stroke.'],
      engineeringObjectives: ['Produce a follower stroke of 2 × {{dim:e}}.'],
      onshapeConcepts: ['Extrude', 'Hole (tapped set screw)'],
      requirements: ['Ø{{dim:D}} × {{dim:t}} disk whose center is {{dim:e}} from the shaft axis.', 'Ø{{dim:hd}} hub {{dim:hh}} tall, coaxial with the shaft.', 'Ø{{dim:bd}} bore through disk and hub; M3 set screw in the hub.'],
      dimensions: d.list,
      constraints: ['The shaft axis is at the origin.'],
      steps: steps(
        ['Milestone 1: disk and hub', 'Disk sketch with its center {{dim:e}} from the origin; hub circle on the origin; extrude disk {{dim:t}}, hub {{dim:hh}} on top.'],
        ['Milestone 2: bore and set screw', 'Ø{{dim:bd}} through on the origin; tapped M3 into the hub.'],
      ),
      hints: [
        'The part rotates about the shaft, so the shaft is the origin.',
        'Offset the disk, keep the hub and bore on the origin.',
        'Disk circle dimensioned {{dim:e}} from the origin; hub circle and bore on the origin.',
        'The follower moves from {{dim:D}}/2 − {{dim:e}} to {{dim:D}}/2 + {{dim:e}} from the axis.',
      ],
      commonMistakes: mistakes(['Disk on the origin, bore offset.', 'Same shape, but the origin should be the rotation axis.']),
      checklist: checklist(['Rotation axis at the origin.'], ['Volume verified before the set-screw hole.']),
      evidence: [volumeEvidence(vol, { required: true, help: 'Before the tapped hole.' })],
      extensions: ['Replace the round disk with a spline profile for a dwell-rise-dwell motion.'],
      solution: 'A Ø{{dim:D}} disk whose center is {{dim:e}} from the origin, a Ø{{dim:hd}} × {{dim:hh}} hub and a Ø{{dim:bd}} bore on the origin, and an M3 set-screw hole in the hub. The stroke is 2 × {{dim:e}}.',
      drawing: {
        views: [
          { name: 'TOP', items: [['c', v.e, 0, v.D / 2], ['c', 0, 0, v.hd / 2], ['c', 0, 0, v.bd / 2], ['cm', 0, 0, 4], ['cm', v.e, 0, 4], ['dh', 0, 0, v.e, 0, -v.D / 2 - 8, '{e}'], ['dd', v.e, 0, v.D / 2, 40, 'Ø{D}'], ['dd', 0, 0, v.hd / 2, 135, 'Ø{hd}'], ['dd', 0, 0, v.bd / 2, 250, 'Ø{bd}']] },
          { name: 'FRONT', items: [['r', v.e - v.D / 2, 0, v.D, v.t], ['r', -v.hd / 2, v.t, v.hd, v.hh], ['l', -v.bd / 2, 0, -v.bd / 2, v.t + v.hh, 'h'], ['l', v.bd / 2, 0, v.bd / 2, v.t + v.hh, 'h'], ['dv', v.e + v.D / 2, 0, v.e + v.D / 2, v.t, v.e + v.D / 2 + 8, '{t}'], ['dv', v.hd / 2, v.t, v.hd / 2, v.t + v.hh, v.hd / 2 + 8, '{hh}']] },
        ],
      },
      checks: [check(v.D / 2 - v.e > v.hd / 2 + 2, 'Hub must sit fully on the disk face.'), check(v.hd - v.bd >= 6, 'Hub wall at least 3 mm for the set screw.')],
      related: ['stepped-shaft'],
    }),
  );
}

/* P56 ─ Enclosure Base with Screw Bosses */
{
  const d = dims({
    L: L(100, 'Length'),
    W: L(70, 'Width'),
    H: L(30, 'Height'),
    cr: L(5, 'Corner radius'),
    t: L(2, 'Wall and floor'),
    bd: L(7, 'Boss diameter'),
    bh: L(26, 'Boss height above the floor'),
    pd: L(2.5, 'Pilot hole (M3 self-tapping screw)'),
    pdep: L(20, 'Pilot depth'),
    bx: L(42, 'Boss centers from the center, X'),
    by: L(27, 'Boss centers from the center, Y'),
  });
  const v = d.v;
  // section A-A through two bosses: floor, side walls and bosses with their pilot holes, as one outline
  const bossSection = (() => {
    const top = v.t + v.bh;
    const boss = (x: number) => [x + v.bd / 2, v.t, x + v.bd / 2, top, x + v.pd / 2, top, x + v.pd / 2, top - v.pdep, x - v.pd / 2, top - v.pdep, x - v.pd / 2, top, x - v.bd / 2, top, x - v.bd / 2, v.t];
    return [-v.L / 2, 0, v.L / 2, 0, v.L / 2, v.H, v.L / 2 - v.t, v.H, v.L / 2 - v.t, v.t, ...boss(v.bx), ...boss(-v.bx), -v.L / 2 + v.t, v.t, -v.L / 2 + v.t, v.H, -v.L / 2, v.H];
  })();
  const vol = rrArea(v.L, v.W, v.cr) * v.H - rrArea(v.L - 2 * v.t, v.W - 2 * v.t, v.cr - v.t) * (v.H - v.t) + 4 * circleArea(v.bd) * v.bh - 4 * circleArea(v.pd) * v.pdep;
  P.push(
    project({
      slug: 'enclosure-bosses',
      title: 'Enclosure Base with Screw Bosses',
      module: 'mechanical-components',
      type: 'part',
      independence: 'partial',
      difficulty: 6,
      minutes: 45,
      summary: 'Screw bosses that stand 2 mm below the rim so the lid seats on the walls.',
      brief:
        'Plastic enclosures are closed with self-tapping screws into bosses. The boss height, pilot size and position all follow from the lid and the screw. You will plan the features from milestones and verify the result numerically.',
      skills: { practices: ['shell', 'extrude', 'extrude-remove', 'linear-pattern', 'multi-part'] },
      prerequisites: ['eccentric-cam', 'split-enclosure'],
      learningObjectives: ['Place features relative to the inside of a shelled part.', 'Mirror or pattern bosses symmetrically.', 'Relate boss height to lid seating.'],
      engineeringObjectives: ['Keep bosses 2.5 mm from the walls so they cool evenly in a molded or printed part.'],
      onshapeConcepts: ['Shell', 'Extrude (Up to face or Blind)', 'Mirror / Linear pattern', 'Extrude (Remove)'],
      requirements: [
        'Box {{dim:L}} × {{dim:W}} × {{dim:H}}, R{{dim:cr}}, shelled {{dim:t}} open at the top.',
        'Four Ø{{dim:bd}} bosses at (±{{dim:bx}}, ±{{dim:by}}), rising {{dim:bh}} from the floor (2 mm below the rim).',
        'Ø{{dim:pd}} flat-bottomed pilot holes, {{dim:pdep}} deep from the boss tops.',
      ],
      dimensions: d.list,
      constraints: ['Bosses free-standing: they do not touch the walls.'],
      steps: steps(
        ['Milestone 1: shelled box', 'Rounded box and Shell from the top.'],
        ['Milestone 2: bosses', 'One boss from the floor, patterned or mirrored to four.'],
        ['Milestone 3: pilots', 'Pilot holes as Extrude Remove from the boss tops.'],
      ),
      hints: [
        'The lid rests on the walls, so the bosses stop short of the rim.',
        'Sketch one boss on the floor face and pattern it; then cut the pilots.',
        'Shell → boss Extrude {{dim:bh}} from the floor → Linear pattern (two directions) → pilot Extrude Remove {{dim:pdep}}.',
        'Using Extrude Remove instead of the Hole feature gives flat-bottomed pilots with a volume you can compute exactly.',
      ],
      commonMistakes: mistakes(['Bosses up to the rim.', 'The lid then rests on the bosses, not the walls.'], ['Bosses merged into the walls.', 'Keep a gap so the wall and boss cool evenly.']),
      checklist: checklist(['Bosses 2 mm below the rim.', 'Bosses clear the walls.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true })],
      extensions: ['Add thin ribs from each boss to the nearest wall, 1.2 mm thick, and check they do not create thick sections.'],
      solution: 'A rounded box shelled {{dim:t}}, one Ø{{dim:bd}} boss extruded {{dim:bh}} from the floor and patterned to (±{{dim:bx}}, ±{{dim:by}}), and Ø{{dim:pd}} × {{dim:pdep}} flat-bottomed pilots.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', -v.L / 2, -v.W / 2, v.L, v.W, v.cr],
              ['rr', -v.L / 2 + v.t, -v.W / 2 + v.t, v.L - 2 * v.t, v.W - 2 * v.t, v.cr - v.t],
              ...([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).flatMap(([sx, sy]) => [['c', sx * v.bx, sy * v.by, v.bd / 2] as DrawingItem, ['c', sx * v.bx, sy * v.by, v.pd / 2] as DrawingItem]),
              ['dh', -v.L / 2, -v.W / 2, v.L / 2, -v.W / 2, -v.W / 2 - 10, '{L}'],
              ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 10, '{W}'],
              ['dh', 0, v.by, v.bx, v.by, v.W / 2 + 8, '{bx}'],
              ['dv', 0, 0, 0, v.by, -10, '{by}'],
              ['dd', v.bx, v.by, v.bd / 2, 45, '4X BOSS Ø{bd}'],
              ['ld', -v.bx - (v.pd / 2) * 0.7, v.by + (v.pd / 2) * 0.7, -v.L / 2 - 4, v.W / 2 + 8, '4X Ø{pd} X {pdep} DEEP'],
              ['cp', -v.L / 2 - 6, -v.by, v.L / 2 + 6, -v.by, 'A', 90],
            ],
          },
          { name: 'SECTION A-A', items: [['hatch', bossSection],  ['dv', v.L / 2, 0, v.L / 2, v.H, v.L / 2 + 8, '{H}'], ['dv', v.bx + v.bd / 2, v.t, v.bx + v.bd / 2, v.t + v.bh, v.L / 2 + 18, '{bh}']] },
        ],
      },
      checks: [check(v.t + v.bh === v.H - 2, 'Bosses end 2 mm below the rim.'), check(v.L / 2 - v.t - (v.bx + v.bd / 2) >= 2.5 && v.W / 2 - v.t - (v.by + v.bd / 2) >= 2.5, 'Bosses 2.5 mm from the walls.'), check(v.pdep < v.bh, 'Pilots must not break into the floor.')],
      related: ['split-enclosure'],
    }),
  );
}

/* ═══════════════════════════ 2.5 Intermediate Review ═══════════════════════════ */

/* P57 ─ Repair Job: Deleted Parents */
{
  const d = dims({
    L: L(80, 'Block length'),
    W: L(50, 'Block width'),
    H: L(20, 'Block height'),
    hd: L(6.6, 'Hole diameter (M6 clearance)'),
    hx: L(12, 'Holes from the ends'),
    hc: L(56, 'Hole center distance'),
    pl: L(30, 'Pocket length'),
    pw: L(20, 'Pocket width'),
    pd: L(8, 'Pocket depth'),
    errs: N(2, 'Errors to find'),
  });
  const v = d.v;
  const vol = v.L * v.W * v.H - 2 * circleArea(v.hd) * v.H - v.pl * v.pw * v.pd;
  P.push(
    project({
      slug: 'repair-deleted-parents',
      title: 'Repair Job: Deleted Parents',
      module: 'intermediate-review',
      type: 'debugging',
      independence: 'guided',
      difficulty: 5,
      minutes: 40,
      summary: 'Break a model the way real models break, read the errors, and repair the references.',
      brief:
        'Most broken models are not mysteries: a feature lost a parent that was deleted, suppressed or changed. You will build a small part, delete two parents on purpose, and learn to read Onshape\'s red features and error tooltips, then repair each one so the part is exactly as specified.',
      skills: { introduces: ['debug-features'], practices: ['parent-child', 'hole', 'planes', 'feature-tree'] },
      prerequisites: ['enclosure-bosses', 'repair-motor-plate-sketch'],
      learningObjectives: ['Recognize a feature that lost its references.', 'Read the error tooltip and the missing selection.', 'Repair by re-referencing instead of rebuilding.'],
      engineeringObjectives: ['Restore the exact geometry: holes {{dim:hc}} apart, pocket {{dim:pd}} deep.'],
      onshapeConcepts: ['Feature list errors (red)', 'Edit feature, reselect', 'Plane', 'Hole', 'Extrude (Up to face)'],
      requirements: [
        'Block {{dim:L}} × {{dim:W}} × {{dim:H}}; two Ø{{dim:hd}} through holes {{dim:hx}} from each end on the centerline ({{dim:hc}} apart).',
        'Centered pocket {{dim:pl}} × {{dim:pw}} × {{dim:pd}} deep.',
        'Find and fix {{dim:errs}} broken features without deleting them.',
      ],
      dimensions: d.list,
      constraints: ['Repair, do not delete and redo, the Hole and Pocket features.'],
      steps: steps(
        ['Build the block', 'Sketch on **Top**, center point rectangle {{dim:L}} × {{dim:W}}; extrude {{dim:H}}.'],
        ['Layout sketch', 'Sketch on the top face named "Layout": two sketch points on the centerline, {{dim:hx}} from each end.'],
        ['Holes on the points', '**Hole**: Simple, Ø{{dim:hd}}, Through, located on the two Layout points.'],
        ['Pocket up to a plane', '**Plane** offset from Top by {{dim:H}} − {{dim:pd}} ("Pocket floor"). Pocket sketch on the top face: {{dim:pl}} × {{dim:pw}} centered. Extrude Remove **Up to face**: the Pocket floor plane.'],
        ['Break it', 'Delete the "Layout" sketch and the "Pocket floor" plane. Two features turn red. {{skill:debug-features}}'],
        ['Read the errors', 'Hover each red feature: Onshape tells you what is missing. Open it: the missing selection is highlighted in the dialog.'],
        ['Repair', 'Hole: add a new sketch with two points and select them in the Hole dialog. Pocket: change the end type to Blind {{dim:pd}}, the intent the plane was only standing in for.'],
        ['Verify', 'Measure the hole center distance and read the volume.'],
      ),
      hints: [
        'A red feature almost always means "one of my inputs is gone".',
        'Read the error, find the missing input, give the feature a new one that expresses the same intent.',
        'Hole → reselect points in a new sketch; Pocket → Blind {{dim:pd}}.',
        'Deleting and redrawing the features would also work, but in a big model every child of those features would break too.',
      ],
      commonMistakes: mistakes(['Undoing the deletions.', 'The exercise is to repair, not to undo.'], ['Recreating the plane at a hard-coded 12 mm.', 'Blind {{dim:pd}} states the intent directly.']),
      checklist: checklist(['Both broken features repaired, not recreated.', 'No red features.'], ['Hole spacing and volume verified.']),
      evidence: [
        lengthEvidence('holes', 'Hole center distance', { expected: v.hc, absTol: 0.01 }, 'Measure between the two hole faces.'),
        volumeEvidence(vol, { required: true }),
        countEvidence('errors', 'Broken features you found and repaired', { expected: v.errs }, 'Count the features that turned red.'),
      ],
      extensions: ['Suppress the Hole feature and add a Chamfer that selects one hole edge; unsuppress and see why a dependent feature earlier in the list cannot exist.'],
      solution: 'Deleting "Layout" removed the Hole\'s location inputs; deleting "Pocket floor" removed the Pocket\'s end face. The Hole is repaired by selecting points in a new sketch; the Pocket by switching to Blind {{dim:pd}}, which states the real intent.',
      drawing: {
        views: [
          { name: 'TOP', items: [['r', -v.L / 2, -v.W / 2, v.L, v.W], ['c', -v.hc / 2, 0, v.hd / 2], ['c', v.hc / 2, 0, v.hd / 2], ['r', -v.pl / 2, -v.pw / 2, v.pl, v.pw], ['dh', -v.L / 2, -v.W / 2, v.L / 2, -v.W / 2, -v.W / 2 - 10, '{L}'], ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 8, '{W}'], ['dh', -v.hc / 2, v.W / 2, v.hc / 2, v.W / 2, v.W / 2 + 8, '{hc}'], ['dh', -v.L / 2, 0, -v.hc / 2, 0, v.W / 2 + 16, '{hx}'], ['dh', -v.pl / 2, -v.pw / 2, v.pl / 2, -v.pw / 2, -v.pw / 2 - 6, '{pl}'], ['dv', v.pl / 2, -v.pw / 2, v.pl / 2, v.pw / 2, v.pl / 2 + 6, '{pw}'], ['dd', v.hc / 2, 0, v.hd / 2, 45, '2X Ø{hd} THRU']] },
          { name: 'FRONT', items: [['r', -v.L / 2, 0, v.L, v.H], ['r', -v.pl / 2, v.H - v.pd, v.pl, v.pd, 'h'], ...[-1, 1].flatMap((sx) => [sx * v.hc / 2 - v.hd / 2, sx * v.hc / 2 + v.hd / 2].map((x) => ['l', x, 0, x, v.H, 'h'] as DrawingItem)), ['dv', v.L / 2, 0, v.L / 2, v.H, v.L / 2 + 8, '{H}'], ['dv', v.pl / 2, v.H - v.pd, v.pl / 2, v.H, v.pl / 2 + 8, '{pd}']] },
        ],
      },
      checks: [check(Math.abs(v.L - 2 * v.hx - v.hc) < 1e-9, 'Hole spacing follows from the end distance.'), check(v.hc / 2 - v.hd / 2 > v.pl / 2 + 3, 'Holes clear the pocket by 3 mm.')],
      related: ['repair-motor-plate-sketch'],
    }),
  );
}

/* P58 ─ Checkpoint: Configurable Cable Clip */
{
  const d = dims({
    c4: L(4, 'Cable diameter, small'),
    c6: L(6, 'Cable diameter, medium'),
    c8: L(8, 'Cable diameter, large'),
    omin: L(4.5, 'Opening for the 6 mm cable, minimum (75 %)'),
    omax: L(5.1, 'Opening for the 6 mm cable, maximum (85 %)'),
    wall: L(1.6, 'Minimum wall'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'cable-clip',
      title: 'Checkpoint: Configurable Cable Clip',
      module: 'intermediate-review',
      type: 'part',
      independence: 'independent',
      difficulty: 6,
      minutes: 60,
      summary: 'A snap-in cable clip in three sizes, designed from requirements alone.',
      brief:
        'A screw-mounted clip that holds a round cable by snapping over it. The opening must be narrower than the cable so it holds, but wide enough to push the cable in. There are no steps: choose your own modeling approach, configure it for three cable sizes, and verify it against the requirements.',
      skills: { applies: ['config-inputs', 'variables', 'extrude', 'fillet'], practices: ['design-intent', 'parametric-families'] },
      prerequisites: ['repair-deleted-parents'],
      learningObjectives: ['Turn requirements into a configured, parametric part without steps.', 'Express proportions (opening = 80 % of cable) as expressions.'],
      engineeringObjectives: ['Opening 75–85 % of the cable diameter; walls at least {{dim:wall}} everywhere.'],
      onshapeConcepts: ['Variables', 'List configuration', 'Extrude', 'Fillet', 'Hole'],
      requirements: [
        'Cable sizes Ø{{dim:c4}}, Ø{{dim:c6}}, Ø{{dim:c8}} via a List input.',
        'Snap opening between 75 % and 85 % of the cable diameter ({{dim:omin}} to {{dim:omax}} for Ø{{dim:c6}}).',
        'Flat base with one M3 countersunk screw hole; all walls at least {{dim:wall}}.',
        'Rounded entry edges so the cable pushes in without cutting.',
      ],
      dimensions: d.list,
      constraints: ['Every size-dependent dimension is an expression of the cable diameter.'],
      steps: [],
      hints: [
        'Start from the cable: everything is proportional to its diameter.',
        'A C-shaped ring on a base: inner diameter = cable, opening = a fraction of the cable, wall constant.',
        'Variables: #cable (configured), #opening = 0.8 * #cable, #wall. One profile sketch, extruded, filleted, one Hole.',
        'Check the Ø{{dim:c4}} size carefully: small sizes are where fixed walls or fillets break first.',
      ],
      commonMistakes: mistakes(['Opening typed as a number.', 'It must scale with the cable.'], ['Countersink too close to the ring.', 'Keep the screw head clear of the cable.']),
      checklist: checklist(['Three configurations regenerate.', 'Opening is an expression.', 'Walls ≥ {{dim:wall}}.'], ['Opening measured for the 6 mm size.']),
      evidence: [
        lengthEvidence('opening', 'Snap opening, Ø6 configuration', { min: v.omin, max: v.omax }, 'Measure the narrowest gap of the opening.'),
        lengthEvidence('wall', 'Thinnest wall you measured (any size)', { min: v.wall }, 'Measure the thinnest wall section with the Measure tool.'),
      ],
      extensions: ['Add a second List input for one or two cables side by side.'],
      solution: 'One good solution: variables #cable (configured 4/6/8), #wall = 1.8 mm, #opening = 0.8 * #cable. The profile is a circle of #cable with a concentric circle of #cable + 2 * #wall, trimmed at the top to the opening width, joined to a rectangular base; extruded 8 mm, entry edges filleted 0.5, and one M3 countersunk Hole in the base.',
      checks: [check(Math.abs(v.omin - 0.75 * v.c6) < 1e-9 && Math.abs(v.omax - 0.85 * v.c6) < 1e-9, 'Opening range is 75–85 % of the 6 mm cable.')],
      related: ['shaft-collar-family'],
    }),
  );
}

/* P59 ─ Checkpoint: Under-Desk Headphone Hook */
{
  const d = dims({
    tmin: L(18, 'Thinnest desk top'),
    tmax: L(30, 'Thickest desk top'),
    gap: L(25.5, 'Clamp gap, default configuration (25 mm desk + 0.5)'),
    rmin: L(20, 'Minimum inside radius of the hook'),
    hmax: L(120, 'Maximum overall height'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'headphone-hook',
      title: 'Checkpoint: Under-Desk Headphone Hook',
      module: 'intermediate-review',
      type: 'part',
      independence: 'independent',
      difficulty: 6,
      minutes: 70,
      summary: 'A slide-on hook for desks from 18 to 30 mm thick, with a curved rest for the headband.',
      brief:
        'The hook slides onto the edge of a desk top and holds headphones underneath. The clamp gap is a configuration variable because desks vary. The headband rest must be curved and wide so it does not dent the padding. Plan it, model it, verify it.',
      skills: { applies: ['config-variables', 'sweep', 'fillet', 'variables'], practices: ['design-intent'] },
      prerequisites: ['cable-clip'],
      learningObjectives: ['Choose between extrude, sweep and loft for a curved part.', 'Drive an interface dimension with a configuration variable.'],
      engineeringObjectives: ['Clamp gap = desk thickness + 0.5 mm; headband rest radius at least {{dim:rmin}}.'],
      onshapeConcepts: ['Configuration variable', 'Sweep or Extrude', 'Fillet', 'Mass properties'],
      requirements: [
        'Configuration variable #desk from {{dim:tmin}} to {{dim:tmax}}; clamp gap #desk + 0.5 mm ({{dim:gap}} at the 25 mm default).',
        'Headband rest with an inside radius of at least {{dim:rmin}} and a width of at least 25 mm.',
        'Overall height at most {{dim:hmax}}.',
      ],
      dimensions: d.list,
      constraints: ['Minimum section 4 mm anywhere under load.'],
      steps: [],
      hints: [
        'Two interfaces decide the shape: the desk edge (a gap) and the headband (a curve).',
        'A side profile extruded to width is enough; the curve is in the profile.',
        'One profile sketch with #desk + 0.5 mm as the gap, an arc for the rest, extruded 25 mm, then fillets.',
        'Test at {{dim:tmin}} and {{dim:tmax}}: the profile must stay valid at both ends of the range.',
      ],
      commonMistakes: mistakes(['Gap equal to the desk thickness.', 'Add 0.5 mm so it slides on.'], ['Sharp inside corner at the clamp.', 'Round it: it is where the load concentrates.']),
      checklist: checklist(['Valid at both ends of the #desk range.', 'Rest radius ≥ {{dim:rmin}}.'], ['Gap measured at the default.']),
      evidence: [
        lengthEvidence('gap', 'Clamp gap at the default configuration', { expected: v.gap, absTol: 0.05 }, 'Measure between the two clamp faces.'),
        lengthEvidence('radius', 'Headband rest inside radius', { min: v.rmin }, 'Select the curved rest face in Measure to read its radius.'),
        lengthEvidence('height', 'Overall height', { max: v.hmax, min: 40 }, 'Measure top to bottom.'),
      ],
      extensions: ['Add a cable notch in the rest so a headset cable can be tucked in.'],
      solution: 'One side profile: a C-clamp with a #desk + 0.5 mm gap, a vertical drop, and an R25 hook arc, all 5 mm thick, extruded 25 mm with R2 fillets on the inside corners. The configuration variable covers {{dim:tmin}} to {{dim:tmax}}.',
      checks: [check(Math.abs(v.gap - 25.5) < 1e-9, 'Default gap = 25 + 0.5.')],
      related: ['cable-clip'],
    }),
  );
}

/* P60 ─ Challenge: Wall Shelf Bracket Family */
{
  const d = dims({
    d150: L(150, 'Shelf depth, small'),
    d200: L(200, 'Shelf depth, medium'),
    d250: L(250, 'Shelf depth, large'),
    screw: L(5.5, 'Screw clearance (M5 or #10 wood screw)'),
    tmin: L(5, 'Minimum section thickness'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'shelf-bracket-family',
      title: 'Challenge: Wall Shelf Bracket Family',
      module: 'intermediate-review',
      type: 'part',
      independence: 'challenge',
      difficulty: 6,
      minutes: 90,
      summary: 'A configurable bracket family designed, documented and verified from a specification.',
      brief:
        'Design a family of wall shelf brackets for three shelf depths. You decide the shape, the rib layout and the modeling strategy; the specification fixes the interfaces and the minimum sections. This is the Level 2 finale: variables, configurations, ribs, holes and a clean feature tree, together.',
      skills: { applies: ['config-inputs', 'variables', 'rib', 'hole', 'fillet'], practices: ['design-intent', 'feature-tree', 'parametric-families'] },
      prerequisites: ['headphone-hook', 'ribbed-bracket'],
      learningObjectives: ['Plan and execute a complete configured part without guidance.', 'Document decisions in the part\'s notes.'],
      engineeringObjectives: ['Every section at least {{dim:tmin}}; two wall screws per bracket; one screw into the shelf.'],
      onshapeConcepts: ['Variables', 'List input', 'Rib', 'Hole', 'Fillet', 'Feature folders'],
      requirements: [
        'Three configurations for shelf depths {{dim:d150}}, {{dim:d200}}, {{dim:d250}}; the arm is 10 mm shorter than the shelf.',
        'Upright height = 0.8 × arm length, rounded to whole millimetres.',
        'Two Ø{{dim:screw}} countersunk wall holes, one Ø{{dim:screw}} shelf hole.',
        'At least one rib; no section thinner than {{dim:tmin}}.',
      ],
      dimensions: d.list,
      constraints: ['Feature list organized into folders: Body, Holes, Details.'],
      steps: [],
      hints: [
        'Start from what the bracket touches: the wall, the shelf, and the screws.',
        'Drive arm length from the configured shelf depth; derive the upright from the arm.',
        'Variables arm = #depth - 10 mm, upright = round(0.8 * #arm / 1 mm) * 1 mm; L-profile, Rib, three Holes, fillets last.',
        'round() needs a number: divide by 1 mm inside and multiply by 1 mm outside, as in the hint above.',
      ],
      commonMistakes: mistakes(['Only the default depth tested.', 'Check all three configurations for errors and thin sections.']),
      checklist: checklist(['Three configurations regenerate.', 'Feature folders used.', 'Sections ≥ {{dim:tmin}}.'], ['Onshape document link submitted.', 'Design notes written in your project notes (why this rib layout).']),
      evidence: [urlEvidence('document', 'Onshape document link', 'Paste the link to your document so you (and anyone you share it with) can review it later.')],
      extensions: ['Add a fourth, heavy-duty configuration with two ribs and thicker sections, selected by a checkbox.'],
      solution: 'A reference solution: depth configured by a List; variables arm = #depth - 10 mm and upright = round(0.8 * #arm / 1 mm) * 1 mm; one L-profile 6 mm thick extruded 25 mm; a 5 mm rib at 45°; two countersunk holes in the upright and one in the arm; R3 inside fillet and R1 edge fillets last, grouped in folders Body, Holes, Details.',
      checks: [check(v.d150 < v.d200 && v.d200 < v.d250, 'Depths increase.')],
      related: ['ribbed-bracket', 'shaft-collar-family'],
    }),
  );
}

export const level2b = P;
