/* LEVEL 3 · Modules 3.3 Top-Down Design, 3.4 Assemblies, 3.5 Motion */
import { A, L, N, angleEvidence, check, checklist, countEvidence, dims, lengthEvidence, mistakes, project, steps, urlEvidence, volumeEvidence } from '../define';
import { PI, circleArea, deg, simpson } from '../geometry';
import type { EvidenceSpec, ProjectSource } from '../types';

const P: ProjectSource[] = [];

const volume = (id: string, label: string, expected: number, help: string, relTol = 0.005): EvidenceSpec => ({ id, label, kind: 'volume', expected, relTol, required: true, help });

/* ═══════════════════════════ 3.3 Top-Down Design ═══════════════════════════ */

/* P73 ─ Tube Clamp from a Layout Sketch */
{
  const d = dims({
    tube: L(25, 'Tube diameter (layout)'),
    tube2: L(30, 'Test tube diameter'),
    bw: L(60, 'Block width'),
    bh: L(40, 'Block height (both halves and the gap)'),
    dep: L(20, 'Block depth'),
    gap: L(1, 'Clamping gap'),
    hd: L(6.6, 'Bolt hole (M6 clearance)'),
    bx: L(22, 'Bolt axes from the center'),
  });
  const v = d.v;
  const half = (tubeD: number) => {
    const r = tubeD / 2;
    const g = v.gap / 2;
    const segment = simpson((z) => 2 * Math.sqrt(Math.max(0, r * r - z * z)), g, r);
    const h = v.bh / 2 - g;
    return (v.bw * h - segment) * v.dep - 2 * circleArea(v.hd) * h;
  };
  P.push(
    project({
      slug: 'layout-clamp',
      title: 'Tube Clamp from a Layout Sketch',
      module: 'top-down-design',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 45,
      parts: 2,
      summary: 'Two clamp halves built from one layout sketch, so changing the tube size changes both.',
      brief:
        'In top-down design the key geometry lives in one place, a layout sketch, and every part is built from it. A two-piece tube clamp is the classic case: the tube, the parting gap and the bolt axes are drawn once; both halves project what they need.',
      skills: { introduces: ['layout-sketches'], practices: ['use-project', 'multi-part', 'hole', 'construction-geometry'] },
      prerequisites: ['soap-bar-surfaces', 'derived-hinge'],
      learningObjectives: ['Draw a layout sketch of construction geometry.', 'Build parts by projecting layout geometry with Use.', 'Change the product from the layout.'],
      engineeringObjectives: ['Keep a {{dim:gap}} gap between the halves so the clamp can close on the tube.'],
      onshapeConcepts: ['Layout sketch (construction geometry)', 'Use', 'Extrude (New)', 'Hole'],
      requirements: [
        'Layout on Front: Ø{{dim:tube}} tube circle, {{dim:bw}} × {{dim:bh}} block outline, parting gap {{dim:gap}}, bolt axes at ±{{dim:bx}}.',
        'Upper and lower halves, {{dim:dep}} deep, each with the half-bore and two Ø{{dim:hd}} bolt holes.',
        'Changing the layout tube to Ø{{dim:tube2}} updates both halves without other edits.',
      ],
      dimensions: d.list,
      constraints: ['All part sketches reference the layout; no typed sizes in part sketches.'],
      steps: steps(
        ['Layout', 'Sketch on **Front** named "Layout", all construction [[Q]]: Ø{{dim:tube}} circle on the origin, {{dim:bw}} × {{dim:bh}} centered rectangle, two horizontal lines {{dim:gap}} apart through the center, two vertical bolt axes {{dim:bx}} each side. {{skill:layout-sketches}}'],
        ['Upper half', 'New sketch on **Front**: press [[U]] and pick the layout edges that bound the upper half (rectangle top and sides, upper gap line, tube circle). Trim to one region. Extrude **New**, Symmetric {{dim:dep}}.'],
        ['Lower half', 'Same for the lower half with the lower gap line. Extrude New, Symmetric {{dim:dep}}.'],
        ['Bolt holes', '**Hole**, Simple Ø{{dim:hd}}, Through all, at the two points where the bolt axes meet the block top. Scope: both halves.'],
        ['Verify, then flex', 'Read each half\'s volume. Edit the layout circle to Ø{{dim:tube2}}, read the upper half again, and set it back.'],
      ),
      hints: [
        'Decide what both halves share, and draw that once.',
        'Layout first, then each half is a projection of layout geometry.',
        'Construction layout on Front; part sketches made only with Use; one Hole feature through both halves.',
        'If a half does not update after the flex, its sketch contains a redrawn line instead of a projected one.',
      ],
      commonMistakes: mistakes(['Dimensions typed into the half sketches.', 'Project the layout instead.'], ['Layout geometry left solid (not construction).', 'Solid layout lines create regions that confuse extrudes.']),
      checklist: checklist(['Layout is construction only.', 'Both halves built with Use.'], ['Flexed to Ø{{dim:tube2}} and back.']),
      evidence: [
        volume('upper', 'Upper half volume', half(v.tube), 'Select only the upper half.'),
        volume('lower', 'Lower half volume', half(v.tube), 'Select only the lower half; it mirrors the upper.'),
        volume('upperFlex', 'Upper half with the Ø{{dim:tube2}} tube', half(v.tube2), 'After editing the layout circle.'),
      ],
      extensions: ['Move the layout into a Variable Studio variable #tube so an assembly can choose the tube size.'],
      solution: 'A construction-only layout on Front carries the tube, block, gap and bolt axes. Each half is a Use projection of its boundaries, extruded New {{dim:dep}}; one Hole feature drills both. Editing the layout circle updates both halves.',
      drawing: {
        views: [
          {
            name: 'LAYOUT SKETCH (FRONT PLANE)',
            items: [
              ['r', -v.bw / 2, v.gap / 2, v.bw, v.bh / 2 - v.gap / 2],
              ['r', -v.bw / 2, -v.bh / 2, v.bw, v.bh / 2 - v.gap / 2],
              ['c', 0, 0, v.tube / 2, 't'],
              ['cl', -v.bx, -v.bh / 2 - 3, -v.bx, v.bh / 2 + 3],
              ['cl', v.bx, -v.bh / 2 - 3, v.bx, v.bh / 2 + 3],
              ['dh', -v.bw / 2, -v.bh / 2, v.bw / 2, -v.bh / 2, -v.bh / 2 - 10, '{bw}'],
              ['dv', -v.bw / 2, -v.bh / 2, -v.bw / 2, v.bh / 2, -v.bw / 2 - 10, '{bh}'],
              ['dd', 0, 0, v.tube / 2, 135, 'Ø{tube}'],
              ['dh', 0, v.bh / 2, v.bx, v.bh / 2, v.bh / 2 + 8, '{bx}'],
              ['dv', v.bw / 2 + 2, -v.gap / 2, v.bw / 2 + 2, v.gap / 2, v.bw / 2 + 22, '{gap}'],
            ],
          },
        ],
      },
      checks: [check(v.bx - v.hd / 2 > v.tube2 / 2 + 2, 'Bolt holes clear the larger tube by 2 mm.'), check(v.bw / 2 - v.bx - v.hd / 2 >= 3, '3 mm outside the bolt holes.')],
      related: ['in-context-lid'],
    }),
  );
}

/* P74 ─ Lid Designed in Context */
{
  const d = dims({
    L: L(80, 'Box length'),
    W: L(60, 'Box width'),
    W2: L(70, 'Test box width'),
    H: L(40, 'Box height'),
    wall: L(2, 'Box wall'),
    t: L(3, 'Lid plate thickness'),
    plug: L(5, 'Plug depth'),
    cl: L(0.2, 'Plug clearance per side'),
  });
  const v = d.v;
  const lid = (w: number) => v.L * w * v.t + (v.L - 2 * v.wall - 2 * v.cl) * (w - 2 * v.wall - 2 * v.cl) * v.plug;
  P.push(
    project({
      slug: 'in-context-lid',
      title: 'Lid Designed in Context of Its Box',
      module: 'top-down-design',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      parts: 2,
      summary: 'A lid whose outline and plug come from the box, so a wider box gets a wider lid automatically.',
      brief:
        'A lid must match its box: outline flush with the outside, plug {{dim:cl}} smaller than the inside on every side. Referencing the box while modeling the lid makes those relationships permanent. Here both parts share a Part Studio; Onshape can also do this from an Assembly with Edit in context.',
      skills: { introduces: ['in-context-design'], practices: ['use-project', 'sketch-editing', 'multi-part', 'shell'] },
      prerequisites: ['layout-clamp'],
      learningObjectives: ['Model one part from another\'s edges.', 'Offset projected edges to build in a fit clearance.', 'Test in-context references by changing the parent.'],
      engineeringObjectives: ['Plug clearance {{dim:cl}} per side, whatever the box size.'],
      onshapeConcepts: ['Multi-part Part Studio', 'Use', 'Offset', 'Extrude (New)'],
      requirements: ['Box {{dim:L}} × {{dim:W}} × {{dim:H}}, walls {{dim:wall}}, open top.', 'Lid: {{dim:t}} plate flush with the box outside, plus a {{dim:plug}}-deep plug {{dim:cl}} smaller than the inside on every side.', 'Widening the box to {{dim:W2}} must widen the lid.'],
      dimensions: d.list,
      constraints: ['The lid sketches contain only projected and offset geometry.'],
      steps: steps(
        ['Box', 'Center point rectangle {{dim:L}} × {{dim:W}} on Top, extrude {{dim:H}}, Shell {{dim:wall}} from the top face. Name it "Box".'],
        ['Lid plate', 'Sketch on the box rim: [[U]] Use the four outer edges. Extrude **New** {{dim:t}} upward. Name it "Lid". {{skill:in-context-design}}'],
        ['Plug', 'Sketch on the rim again: Use the four inner edges, then **Offset** [[O]] them {{dim:cl}} inward and make the projected loop construction. Extrude the offset region **{{dim:plug}} downward**, **Add** to the Lid (merge scope: Lid only).'],
        ['Verify and flex', 'Read the lid volume. Change the box width to {{dim:W2}}: the lid follows. Read it again, then set the width back.'],
      ),
      hints: [
        'The lid is defined by the box: never type its sizes.',
        'Project the box\'s outer edges for the plate and its inner edges, offset, for the plug.',
        'Use + Extrude New for the plate; Use + Offset {{dim:cl}} + Extrude Add (Lid only) for the plug.',
        'If the plug merges with the box, the merge scope included the box. Set it to the Lid only.',
      ],
      commonMistakes: mistakes(['Plug the same size as the inside.', 'Zero clearance never assembles; offset it.'], ['Plug extruded upward into the plate.', 'It must go down into the box.']),
      checklist: checklist(['Lid sketches use only projected geometry.', 'Clearance {{dim:cl}} per side.'], ['Flexed to {{dim:W2}} wide and back.']),
      evidence: [volume('lid', 'Lid volume', lid(v.W), 'Select only the Lid.'), volume('lidWide', 'Lid volume with the {{dim:W2}} box', lid(v.W2), 'After widening the box.'), volumeEvidence(v.L * v.W * v.H - (v.L - 2 * v.wall) * (v.W - 2 * v.wall) * (v.H - v.wall), { required: false, help: 'Box only, at the original width.' })],
      extensions: ['Recreate the lid in its own Part Studio and use Edit in context from an Assembly, then change the box and use Update context.'],
      solution: 'The plate is extruded New from the projected outer edges; the plug from the projected inner edges offset {{dim:cl}}, extruded {{dim:plug}} down and added to the Lid only. Every lid size follows the box.',
      checks: [check(v.cl > 0 && v.cl < 0.5, 'Clearance between 0 and 0.5 mm.')],
      related: ['layout-clamp', 'split-enclosure'],
    }),
  );
}

/* P75 ─ Bookshelf Panels Sharing a Variable Studio */
{
  const d = dims({
    T: L(18, 'Board thickness (#boardT)'),
    T2: L(19, 'Test board thickness'),
    Wd: L(600, 'Inside width (#width)'),
    Dp: L(250, 'Depth (#depth)'),
    Hg: L(900, 'Height (#height)'),
    n: N(4, 'Shelves'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'variable-studio-shelf',
      title: 'Bookshelf Panels Sharing a Variable Studio',
      module: 'top-down-design',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      parts: 6,
      summary: 'One Variable Studio drives side panels and shelves in two different Part Studios.',
      brief:
        'Board thickness, width and height belong to the whole bookshelf, not to one part. A Variable Studio holds them once; the Sides and Shelves Part Studios both reference it, so buying 19 mm board instead of 18 mm is a one-number change.',
      skills: { introduces: ['variable-studio'], practices: ['variables', 'linear-pattern', 'mirror', 'multi-part'] },
      prerequisites: ['in-context-lid'],
      learningObjectives: ['Create a Variable Studio.', 'Insert it into several Part Studios.', 'Drive parts in different studios from shared values.'],
      engineeringObjectives: ['Shelves exactly fill the inside width between the sides.'],
      onshapeConcepts: ['Variable Studio', 'Variable table → Insert Variable Studio', 'Extrude', 'Linear pattern', 'Mirror'],
      requirements: ['Variable Studio with #boardT = {{dim:T}}, #width = {{dim:Wd}}, #depth = {{dim:Dp}}, #height = {{dim:Hg}}.', 'Part Studio "Sides": two side panels #depth × #height × #boardT, #width apart.', 'Part Studio "Shelves": {{dim:n}} shelves #width × #depth × #boardT, evenly spaced.'],
      dimensions: d.list,
      constraints: ['No sizes typed in either Part Studio.'],
      steps: steps(
        ['Variable Studio', 'Tab bar **+** → **Create Variable Studio**, named "Bookshelf". Add boardT, width, depth and height. {{skill:variable-studio}}'],
        ['Sides', 'In a Part Studio named "Sides": open the Variable table panel → **Insert Variable Studio** → Bookshelf. Model one side (#depth × #height × #boardT) and Mirror it so the inside faces are #width apart.'],
        ['Shelves', 'In a Part Studio named "Shelves": insert the Variable Studio again. Model the bottom shelf #width × #depth × #boardT and Linear pattern it {{dim:n}}× up the height.'],
        ['Verify and flex', 'Read one side\'s and one shelf\'s volume. Change boardT to {{dim:T2}} in the Variable Studio, check both studios updated, read again, then set it back.'],
      ),
      hints: [
        'Values that several Part Studios share belong in a Variable Studio.',
        'Create the Variable Studio first, then insert it into each Part Studio before modeling.',
        'Variable Studio → Insert Variable Studio in each Part Studio → #boardT, #width, #depth, #height in the sketches.',
        'If a studio does not update, it may reference an older version of the Variable Studio; check the reference in the Variable table.',
      ],
      commonMistakes: mistakes(['Copying the values into each Part Studio as local variables.', 'That creates two sources of truth.']),
      checklist: checklist(['Both Part Studios reference the Variable Studio.', 'No typed sizes.'], ['Flexed to {{dim:T2}} and back.']),
      evidence: [
        volume('side', 'One side panel', v.Dp * v.Hg * v.T, 'Select one side in the Sides studio.'),
        volume('shelf', 'One shelf', v.Wd * v.Dp * v.T, 'Select one shelf in the Shelves studio.'),
        volume('sideFlex', 'One side panel at #boardT = {{dim:T2}}', v.Dp * v.Hg * v.T2, 'After changing boardT.'),
      ],
      extensions: ['Add an Assembly that inserts both studios and a configured Variable Studio for "Tall" and "Short" versions.'],
      solution: 'A Variable Studio "Bookshelf" holds boardT, width, depth and height. The Sides and Shelves Part Studios insert it and use only those variables, so one edit updates every panel.',
      checks: [check(v.n >= 2, 'At least two shelves.')],
      related: ['in-context-lid'],
    }),
  );
}

/* P76 ─ PCB Enclosure from a Layout */
{
  const d = dims({
    pl: L(100, 'PCB length'),
    pw: L(70, 'PCB width'),
    pt: L(1.6, 'PCB thickness'),
    ph: L(3.2, 'PCB mounting hole (M3)'),
    pi: L(4, 'Hole inset from the PCB edges'),
    cl: L(2, 'Clearance around the PCB'),
    so: L(6, 'Standoff height under the PCB'),
    wall: L(2, 'Wall thickness'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'pcb-enclosure',
      title: 'PCB Enclosure from a Layout',
      module: 'top-down-design',
      type: 'part',
      independence: 'partial',
      difficulty: 7,
      minutes: 60,
      parts: 3,
      summary: 'Enclosure, lid and standoffs all derived from the circuit board they carry.',
      brief:
        'Electronics enclosures are designed around the board. Draw the PCB outline and hole pattern in a layout; the cavity, the standoffs and the lid all follow from it plus a clearance. When the board changes, so does the box.',
      skills: { practices: ['layout-sketches', 'in-context-design', 'use-project', 'shell', 'multi-part'] },
      prerequisites: ['variable-studio-shelf', 'enclosure-bosses'],
      learningObjectives: ['Drive a whole enclosure from a component layout.', 'Keep clearances as variables.'],
      engineeringObjectives: ['{{dim:cl}} clearance around the PCB; standoffs aligned with the PCB holes.'],
      onshapeConcepts: ['Layout sketch', 'Variables', 'Use', 'Shell', 'Extrude'],
      requirements: [
        'Layout: PCB {{dim:pl}} × {{dim:pw}}, four Ø{{dim:ph}} holes inset {{dim:pi}} from each edge.',
        'Cavity = PCB + {{dim:cl}} each side; walls {{dim:wall}}.',
        'Standoffs {{dim:so}} tall on the PCB holes; lid built from the base outline.',
      ],
      dimensions: d.list,
      constraints: ['Changing the PCB size in the layout updates base, standoffs and lid.'],
      steps: steps(
        ['Milestone 1: layout', 'PCB outline, hole pattern and clearance outline as construction, with variables for clearance and wall.'],
        ['Milestone 2: base and standoffs', 'Base from the clearance outline plus wall; standoffs projected from the hole pattern.'],
        ['Milestone 3: lid and check', 'Lid from the base outline; measure standoff spacing and cavity size.'],
      ),
      hints: [
        'Everything in an enclosure is a consequence of the board.',
        'Board outline → cavity (+ clearance) → walls (+ wall) → lid; holes → standoffs.',
        'Layout sketch with the PCB and an offset of #cl; Use in every part sketch.',
        'Standoff centers are {{dim:pl}} − 2 × {{dim:pi}} and {{dim:pw}} − 2 × {{dim:pi}} apart.',
      ],
      commonMistakes: mistakes(['Standoffs placed by typing coordinates.', 'Project the layout hole pattern.']),
      checklist: checklist(['Everything references the layout.', 'Clearance and wall are variables.'], ['Spacing and cavity measured.']),
      evidence: [
        lengthEvidence('spacingL', 'Standoff spacing along the length', { expected: v.pl - 2 * v.pi, absTol: 0.02 }, 'Measure between two standoff axes.'),
        lengthEvidence('spacingW', 'Standoff spacing across the width', { expected: v.pw - 2 * v.pi, absTol: 0.02 }, 'Measure the other direction.'),
        lengthEvidence('cavity', 'Cavity inside length', { expected: v.pl + 2 * v.cl, absTol: 0.02 }, 'Measure between the inside faces of the end walls.'),
      ],
      extensions: ['Add a USB-C opening in the end wall located from a connector drawn in the layout.'],
      solution: 'A layout with the PCB outline, its hole pattern and a #cl offset drives the base (offset + #wall, shelled), standoffs projected from the holes, and a lid from the base outline.',
      checks: [check(v.pi > v.ph / 2 + 1, 'Holes at least 1 mm from the board edge.')],
      related: ['in-context-lid', 'enclosure-bosses'],
    }),
  );
}

/* P77 ─ Independent: Modular Desk Trays */
{
  const d = dims({
    unit: L(42, 'Grid unit'),
    wall: L(1.6, 'Minimum wall'),
    h: L(40, 'Tray height'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'modular-trays',
      title: 'Independent: Modular Desk Trays',
      module: 'top-down-design',
      type: 'part',
      independence: 'independent',
      difficulty: 7,
      minutes: 75,
      parts: 3,
      summary: 'Three tray sizes on a shared grid, all driven from one Variable Studio.',
      brief:
        'Design a small family of desk trays that sit side by side on a {{dim:unit}} grid: 1 × 1, 2 × 1 and 2 × 2 units. The grid unit, wall and clearance live in a Variable Studio so the whole family changes together.',
      skills: { applies: ['variable-studio', 'layout-sketches', 'shell', 'fillet'], practices: ['design-intent', 'parametric-families'] },
      prerequisites: ['pcb-enclosure'],
      learningObjectives: ['Plan a product family with shared variables.', 'Apply clearances so modules fit side by side.'],
      engineeringObjectives: ['Each tray is n × {{dim:unit}} minus 0.5 mm per side so neighbours never bind.'],
      onshapeConcepts: ['Variable Studio', 'Configurations or separate Part Studios', 'Shell', 'Fillet'],
      requirements: ['Grid unit #unit = {{dim:unit}}; outside size of an n-unit side = n × #unit − 1 mm.', 'Walls at least {{dim:wall}}; height {{dim:h}}.', 'Sizes 1 × 1, 2 × 1 and 2 × 2.'],
      dimensions: d.list,
      constraints: ['All sizes computed from the Variable Studio.'],
      steps: [],
      hints: [
        'The grid is the product; trays are instances of it.',
        'Put #unit and the clearance in a Variable Studio; size each tray as n × #unit − 2 × clearance.',
        'One configured Part Studio (List: 1×1, 2×1, 2×2) that inserts the Variable Studio works well.',
        'Measure the 1 × 1 tray: {{dim:unit}} − 1 mm on each side.',
      ],
      commonMistakes: mistakes(['Trays sized exactly n × 42.', 'Two of them would not fit side by side on a 84 mm space; leave clearance.']),
      checklist: checklist(['Variable Studio drives every size.', 'Three sizes.'], ['Onshape link submitted.']),
      evidence: [lengthEvidence('side1', '1 × 1 tray outside side', { expected: v.unit - 1, absTol: 0.05 }, 'Measure one outside side of the smallest tray.'), urlEvidence('document', 'Onshape document link', 'Paste your document link.')],
      extensions: ['Add stacking lips so trays stack two high.'],
      solution: 'A Variable Studio with unit, clearance and wall; one Part Studio configured for 1×1, 2×1 and 2×2 whose footprint is n × #unit − 2 × #clearance, shelled #wall with a filleted floor.',
      checks: [check(v.wall >= 1.2, 'Printable wall.')],
      related: ['variable-studio-shelf'],
    }),
  );
}

/* ═══════════════════════════ 3.4 Assemblies ═══════════════════════════ */

/* P78 ─ First Assembly: Bolted Flange Pair */
{
  const d = dims({
    D: L(80, 'Flange diameter'),
    t: L(10, 'Flange thickness'),
    bore: L(30, 'Bore'),
    pcd: L(60, 'Bolt circle diameter'),
    hd: L(9, 'Bolt holes (M8 clearance)'),
    nh: N(4, 'Bolt holes'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'flange-assembly',
      title: 'First Assembly: Bolted Flange Pair',
      module: 'assemblies',
      type: 'assembly',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      parts: 2,
      summary: 'Insert a part twice, fix one, and fasten the other face to face with the holes aligned.',
      brief:
        'Assemblies position part instances. The first instance is fixed as the ground; every other instance is mated to something. You will insert the same flange twice and fasten them together, the simplest complete assembly.',
      skills: { introduces: ['assembly-basics', 'fastened-mate'], practices: ['mate-connectors', 'circular-pattern', 'hole'] },
      prerequisites: ['modular-trays', 'motor-plate-connectors'],
      learningObjectives: ['Create an Assembly and insert instances.', 'Fix the ground instance.', 'Fasten two instances and orient the mate.'],
      engineeringObjectives: ['Bolt holes aligned so four M8 bolts pass straight through.'],
      onshapeConcepts: ['Assembly tab', 'Insert', 'Fix', 'Fastened mate', 'Flip primary axis / reorient secondary axis'],
      requirements: ['Flange Ø{{dim:D}} × {{dim:t}}, Ø{{dim:bore}} bore, {{dim:nh}} × Ø{{dim:hd}} holes on a Ø{{dim:pcd}} circle.', 'Two instances face to face, holes aligned.'],
      dimensions: d.list,
      constraints: ['Exactly one fixed instance.'],
      steps: steps(
        ['Flange part', 'In a Part Studio: Ø{{dim:D}} disk {{dim:t}} thick, Ø{{dim:bore}} bore, one Ø{{dim:hd}} hole on the Ø{{dim:pcd}} circle, circular pattern {{dim:nh}}×.'],
        ['Assembly', 'Tab bar **+** → **Create Assembly**. Press [[I]] (Insert), pick the flange and click to place it twice. {{skill:assembly-basics}}'],
        ['Ground', 'Right-click the first instance → **Fix**.'],
        ['Fasten', 'Press [[M]] (Fastened mate). Hover the second flange\'s front face and pick the center connector; then the first flange\'s back face center. Use **Flip primary axis** so the faces meet, and **Reorient secondary axis** until the holes line up. {{skill:fastened-mate}}'],
        ['Verify', 'Drag the second flange: it cannot move. Measure between the two outer faces.'],
      ),
      hints: [
        'Every assembly needs one grounded instance; everything else is mated to it.',
        'Fix the first flange, fasten the second to it face to face.',
        'Fastened mate with face-center connectors; flip and reorient until the faces touch and holes align.',
        'If the flanges overlap instead of touching, flip the primary axis. If holes are 45° off, reorient the secondary axis.',
      ],
      commonMistakes: mistakes(['Dragging instances into place instead of mating.', 'Dragged positions are lost; mates define position.'], ['Both instances fixed.', 'Fix one, mate the other.']),
      checklist: checklist(['One fixed instance.', 'One fastened mate.', 'Holes aligned.'], ['Outer face distance measured.']),
      evidence: [
        countEvidence('instances', 'Instances in the assembly', { expected: 2 }, 'Count the instances list.'),
        countEvidence('mates', 'Mates', { expected: 1 }, 'Count the mate features.'),
        lengthEvidence('stack', 'Distance between the outer faces', { expected: 2 * v.t, absTol: 0.01 }, 'Measure between the two outer faces.'),
      ],
      extensions: ['Insert M8 bolts from Standard content and fasten one; Replicate it to the other holes (next projects cover both).'],
      solution: 'A flange Part Studio, an Assembly with two instances, the first Fixed, the second joined by one Fastened mate between face-center connectors, flipped to face the first and reoriented until the holes align. The stack is 2 × {{dim:t}} thick.',
      checks: [check(v.pcd + v.hd < v.D - 4, 'Holes 2 mm inside the rim.'), check(v.pcd - v.hd > v.bore + 4, 'Holes 2 mm outside the bore.')],
      related: ['clevis-lever'],
    }),
  );
}

/* P79 ─ Clevis, Pin and Lever */
{
  const d = dims({
    slot: L(12.4, 'Clevis slot width'),
    lt: L(12, 'Lever thickness'),
    pin: L(6, 'Pin diameter'),
    hole: L(6.1, 'Pin holes'),
    ang: A(30, 'Test angle'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'clevis-lever',
      title: 'Clevis, Pin and Lever',
      module: 'assemblies',
      type: 'assembly',
      independence: 'guided',
      difficulty: 5,
      minutes: 40,
      parts: 3,
      summary: 'A revolute mate lets the lever swing about the pin and nothing else.',
      brief:
        'A lever pinned in a clevis has exactly one degree of freedom: rotation about the pin axis. A Revolute mate states that directly. Setting the mate to a value is also how you pose mechanisms precisely instead of dragging.',
      skills: { introduces: ['revolute-mate'], practices: ['assembly-basics', 'fastened-mate', 'mate-connectors'] },
      prerequisites: ['flange-assembly'],
      learningObjectives: ['Create a Revolute mate.', 'Set a mate to an exact angle.', 'Understand which mate removes which freedom.'],
      engineeringObjectives: ['{{dim:lt}} lever in a {{dim:slot}} slot: 0.2 mm clearance per side.'],
      onshapeConcepts: ['Revolute mate', 'Fastened mate', 'Mate value'],
      requirements: ['Clevis with a {{dim:slot}} slot and a Ø{{dim:hole}} cross hole.', 'Lever {{dim:lt}} thick with a Ø{{dim:hole}} hole; Ø{{dim:pin}} pin.', 'Pin fastened to the clevis; lever revolute about the pin axis.'],
      dimensions: d.list,
      constraints: ['The lever has exactly one degree of freedom.'],
      steps: steps(
        ['Parts', 'Model the clevis (a block with a slot and cross hole), the lever (a bar with a rounded end and hole) and the pin in one Part Studio.'],
        ['Insert and ground', 'Insert all three into an Assembly; Fix the clevis.'],
        ['Pin', 'Fastened mate: pin axis to the clevis hole axis, pin centered in the clevis.'],
        ['Lever', '**Revolute** mate: lever hole axis to the clevis hole axis, lever mid-plane to the slot mid-plane. {{skill:revolute-mate}}'],
        ['Pose it', 'Edit the revolute and type {{dim:ang}} as its angle. Measure the angle between the lever top face and the clevis top face.'],
      ),
      hints: [
        'Name the motion you want before you pick a mate.',
        'The lever rotates about one axis: that is a revolute.',
        'Fix clevis, Fasten pin, Revolute lever (hole axis + mid-plane).',
        'If the lever slides along the pin, its connector is on a hole edge rather than the mid-plane; choose the connector at the hole\'s middle.',
      ],
      commonMistakes: mistakes(['Using a Cylindrical mate.', 'It allows sliding along the pin too.']),
      checklist: checklist(['Clevis fixed.', 'Lever only rotates.'], ['Angle measured at {{dim:ang}}.']),
      evidence: [countEvidence('instances', 'Instances', { expected: 3 }, 'Count instances.'), countEvidence('mates', 'Mates', { expected: 2 }, 'Fastened + Revolute.'), angleEvidence('angle', 'Measured lever angle', { expected: v.ang, absTol: 0.1 }, 'Measure between the lever and clevis top faces.')],
      extensions: ['Add Mate limits to the revolute so the lever stops at 0° and 90° (next module practises limits).'],
      solution: 'Clevis fixed; pin fastened into the clevis hole; lever joined with one Revolute mate using connectors at the middle of the lever hole and the clevis hole. Typing {{dim:ang}} in the mate poses the lever exactly.',
      checks: [check(v.slot > v.lt && v.slot - v.lt <= 0.6, 'Slot clearance between 0 and 0.6 mm.'), check(v.hole > v.pin, 'Holes clear the pin.')],
      related: ['flange-assembly', 'linear-carriage'],
    }),
  );
}

/* P80 ─ Linear Carriage on Twin Rods */
{
  const d = dims({
    rod: L(8, 'Rod diameter'),
    rl: L(240, 'Rod length'),
    bt: L(20, 'End block thickness'),
    cl: L(50, 'Carriage length along the rods'),
    sp: L(40, 'Rod spacing'),
  });
  const v = d.v;
  const travel = v.rl - 2 * v.bt - v.cl;
  P.push(
    project({
      slug: 'linear-carriage',
      title: 'Linear Carriage on Twin Rods',
      module: 'assemblies',
      type: 'assembly',
      independence: 'guided',
      difficulty: 6,
      minutes: 45,
      parts: 5,
      summary: 'Slider versus Cylindrical: choose the mate that leaves exactly the motion you want.',
      brief:
        'A carriage on two rods moves along them and nothing else. Try a Cylindrical mate first and watch the carriage spin around the rod; replace it with a Slider and it only translates. Picking the mate that removes exactly the right freedoms is the core assembly skill.',
      skills: { introduces: ['slider-cylindrical'], practices: ['fastened-mate', 'assembly-basics', 'mate-connectors'] },
      prerequisites: ['clevis-lever'],
      learningObjectives: ['Compare Cylindrical and Slider mates.', 'Avoid redundant mates.', 'Compute available travel.'],
      engineeringObjectives: ['Available travel = rod length − two end blocks − carriage length.'],
      onshapeConcepts: ['Slider mate', 'Cylindrical mate', 'Fastened mate'],
      requirements: ['Two Ø{{dim:rod}} × {{dim:rl}} rods, {{dim:sp}} apart, held by two {{dim:bt}}-thick end blocks flush with the rod ends.', 'Carriage {{dim:cl}} long with two bores, moving along the rods only.'],
      dimensions: d.list,
      constraints: ['The carriage has one degree of freedom.'],
      steps: steps(
        ['Parts', 'End block (two Ø{{dim:rod}} holes {{dim:sp}} apart), rod, carriage (two Ø{{dim:rod}}.2 bores {{dim:sp}} apart, {{dim:cl}} long).'],
        ['Frame', 'Fix one end block; fasten both rods into it flush; fasten the second end block at the other rod ends.'],
        ['Try Cylindrical', 'Mate the carriage to one rod with a **Cylindrical** mate and drag it: it slides and spins around the rod. Delete that mate.'],
        ['Slider', 'Use a **Slider** mate between one carriage bore and its rod. Now it only slides. The second rod needs no mate: it would be redundant. {{skill:slider-cylindrical}}'],
        ['Travel', 'Measure the gap between the end blocks and subtract the carriage length.'],
      ),
      hints: [
        'A Cylindrical mate leaves two freedoms; a Slider leaves one.',
        'One Slider fully guides the carriage; the second rod is physically a guide but not needed as a mate.',
        'Fix block, Fasten rods and second block, Slider on the carriage.',
        'If the assembly reports conflicts, you mated the carriage to both rods; remove the second mate.',
      ],
      commonMistakes: mistakes(['Mating the carriage to both rods.', 'Redundant mates can conflict; one Slider is enough.']),
      checklist: checklist(['Carriage only translates.', 'No redundant mates.'], ['Travel computed.']),
      evidence: [countEvidence('instances', 'Instances', { expected: 5 }, 'Two blocks, two rods, one carriage.'), lengthEvidence('travel', 'Available carriage travel', { expected: travel, absTol: 0.05 }, 'Gap between the end blocks minus the carriage length.')],
      extensions: ['Add mate limits so the carriage stops 2 mm short of each end block.'],
      solution: 'End block fixed, rods and second block fastened, carriage on one Slider mate. The travel is {{dim:rl}} − 2 × {{dim:bt}} − {{dim:cl}}.',
      checks: [check(travel > 0, 'Positive travel.')],
      related: ['clevis-lever', 'window-latch'],
    }),
  );
}

/* P81 ─ Window Latch with Pin Slot and Planar Mates */
{
  const d = dims({
    sl: L(40, 'Slot length (overall)'),
    sw: L(6.2, 'Slot width'),
    pin: L(6, 'Pin diameter'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'window-latch',
      title: 'Window Latch with Pin Slot and Planar Mates',
      module: 'assemblies',
      type: 'assembly',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      parts: 2,
      summary: 'A latch that slides along a slot and rotates about its pin, built from Planar and Pin slot mates.',
      brief:
        'Not every motion is a single axis. A latch pinned in a slot can slide and turn at the same time while staying flat on the plate. Planar keeps it flat; Pin slot keeps the pin in the slot. Two mates, exactly the right freedoms.',
      skills: { introduces: ['other-mates'], practices: ['slider-cylindrical', 'revolute-mate', 'assembly-basics'] },
      prerequisites: ['linear-carriage'],
      learningObjectives: ['Use a Planar mate to keep parts flat on each other.', 'Use a Pin slot mate.', 'Combine mates to get compound motion.'],
      engineeringObjectives: ['The latch slides {{dim:sl}} − {{dim:sw}} along the slot and rotates freely.'],
      onshapeConcepts: ['Planar mate', 'Pin slot mate', 'Width mate (extension)'],
      requirements: ['Base plate with a {{dim:sl}} × {{dim:sw}} slot.', 'Latch bar with a Ø{{dim:pin}} pin underneath.', 'Latch flat on the plate, pin in the slot.'],
      dimensions: d.list,
      constraints: ['Exactly two mates on the latch.'],
      steps: steps(
        ['Parts', 'Base plate with a slot (Slot tool); latch bar with a pin extruded from its underside.'],
        ['Ground', 'Insert both; Fix the base.'],
        ['Planar', '**Planar** mate: latch underside to plate top. Drag: it slides and rotates in the plane.'],
        ['Pin slot', '**Pin slot** mate: the pin to the slot. Now the pin stays in the slot while the latch still turns. {{skill:other-mates}}'],
        ['Check', 'Drag the latch through its full range and count its mates.'],
      ),
      hints: [
        'List the freedoms first: slide along the slot, rotate about the pin, stay on the plate.',
        'Planar gives the plane; Pin slot restricts the pin to the slot.',
        'Planar (faces) + Pin slot (pin cylinder to slot).',
        'If the latch lifts off, the Planar mate is missing or on the wrong faces.',
      ],
      commonMistakes: mistakes(['Using Slider plus Revolute on two helper parts.', 'Pin slot does it in one mate.']),
      checklist: checklist(['Planar + Pin slot.', 'Latch slides and turns.'], ['Mates counted.']),
      evidence: [countEvidence('mates', 'Mates on the latch', { expected: 2 }, 'Count the latch\'s mates.'), lengthEvidence('slot', 'Pin travel along the slot', { expected: v.sl - v.sw, absTol: 0.05 }, 'Slot length minus slot width (the pin center path).')],
      extensions: ['Add a Width mate so a second part stays centered between two guide rails.'],
      solution: 'Base fixed; latch joined by a Planar mate (underside to plate) and a Pin slot mate (pin to slot). The pin center can travel {{dim:sl}} − {{dim:sw}} along the slot.',
      checks: [check(v.sw > v.pin, 'Slot clears the pin.')],
      related: ['linear-carriage'],
    }),
  );
}

/* P82 ─ Bearing Block with Standard Hardware */
{
  const d = dims({
    hb: L(8, 'Pillow block base thickness'),
    pt: L(6, 'Mounting plate thickness'),
    wt: L(1, 'Washer thickness (ISO 7089, 5 mm)'),
    nh: L(4.7, 'Nut height (ISO 4032 M5)'),
    sl: L(25, 'Screw length'),
  });
  const v = d.v;
  const grip = v.hb + v.pt + 2 * v.wt + v.nh;
  P.push(
    project({
      slug: 'bearing-block-assembly',
      title: 'Bearing Block with Standard Hardware',
      module: 'assemblies',
      type: 'assembly',
      independence: 'partial',
      difficulty: 6,
      minutes: 50,
      parts: 10,
      summary: 'Standard screws, washers and nuts from the library, placed once and replicated.',
      brief:
        'Never model a bolt. Standard content supplies ISO and ANSI hardware in every size, with correct geometry and properties for the bill of materials. You place one screw stack, then Replicate places the others on every matching hole.',
      skills: { introduces: ['standard-content', 'assembly-organization'], practices: ['fastened-mate', 'assembly-basics'] },
      prerequisites: ['window-latch', 'pillow-block'],
      learningObjectives: ['Insert standard hardware.', 'Choose a screw length from the stack-up.', 'Replicate and Group instances.'],
      engineeringObjectives: ['Screw long enough to engage the full nut: at least {{dim:hb}} + {{dim:pt}} + 2 × {{dim:wt}} + {{dim:nh}}.'],
      onshapeConcepts: ['Insert → Standard content', 'Fastened mate', 'Replicate', 'Group'],
      requirements: ['Pillow block (P-054) on a plate {{dim:pt}} thick.', 'Two M5 socket head cap screws (ISO 4762), two washers each (ISO 7089) and two nuts (ISO 4032).', 'Screw length {{dim:sl}}.'],
      dimensions: d.list,
      constraints: ['Hardware from Standard content only; the second stack placed with Replicate.'],
      steps: steps(
        ['Milestone 1: parts in place', 'Insert the pillow block and a plate with matching holes; fix the plate; fasten the block.'],
        ['Milestone 2: one screw stack', 'From Standard content: M5 × {{dim:sl}} cap screw, two washers, one nut, fastened on one hole.'],
        ['Milestone 3: replicate and check', 'Replicate the stack to the second hole; Group plate and block; count instances.'],
      ),
      hints: [
        'Stack up everything the screw passes through, then add the nut height.',
        'Place one complete stack, then Replicate it.',
        'Insert → Standard content → ISO → socket head cap screw M5 × {{dim:sl}}; Replicate onto the other hole.',
        'Grip needed: {{dim:hb}} + {{dim:pt}} + 2 × {{dim:wt}} + {{dim:nh}} = 20.4 mm, so {{dim:sl}} leaves about two threads beyond the nut.',
      ],
      commonMistakes: mistakes(['Screw too short to engage the nut.', 'Do the stack-up before choosing the length.'], ['Placing each screw by hand.', 'Replicate follows matching holes.']),
      checklist: checklist(['Hardware from Standard content.', 'Second stack via Replicate.'], ['Instances counted.']),
      evidence: [countEvidence('instances', 'Instances in the assembly', { expected: 10 }, 'Block, plate, 2 screws, 4 washers, 2 nuts.'), lengthEvidence('grip', 'Required grip length (your stack-up)', { expected: grip, absTol: 0.05 }, 'Sum of block base, plate, two washers and nut.')],
      extensions: ['Swap the nuts for tapped holes in a thicker plate and change the screw length accordingly.'],
      solution: 'Plate fixed, block fastened, one stack (ISO 4762 M5 × {{dim:sl}}, two ISO 7089 washers, ISO 4032 nut) placed and replicated. Grip = {{dim:hb}} + {{dim:pt}} + 2 × {{dim:wt}} + {{dim:nh}}.',
      checks: [check(v.sl >= grip + 2, 'Screw at least two threads past the nut.')],
      related: ['pillow-block', 'flange-assembly'],
    }),
  );
}

/* P83 ─ Find the Clashes */
{
  const d = dims({
    inner: L(76, 'Box inside length'),
    plugL: L(76.6, 'Plug length as modeled (wrong)'),
    pcbL: L(76.4, 'PCB length as modeled (wrong)'),
    fixPlug: L(75.6, 'Correct plug length'),
    fixPcb: L(75, 'Correct PCB length'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'find-the-clashes',
      title: 'Find the Clashes',
      module: 'assemblies',
      type: 'assembly',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      parts: 3,
      summary: 'Interference detection finds the parts that overlap before anyone orders them.',
      brief:
        'CAD lets two parts occupy the same space; reality does not. Interference detection shows overlapping volumes in red. You will build an enclosure with two deliberate mistakes, find both with the tool, and fix them.',
      skills: { introduces: ['interference'], practices: ['in-context-design', 'assembly-basics', 'fastened-mate'] },
      prerequisites: ['bearing-block-assembly', 'in-context-lid'],
      learningObjectives: ['Run Interference detection.', 'Trace a clash to its cause.', 'Confirm a fix with a second check.'],
      engineeringObjectives: ['Zero interferences in the final assembly.'],
      onshapeConcepts: ['Interference detection', 'Section view', 'Measure'],
      requirements: ['Box ({{dim:inner}} inside), lid plug {{dim:plugL}} long, PCB {{dim:pcbL}} long, as a starting point.', 'Find both clashes, then fix the plug to {{dim:fixPlug}} and the PCB to {{dim:fixPcb}}.'],
      dimensions: d.list,
      constraints: ['Use the tool, not visual inspection.'],
      steps: steps(
        ['Build it wrong', 'Box with a {{dim:inner}} inside length, a lid whose plug is {{dim:plugL}} long, and a PCB {{dim:pcbL}} long, all fastened in place in an Assembly.'],
        ['Detect', 'Bottom-right analysis tools → **Interference detection**, select all three parts. Two interferences are listed in red. {{skill:interference}}'],
        ['Diagnose', 'Section view [[Shift+X]] through each clash; Measure the overlap.'],
        ['Fix', 'Plug to {{dim:fixPlug}} (0.2 per side clearance), PCB to {{dim:fixPcb}}. Run the check again: none.'],
      ),
      hints: [
        'Assume nothing fits until the tool says so.',
        'Run Interference detection on all parts, then fix each reported pair.',
        'Analysis tools → Interference detection; Section view to see why.',
        'The plug is 0.3 too long per side; the PCB 0.2 too long per side.',
      ],
      commonMistakes: mistakes(['Checking only by eye.', 'Tenths of a millimetre are invisible on screen.']),
      checklist: checklist(['Two clashes found.', 'Both fixed.'], ['Second check shows no interference.']),
      evidence: [countEvidence('before', 'Interferences found at first', { expected: 2 }, 'Count the entries in the dialog.'), countEvidence('after', 'Interferences after fixing', { min: 0, max: 0 }, 'Run it again after the fix.')],
      extensions: ['Add a screw that is 2 mm too long into a blind hole and catch it the same way.'],
      solution: 'Interference detection lists the plug-to-box and PCB-to-box overlaps. Reducing the plug to {{dim:fixPlug}} and the PCB to {{dim:fixPcb}} leaves clearance and the second check is clean.',
      checks: [check(v.plugL > v.inner && v.pcbL > v.inner, 'Both starting sizes really do interfere.'), check(v.fixPlug < v.inner && v.fixPcb < v.inner, 'Fixed sizes clear.')],
      related: ['in-context-lid'],
    }),
  );
}

/* P84 ─ Desk Lamp Arm with Mate Limits */
{
  const d = dims({
    a1: L(200, 'Lower arm, pivot to pivot'),
    a2: L(180, 'Upper arm, pivot to pivot'),
    s1: A(20, 'Shoulder minimum angle'),
    s2: A(80, 'Shoulder maximum angle'),
    e1: A(-90, 'Elbow minimum angle'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'lamp-arm-limits',
      title: 'Desk Lamp Arm with Mate Limits',
      module: 'assemblies',
      type: 'assembly',
      independence: 'partial',
      difficulty: 6,
      minutes: 45,
      parts: 4,
      summary: 'Revolute mates with limits so the arm moves only through its real range.',
      brief:
        'Real joints have stops. Mate limits give a revolute a minimum and maximum angle, so dragging never shows impossible poses and measurements at the extremes are real.',
      skills: { introduces: ['mate-limits'], practices: ['revolute-mate', 'assembly-basics'] },
      prerequisites: ['find-the-clashes'],
      learningObjectives: ['Add limits to revolute mates.', 'Measure at a limit.'],
      engineeringObjectives: ['Head pivot never closer than √({{dim:a1}}² + {{dim:a2}}²) at the elbow limit.'],
      onshapeConcepts: ['Revolute mate', 'Limits'],
      requirements: ['Base, lower arm {{dim:a1}}, upper arm {{dim:a2}}, head.', 'Shoulder limited {{dim:s1}} to {{dim:s2}}; elbow limited {{dim:e1}} to 0°.'],
      dimensions: d.list,
      constraints: ['Every revolute has limits.'],
      steps: steps(
        ['Milestone 1: arms', 'Simple link parts with pivot holes {{dim:a1}} and {{dim:a2}} apart; base and head.'],
        ['Milestone 2: limits', 'Revolutes at shoulder, elbow and head; limits on shoulder and elbow.'],
        ['Milestone 3: measure', 'Drag the elbow to its {{dim:e1}} limit; measure base pivot to head pivot.'],
      ),
      hints: [
        'A limit belongs to a mate, not a part.',
        'Add the revolutes first, then edit each one to set its limits.',
        'Revolute → Limits → min and max angle.',
        'At the elbow limit the two arms are at right angles: the pivot distance is the hypotenuse.',
      ],
      commonMistakes: mistakes(['Limits in the wrong direction.', 'Check which way the angle is measured by typing a value first.']),
      checklist: checklist(['Limits on shoulder and elbow.'], ['Distance measured at the limit.']),
      evidence: [lengthEvidence('reach', 'Base pivot to head pivot at the elbow limit', { expected: Math.hypot(v.a1, v.a2), absTol: 0.1 }, 'Measure between the two pivot axes.'), countEvidence('limits', 'Mates with limits', { min: 2 }, 'Count limited mates.')],
      extensions: ['Add a counterbalance spring as a simple cylinder between two points and check it never collides at the limits.'],
      solution: 'Three revolutes; the shoulder limited {{dim:s1}}–{{dim:s2}}, the elbow {{dim:e1}}–0°. At the elbow limit the arms are perpendicular, so the pivot distance is √({{dim:a1}}² + {{dim:a2}}²).',
      checks: [check(v.s1 < v.s2, 'Limit order.')],
      related: ['clevis-lever'],
    }),
  );
}

/* ═══════════════════════════ 3.5 Motion ═══════════════════════════ */

/* P85 ─ Rack and Pinion */
{
  const d = dims({
    pd: L(40, 'Pinion pitch diameter'),
    turn: A(90, 'Test rotation'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'rack-pinion',
      title: 'Rack and Pinion Relation',
      module: 'motion',
      type: 'assembly',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      parts: 3,
      summary: 'Link a rotation to a translation so turning the pinion drives the rack.',
      brief:
        'Mates set what can move; relations set how motions are linked. A Rack and pinion relation ties the pinion\'s revolute to the rack\'s slider: one turn moves the rack one pitch circumference. The teeth are left off here on purpose; the relation carries the motion.',
      skills: { introduces: ['mate-relations'], practices: ['revolute-mate', 'slider-cylindrical'] },
      prerequisites: ['lamp-arm-limits'],
      learningObjectives: ['Create a Rack and pinion relation.', 'Predict travel per revolution.'],
      engineeringObjectives: ['Travel per revolution = π × {{dim:pd}}.'],
      onshapeConcepts: ['Revolute', 'Slider', 'Relations → Rack and pinion'],
      requirements: ['Pinion (Ø{{dim:pd}} pitch cylinder) on a revolute; rack bar on a slider tangent to it.', 'Rack and pinion relation between them.'],
      dimensions: d.list,
      constraints: ['Simplified: no teeth.'],
      steps: steps(
        ['Parts and mates', 'Base (fixed), pinion on a Revolute, rack on a Slider along X, its face touching the pitch cylinder.'],
        ['Relation', 'Assembly toolbar → **Relations** → **Rack and pinion**: select the pinion revolute and the rack slider. Set it so one turn moves the rack π × {{dim:pd}} (a pitch diameter of {{dim:pd}}). {{skill:mate-relations}}'],
        ['Test', 'Set the revolute to {{dim:turn}} and measure how far the rack moved.'],
      ),
      hints: [
        'A relation links two existing mates; it does not replace them.',
        'Revolute for the pinion, Slider for the rack, then the relation.',
        'Relations → Rack and pinion with the pinion\'s pitch diameter.',
        'A quarter turn moves the rack a quarter of π × {{dim:pd}}.',
      ],
      commonMistakes: mistakes(['Rack moving the wrong way.', 'Flip the direction in the relation dialog.']),
      checklist: checklist(['Relation between revolute and slider.'], ['Travel measured at {{dim:turn}}.']),
      evidence: [lengthEvidence('travel', 'Rack travel for a {{dim:turn}} turn', { expected: ((PI * v.pd) * v.turn) / 360, absTol: 0.05 }, 'Measure the rack position before and after.')],
      extensions: ['Add real teeth with a gear generator from the Onshape feature library and compare.'],
      solution: 'Pinion revolute, rack slider, one Rack and pinion relation with a {{dim:pd}} pitch diameter. A {{dim:turn}} turn moves the rack π × {{dim:pd}} / 4.',
      checks: [check(v.pd > 10, 'Realistic pinion.')],
      related: ['vise-screw', 'gear-train'],
    }),
  );
}

/* P86 ─ Animate a Drawer */
{
  const d = dims({
    stroke: L(300, 'Drawer opening stroke'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'drawer-animation',
      title: 'Animate a Drawer and Save Named Positions',
      module: 'motion',
      type: 'assembly',
      independence: 'guided',
      difficulty: 5,
      minutes: 30,
      parts: 2,
      summary: 'A limited slider, an animation between its limits, and two named positions.',
      brief:
        'Showing how something moves is part of engineering communication. Animate drives a mate between values; Named positions store poses like "Closed" and "Open" that you can return to and use in drawings.',
      skills: { introduces: ['animation'], practices: ['slider-cylindrical', 'mate-limits'] },
      prerequisites: ['rack-pinion'],
      learningObjectives: ['Animate a mate.', 'Save and restore named positions.'],
      engineeringObjectives: ['Drawer opens {{dim:stroke}} and no further.'],
      onshapeConcepts: ['Slider with limits', 'Animate', 'Named positions'],
      requirements: ['Cabinet (fixed) and drawer on a Slider limited 0 to {{dim:stroke}}.', 'Named positions "Closed" and "Open".'],
      dimensions: d.list,
      constraints: ['Positions stored, not just dragged.'],
      steps: steps(
        ['Slider with limits', 'Drawer on a Slider into the cabinet; limits 0 and {{dim:stroke}}.'],
        ['Animate', 'Right-click the slider → **Animate**: from 0 to {{dim:stroke}}. {{skill:animation}}'],
        ['Named positions', 'Named positions panel: save "Closed" at 0 and "Open" at {{dim:stroke}}. Switch between them.'],
        ['Measure', 'At "Open", measure how far the drawer front stands out.'],
      ),
      hints: [
        'Animation drives an existing mate; limits define the range.',
        'Limit the slider first, then animate it, then save poses.',
        'Right-click mate → Animate; Named positions panel → add.',
        'If the drawer passes through the back, the lower limit is on the wrong side; swap the limit direction.',
      ],
      commonMistakes: mistakes(['Unlimited slider.', 'The animation then has no meaningful end.']),
      checklist: checklist(['Two named positions.', 'Animation plays.'], ['Stroke measured.']),
      evidence: [countEvidence('positions', 'Named positions', { expected: 2 }, 'Count the entries in the panel.'), lengthEvidence('stroke', 'Drawer travel at "Open"', { expected: v.stroke, absTol: 0.05 }, 'Measure the drawer front between the two positions.')],
      extensions: ['Add a second drawer and animate both with a Linear relation.'],
      solution: 'A Slider limited 0–{{dim:stroke}}, animated from the mate context menu, with "Closed" and "Open" saved as named positions.',
      checks: [check(v.stroke > 0, 'Positive stroke.')],
      related: ['rack-pinion'],
    }),
  );
}

/* P87 ─ Four-Bar Linkage */
{
  const d = dims({
    a: L(40, 'Crank (input) length'),
    b: L(120, 'Coupler length'),
    c: L(100, 'Rocker length'),
    g: L(110, 'Ground (pivot spacing)'),
  });
  const v = d.v;
  const rockerAngle = (r: number) => deg(Math.acos((v.g * v.g + v.c * v.c - r * r) / (2 * v.g * v.c)));
  const swing = rockerAngle(v.a + v.b) - rockerAngle(v.b - v.a);
  const s = Math.min(v.a, v.b, v.c, v.g);
  const l = Math.max(v.a, v.b, v.c, v.g);
  const sum = v.a + v.b + v.c + v.g;
  P.push(
    project({
      slug: 'four-bar',
      title: 'Four-Bar Linkage',
      module: 'motion',
      type: 'assembly',
      independence: 'partial',
      difficulty: 7,
      minutes: 55,
      parts: 4,
      summary: 'A crank-rocker whose rocker swing you predict on paper and confirm in the assembly.',
      brief:
        'Four links and four pins make most of the mechanisms around you. Whether the input can turn all the way round is decided by the Grashof condition; the rocker\'s swing follows from triangle geometry. Predict both, then build and measure.',
      skills: { introduces: ['mechanism-design'], practices: ['revolute-mate', 'animation', 'layout-sketches'] },
      prerequisites: ['drawer-animation'],
      learningObjectives: ['Check the Grashof condition.', 'Find the rocker extremes where crank and coupler line up.', 'Measure motion in an assembly.'],
      engineeringObjectives: ['Crank rotates fully; rocker swings through the predicted angle.'],
      onshapeConcepts: ['Revolute mates', 'Animate', 'Measure (angle)'],
      requirements: ['Links: crank {{dim:a}}, coupler {{dim:b}}, rocker {{dim:c}}, ground {{dim:g}} (pivot to pivot).', 'Crank fully rotatable (s + l ≤ p + q).', 'Measure the rocker swing between its two extremes.'],
      dimensions: d.list,
      constraints: ['Four revolutes; ground fixed.'],
      steps: steps(
        ['Milestone 1: predict', 'Check s + l ≤ p + q; compute the rocker angle when crank and coupler are straight out ({{dim:a}} + {{dim:b}}) and folded ({{dim:b}} − {{dim:a}}).'],
        ['Milestone 2: build', 'Link parts with pivot holes; ground fixed; four revolutes.'],
        ['Milestone 3: measure', 'Animate the crank; find both rocker extremes; measure the angle between them.'],
      ),
      hints: [
        'The rocker stops and reverses exactly when the crank and coupler are in line.',
        'Use the law of cosines in the triangle ground–rocker–(crank + coupler).',
        'cos φ = (g² + c² − r²) / (2gc) with r = {{dim:a}} + {{dim:b}} and r = {{dim:b}} − {{dim:a}}.',
        'Swing = difference of the two angles, about 54.7°.',
      ],
      commonMistakes: mistakes(['Measuring the swing at arbitrary crank angles.', 'Extremes occur only when crank and coupler align.']),
      checklist: checklist(['Grashof checked on paper.', 'Crank turns fully.'], ['Swing measured.']),
      evidence: [angleEvidence('swing', 'Rocker swing angle', { expected: swing, absTol: 0.3 }, 'Difference between the two extreme rocker angles.')],
      extensions: ['Change the ground to 150 and check the Grashof condition again: can the crank still turn fully?'],
      solution: 'Shortest {{dim:a}} + longest {{dim:b}} = 160 ≤ {{dim:c}} + {{dim:g}} = 210, so the crank turns fully. The rocker angle at O4 is acos((g² + c² − r²)/(2gc)) with r = 160 and r = 80, giving about 99.2° and 44.5°: a swing of about 54.7°.',
      checks: [check(s + l <= sum - s - l, 'Grashof condition holds.'), check(s === v.a, 'The crank is the shortest link.')],
      related: ['drawer-animation', 'crank-slider'],
    }),
  );
}

/* P88 ─ Bench Vise Screw */
{
  const d = dims({
    lead: L(2, 'Screw lead (Tr10 × 2, single start)'),
    turns: N(5, 'Handle turns'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'vise-screw',
      title: 'Bench Vise Screw Relation',
      module: 'motion',
      type: 'assembly',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      parts: 3,
      summary: 'A Screw relation on a cylindrical mate: turns in, millimetres out.',
      brief:
        'A lead screw converts rotation into slow, strong translation. In Onshape the screw\'s cylindrical mate gets a Screw relation with the lead, so turning the handle moves the jaw by the lead per turn.',
      skills: { practices: ['mate-relations', 'slider-cylindrical', 'assembly-basics'] },
      prerequisites: ['four-bar'],
      learningObjectives: ['Apply a Screw relation.', 'Relate lead, turns and travel.'],
      engineeringObjectives: ['{{dim:turns}} turns move the jaw {{dim:turns}} × {{dim:lead}}.'],
      onshapeConcepts: ['Cylindrical mate', 'Relations → Screw', 'Slider'],
      requirements: ['Fixed jaw body, moving jaw on a Slider, screw on a Cylindrical mate through the fixed body.', 'Screw relation with a {{dim:lead}} lead; jaw fastened to the screw end so it follows.'],
      dimensions: d.list,
      constraints: ['Lead from the thread designation.'],
      steps: steps(
        ['Mates', 'Body fixed; screw on a Cylindrical mate through the body\'s threaded hole; jaw on a Slider along the screw axis, linked to the screw so it moves with it.'],
        ['Screw relation', 'Relations → **Screw**: select the screw\'s cylindrical mate and enter a lead of {{dim:lead}} per revolution.'],
        ['Test', 'Rotate the screw {{dim:turns}} turns (1800°) and measure the jaw travel.'],
      ),
      hints: [
        'Lead is the distance moved per revolution.',
        'Screw relation on the cylindrical mate; the jaw follows the screw.',
        'Relations → Screw, lead {{dim:lead}}.',
        'Travel = turns × lead.',
      ],
      commonMistakes: mistakes(['Using the pitch of a multi-start thread as the lead.', 'For a single-start thread, lead = pitch.']),
      checklist: checklist(['Screw relation applied.'], ['Travel measured.']),
      evidence: [lengthEvidence('travel', 'Jaw travel after the test turns', { expected: v.turns * v.lead, absTol: 0.02 }, 'Measure the jaw before and after.')],
      extensions: ['Add a Gear relation driving the screw from a handwheel with a 2:1 ratio and predict the new travel per handwheel turn.'],
      solution: 'The screw sits on a Cylindrical mate with a Screw relation of lead {{dim:lead}}; the jaw follows it on a Slider. {{dim:turns}} turns move it {{dim:turns}} × {{dim:lead}}.',
      checks: [check(v.lead > 0, 'Positive lead.')],
      related: ['rack-pinion'],
    }),
  );
}

/* P89 ─ Two-Stage Gear Train */
{
  const d = dims({
    z1: N(12, 'Stage 1 pinion teeth'),
    z2: N(36, 'Stage 1 gear teeth'),
    z3: N(12, 'Stage 2 pinion teeth'),
    z4: N(48, 'Stage 2 gear teeth'),
    m: L(1, 'Module'),
  });
  const v = d.v;
  const ratio = (v.z2 / v.z1) * (v.z4 / v.z3);
  P.push(
    project({
      slug: 'gear-train',
      title: 'Two-Stage Gear Train',
      module: 'motion',
      type: 'assembly',
      independence: 'partial',
      difficulty: 7,
      minutes: 50,
      parts: 5,
      summary: 'Two gear relations in series: a 12:1 reduction you can predict and measure.',
      brief:
        'Gear trains multiply: the overall ratio is the product of the stages. With module {{dim:m}}, pitch diameters equal tooth counts in millimetres, and center distances follow. Build it with pitch cylinders and Gear relations, then check the output angle.',
      skills: { practices: ['mate-relations', 'mechanism-design', 'revolute-mate', 'fastened-mate'] },
      prerequisites: ['vise-screw'],
      learningObjectives: ['Compute a compound ratio.', 'Set center distances from module and teeth.', 'Chain Gear relations.'],
      engineeringObjectives: ['Overall ratio (z2/z1)(z4/z3).'],
      onshapeConcepts: ['Revolute mates', 'Relations → Gear', 'Fastened (compound shaft)'],
      requirements: ['Pitch diameters m × z; centers (z1 + z2) × m / 2 and (z3 + z4) × m / 2 apart.', 'Stage 1 gear and stage 2 pinion on the same shaft (fastened).', 'Two Gear relations.'],
      dimensions: d.list,
      constraints: ['Simplified pitch cylinders, no teeth.'],
      steps: steps(
        ['Milestone 1: layout', 'Center distances from the module and tooth counts.'],
        ['Milestone 2: assembly', 'Three shafts on revolutes; compound pair fastened; two Gear relations with ratios z2/z1 and z4/z3.'],
        ['Milestone 3: test', 'Turn the input 360°; measure the output rotation.'],
      ),
      hints: [
        'Each stage divides the speed by its tooth ratio.',
        'Put the stage-1 gear and stage-2 pinion on one shaft so they turn together.',
        'Gear relation 1: 36/12; Gear relation 2: 48/12.',
        'Output turns 360° / 12 = 30° per input turn.',
      ],
      commonMistakes: mistakes(['Adding ratios instead of multiplying.', 'Stages multiply.']),
      checklist: checklist(['Centers from m × (z1 + z2) / 2.', 'Two relations.'], ['Output angle measured.']),
      evidence: [angleEvidence('output', 'Output rotation for one input turn', { expected: 360 / ratio, absTol: 0.2 }, 'Measure the output shaft angle change.'), lengthEvidence('center1', 'Stage 1 center distance', { expected: ((v.z1 + v.z2) * v.m) / 2, absTol: 0.02 }, 'Measure between shaft axes.')],
      extensions: ['Replace the pitch cylinders with toothed gears from a gear generator and confirm the relation still drives them.'],
      solution: 'Pitch diameters {{dim:z1}}, {{dim:z2}}, {{dim:z3}}, {{dim:z4}} mm; centers 24 and 30 mm. Gear relations 3:1 and 4:1 in series give 12:1, so one input turn gives 30° at the output.',
      checks: [check(Math.abs(ratio - 12) < 1e-9, 'Overall ratio 12.')],
      related: ['rack-pinion'],
    }),
  );
}

/* P90 ─ Independent: Crank-Slider */
{
  const d = dims({
    stroke: L(60, 'Required slider stroke'),
    minRatio: N(3, 'Minimum rod-to-crank ratio'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'crank-slider',
      title: 'Independent: Crank-Slider Mechanism',
      module: 'motion',
      type: 'assembly',
      independence: 'independent',
      difficulty: 7,
      minutes: 70,
      parts: 4,
      summary: 'Size and build a crank-slider that produces a required stroke.',
      brief:
        'Engines, pumps and punches use a crank-slider: a rotating crank, a connecting rod, and a sliding piston. The stroke is twice the crank radius; the rod length decides how smooth the motion is. Size it, build it, animate it, measure the stroke.',
      skills: { applies: ['mechanism-design', 'revolute-mate', 'slider-cylindrical', 'animation'], practices: ['mate-limits'] },
      prerequisites: ['gear-train'],
      learningObjectives: ['Size a mechanism from a motion requirement.', 'Verify stroke by measurement.'],
      engineeringObjectives: ['Stroke {{dim:stroke}}; rod at least {{dim:minRatio}}× the crank radius.'],
      onshapeConcepts: ['Revolute', 'Slider', 'Animate', 'Named positions'],
      requirements: ['Stroke {{dim:stroke}}.', 'Connecting rod at least {{dim:minRatio}} × crank radius.', 'Named positions at top and bottom dead center.'],
      dimensions: d.list,
      constraints: ['In-line crank-slider (slider axis through the crank center).'],
      steps: [],
      hints: [
        'Stroke comes from the crank alone.',
        'Crank radius = stroke / 2; then choose the rod length.',
        'Crank on a revolute, rod with two revolutes, piston on a slider.',
        'Dead centers occur when crank and rod are in line; measure piston travel between them.',
      ],
      commonMistakes: mistakes(['Crank length equal to the stroke.', 'The crank radius is half the stroke.']),
      checklist: checklist(['Named positions at both dead centers.', 'Rod ratio ≥ {{dim:minRatio}}.'], ['Stroke measured.']),
      evidence: [lengthEvidence('stroke', 'Measured stroke', { expected: v.stroke, absTol: 0.05 }, 'Piston position at bottom dead center minus top dead center.')],
      extensions: ['Offset the slider axis 10 mm from the crank center and measure how the stroke and timing change.'],
      solution: 'Crank radius {{dim:stroke}} / 2 = 30 mm, rod 90 mm or longer, piston on a slider through the crank center. Dead centers are {{dim:stroke}} apart.',
      checks: [check(v.minRatio >= 3, 'Sensible rod ratio.')],
      related: ['four-bar'],
    }),
  );
}

export const level3b = P;
