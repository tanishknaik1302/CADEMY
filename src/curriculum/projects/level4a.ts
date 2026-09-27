/* LEVEL 4 · Modules 4.1 Design Intent Workshop, 4.2 Debugging Clinic */
import { L, N, check, checklist, countEvidence, dims, lengthEvidence, mistakes, project, steps, urlEvidence, volumeEvidence } from '../define';
import { circleArea } from '../geometry';
import type { EvidenceSpec, ProjectSource } from '../types';

const P: ProjectSource[] = [];

const volume = (id: string, label: string, expected: number, help: string, relTol = 0.005): EvidenceSpec => ({ id, label, kind: 'volume', expected, relTol, required: true, help });

/* ═══════════════════════════ 4.1 Design Intent Workshop ═══════════════════════════ */

/* P91 ─ Rebuild for Robustness: Bearing Mount */
{
  const d = dims({
    L: L(100, 'Plate length'),
    L2: L(120, 'Plate length after change 1'),
    W: L(70, 'Plate width'),
    t: L(8, 'Plate thickness'),
    t2: L(10, 'Plate thickness after change 2'),
    e: L(10, 'Hole inset from each edge'),
    hd: L(6.6, 'Corner holes (M6 clearance)'),
    D: L(30, 'Boss diameter'),
    D2: L(36, 'Boss diameter after change 3'),
    bh: L(15, 'Boss height above the plate'),
    bore: L(16, 'Bore through boss and plate'),
  });
  const v = d.v;
  const vol = (len: number, th: number, boss: number) => len * v.W * th - 4 * circleArea(v.hd) * th + (circleArea(boss) - circleArea(v.bore)) * v.bh - circleArea(v.bore) * th;
  P.push(
    project({
      slug: 'robust-rebuild',
      title: 'Rebuild for Robustness: Bearing Mount',
      module: 'design-intent-workshop',
      type: 'design_intent',
      independence: 'guided',
      difficulty: 6,
      minutes: 50,
      summary: 'Build a mount so three change requests regenerate cleanly, then prove it.',
      brief:
        'A model is robust when it survives change. That comes from habits: reference default planes and variables, keep holes relative to edges that carry the intent, and add cosmetic features last. You will build a bearing mount with those habits and run it through three change requests.',
      skills: { introduces: ['robust-modeling'], practices: ['design-intent', 'variables', 'parent-child', 'hole'] },
      prerequisites: ['crank-slider', 'choose-the-parent'],
      learningObjectives: ['Choose stable references.', 'Drive sizes from variables.', 'Flex a model through a series of changes.'],
      engineeringObjectives: ['Holes stay {{dim:e}} from the edges and the boss stays centered through every change.'],
      onshapeConcepts: ['Variables', 'Default planes', 'Hole', 'Rollback bar', 'Mass properties'],
      requirements: [
        'Plate #L × {{dim:W}} × #t (start {{dim:L}} × {{dim:W}} × {{dim:t}}), four Ø{{dim:hd}} holes {{dim:e}} from each edge.',
        'Centered Ø#D boss (start {{dim:D}}), {{dim:bh}} tall; Ø{{dim:bore}} bore through boss and plate.',
        'Change 1: #L → {{dim:L2}}. Change 2: #t → {{dim:t2}}. Change 3: #D → {{dim:D2}}. No edits other than the variables.',
      ],
      dimensions: d.list,
      constraints: ['Plate centered on the origin; boss on the origin; holes dimensioned from the plate edges via expressions.'],
      steps: steps(
        ['Variables first', 'Variables L, t and D. The plate is a center point rectangle #L × {{dim:W}} on Top, extruded #t. {{skill:robust-modeling}}'],
        ['Holes from the edges', 'Sketch four points located **#L / 2 - {{dim:e}}** and **{{dim:W}} / 2 - {{dim:e}}** from the origin, then one Hole feature (Ø{{dim:hd}}, Through) on all four.'],
        ['Boss and bore', 'Boss: Ø#D circle on the plate top face center, extruded {{dim:bh}}. Bore: Ø{{dim:bore}} Through all, on the origin.'],
        ['Baseline', 'Read the volume.'],
        ['Change 1, 2, 3', 'Apply each change in turn, reading the volume after each. Nothing should turn red; the holes stay {{dim:e}} from the edges.'],
      ),
      hints: [
        'Before modeling, list what must stay true when things change.',
        'Tie every position to the origin or to expressions of the variables, never to faces that move.',
        'Variables → centered plate → points from expressions → Hole → boss on the origin → bore.',
        'If the holes drift after change 1, their sketch points were dimensioned to fixed numbers, not to #L / 2 − {{dim:e}}.',
      ],
      commonMistakes: mistakes(['Hole points dimensioned 10 and 90 from the left edge.', 'Use expressions of #L so they follow the length.'], ['Boss sketched on a face and dimensioned to its edges.', 'Center it on the origin.']),
      checklist: checklist(['Variables drive every size.', 'No red features after any change.'], ['All four volumes recorded.']),
      evidence: [
        volumeEvidence(vol(v.L, v.t, v.D), { required: true, help: 'Baseline: before any change.' }),
        volume('change1', 'After change 1 (#L = {{dim:L2}})', vol(v.L2, v.t, v.D), 'Only L changed.'),
        volume('change2', 'After change 2 (#t = {{dim:t2}})', vol(v.L2, v.t2, v.D), 'L and t changed.'),
        volume('change3', 'After change 3 (#D = {{dim:D2}})', vol(v.L2, v.t2, v.D2), 'All three changes applied.'),
      ],
      extensions: ['Add R2 fillets to the boss base, last in the list, and repeat the flex: fillets placed last survive changes that break fillets placed early.'],
      solution: 'Variables L, t, D; a centered plate; hole points at ±(#L / 2 − {{dim:e}}), ±({{dim:W}} / 2 − {{dim:e}}); a boss and bore on the origin. Every change request is a single variable edit and nothing fails.',
      checks: [check(v.D2 / 2 < v.W / 2 - v.e - v.hd / 2, 'The larger boss must still clear the holes.'), check(v.bore < v.D - 6, 'Boss wall at least 3 mm.')],
      related: ['choose-the-parent'],
    }),
  );
}

/* P92 ─ Change Request: Wider Hinge Leaf */
{
  const d = dims({
    w: L(60, 'Leaf width'),
    w2: L(80, 'Leaf width after the change'),
    h: L(40, 'Leaf height'),
    t: L(3, 'Leaf thickness'),
    n: N(2, 'Screw holes at 60 wide'),
    n2: N(3, 'Screw holes at 80 wide'),
    hd: L(4.5, 'Screw holes (M4 clearance)'),
    pitch: L(25, 'Maximum hole pitch'),
  });
  const v = d.v;
  const leaf = (width: number, holes: number) => width * v.h * v.t - holes * circleArea(v.hd) * v.t;
  P.push(
    project({
      slug: 'change-request-hinge',
      title: 'Change Request: Wider Hinge Leaf',
      module: 'design-intent-workshop',
      type: 'design_intent',
      independence: 'partial',
      difficulty: 6,
      minutes: 45,
      summary: 'A change request that should add a screw hole by itself, not by hand.',
      brief:
        'The customer wants the hinge leaf wider. The intent: holes evenly spaced, no more than {{dim:pitch}} apart, always at least two. If the model encodes that rule, the change adds the third hole without anyone touching the pattern.',
      skills: { practices: ['robust-modeling', 'design-intent', 'variables', 'linear-pattern'] },
      prerequisites: ['robust-rebuild'],
      learningObjectives: ['Encode a spacing rule so counts update with size.', 'Process a change request by editing inputs only.'],
      engineeringObjectives: ['Hole count = max(2, ceil(width / {{dim:pitch}}) − 1).'],
      onshapeConcepts: ['Variables with ceil() and max()', 'Linear pattern', 'Hole'],
      requirements: ['Leaf #w × {{dim:h}} × {{dim:t}}.', 'Ø{{dim:hd}} holes along the centerline, evenly spaced with equal end margins, pitch ≤ {{dim:pitch}}, at least two.', 'At {{dim:w}}: {{dim:n}} holes; at {{dim:w2}}: {{dim:n2}} holes, with no edits other than #w.'],
      dimensions: d.list,
      constraints: ['Count and spacing are expressions.'],
      steps: steps(
        ['Milestone 1: rule as variables', '#n = max(2, ceil(#w / {{dim:pitch}}) − 1) as a Number; spacing = #w / #n.'],
        ['Milestone 2: pattern', 'First hole at spacing / 2 from the edge, Linear pattern #n instances at the spacing.'],
        ['Milestone 3: change request', 'Set #w to {{dim:w2}}; confirm {{dim:n2}} holes; record both volumes.'],
      ),
      hints: [
        'The count is a consequence of the width.',
        'Compute the count, then the spacing, then place the first hole at half a spacing.',
        'n = max(2, ceil(#w / 25 mm) - 1); spacing = #w / #n; first hole at spacing / 2.',
        'ceil() needs a plain number: #w / 25 mm is unitless because both are lengths.',
      ],
      commonMistakes: mistakes(['Pattern count typed as 2.', 'The change request would need a manual edit.']),
      checklist: checklist(['Count computed.', 'Equal end margins.'], ['Change request processed with one edit.']),
      evidence: [volume('before', 'Leaf volume at {{dim:w}}', leaf(v.w, v.n), 'Before the change.'), volume('after', 'Leaf volume at {{dim:w2}}', leaf(v.w2, v.n2), 'After changing #w.')],
      extensions: ['Add a second row of holes that appears only when the leaf is taller than 50 mm (a configured suppression driven by a checkbox).'],
      solution: 'Variables w, n = max(2, ceil(#w / {{dim:pitch}}) − 1) and s = #w / #n; the first hole at s / 2, a Linear pattern of #n at s. Widening to {{dim:w2}} gives {{dim:n2}} holes automatically.',
      checks: [check(Math.max(2, Math.ceil(v.w / v.pitch) - 1) === v.n && Math.max(2, Math.ceil(v.w2 / v.pitch) - 1) === v.n2, 'Counts follow the rule.')],
      related: ['robust-rebuild', 'cable-comb'],
    }),
  );
}

/* P93 ─ Flex Test: Knob Family */
{
  const d = dims({
    k20: L(20, 'Small knob diameter'),
    k30: L(30, 'Medium knob diameter'),
    k40: L(40, 'Large knob diameter'),
    h: L(15, 'Knob height'),
    shaft: L(6, 'D-shaft diameter'),
    flat: L(4.5, 'D-shaft flat (distance from flat to far side)'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'flex-test-knob',
      title: 'Flex Test: Knob Family',
      module: 'design-intent-workshop',
      type: 'design_intent',
      independence: 'partial',
      difficulty: 6,
      minutes: 45,
      summary: 'Three knob sizes that all regenerate, including the grip features that usually break first.',
      brief:
        'A configured part is only as good as its worst configuration. Grip scallops, fillets and a D-shaft bore must work at 20 mm and at 40 mm. You will build the family and flex it through every size before calling it done.',
      skills: { practices: ['robust-modeling', 'config-inputs', 'circular-pattern', 'fillet'] },
      prerequisites: ['change-request-hinge'],
      learningObjectives: ['Test every configuration.', 'Make pattern counts and fillets scale.'],
      engineeringObjectives: ['Every configuration regenerates with no errors and keeps at least 2 mm of material around the scallops.'],
      onshapeConcepts: ['List configuration', 'Circular pattern', 'Fillet', 'D-shaped bore'],
      requirements: ['Knob diameters {{dim:k20}}, {{dim:k30}}, {{dim:k40}}, {{dim:h}} tall.', 'Scallops around the rim: count proportional to the diameter.', 'D-shaft bore Ø{{dim:shaft}} with a flat {{dim:flat}} from the far side.'],
      dimensions: d.list,
      constraints: ['No configuration may show a red feature.'],
      steps: steps(
        ['Milestone 1: medium knob', 'Build the {{dim:k30}} knob with scallops, fillets and the D bore.'],
        ['Milestone 2: configure', 'List input with three sizes; scallop count and radius as expressions of the diameter.'],
        ['Milestone 3: flex', 'Switch through every size; fix whatever fails; measure the D bore flat in the small size.'],
      ),
      hints: [
        'Fixed-size details break when the part around them shrinks.',
        'Express the scallop radius and count through the diameter.',
        'count = round(#dia / 5 mm); scallop radius = #dia / 10.',
        'Fillets fail first at the smallest size; make their radius an expression too, or keep them small.',
      ],
      commonMistakes: mistakes(['Testing only the default size.', 'Always flex every configuration.']),
      checklist: checklist(['All three sizes regenerate.', 'Scallops scale.'], ['D flat measured.']),
      evidence: [countEvidence('good', 'Configurations that regenerate without errors', { expected: 3 }, 'Switch through all three.'), lengthEvidence('flat', 'D-bore flat to far side (small size)', { expected: v.flat, absTol: 0.02 }, 'Measure across the D bore from the flat.')],
      extensions: ['Add a pointer line on top and a Checkbox that switches it between a raised and an engraved version.'],
      solution: 'A List input drives the diameter; scallop count round(#dia / 5 mm) and radius #dia / 10 keep proportions; fillets are small and last; the D bore is a Ø{{dim:shaft}} circle trimmed by a line {{dim:flat}} from the far side.',
      checks: [check(v.flat < v.shaft, 'The flat must cut into the circle.')],
      related: ['washer-family'],
    }),
  );
}

/* P94 ─ Independent: Design Intent Audit */
{
  const d = dims({
    L: L(90, 'Bracket length'),
    W: L(50, 'Bracket width'),
    wall: L(3, 'Wall thickness'),
    slot: L(8, 'Slot width'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'intent-audit',
      title: 'Independent: Design Intent Audit',
      module: 'design-intent-workshop',
      type: 'design_intent',
      independence: 'independent',
      difficulty: 7,
      minutes: 60,
      summary: 'Model a part from written intents, then show which constraint carries each one.',
      brief:
        'Engineers are handed intents, not only sizes: "the slot always follows the width", "the walls are always 3 mm". Model the bracket, then audit it: for each intent, name the constraint, expression or reference that guarantees it, and prove it by flexing.',
      skills: { applies: ['robust-modeling', 'design-intent', 'variables', 'parent-child'] },
      prerequisites: ['flex-test-knob'],
      learningObjectives: ['Translate written intent into constraints.', 'Document how a model encodes intent.'],
      engineeringObjectives: ['Every stated intent survives a ±20 % flex of the overall sizes.'],
      onshapeConcepts: ['Variables', 'Symmetric constraint', 'Shell', 'Notes'],
      requirements: [
        'Open box bracket {{dim:L}} × {{dim:W}}, walls always {{dim:wall}}.',
        'A {{dim:slot}}-wide slot, always centered and always 60 % of the length.',
        'Two mounting holes always symmetric about the center.',
        'Written audit in your notes: intent → how it is enforced.',
      ],
      dimensions: d.list,
      constraints: ['Flex L and W by ±20 % without errors.'],
      steps: [],
      hints: [
        'Each intent needs something in the model that enforces it.',
        'Symmetric constraints for "centered", expressions for "60 %", Shell thickness for "walls".',
        'Slot length 0.6 * #L; Symmetric about a construction centerline; Shell #wall.',
        'Audit format: "Slot centered → Symmetric constraint about the centerline in sketch 3".',
      ],
      commonMistakes: mistakes(['Centered by typing half the length.', 'A Symmetric or Midpoint constraint states it directly.']),
      checklist: checklist(['Every intent enforced by a constraint or expression.', 'Flexed ±20 % without errors.'], ['Audit written in your notes.', 'Onshape link submitted.']),
      evidence: [lengthEvidence('slot', 'Slot length at the default size', { expected: 0.6 * v.L, absTol: 0.05 }, 'Measure the slot length.'), urlEvidence('document', 'Onshape document link', 'Paste your document link.')],
      extensions: ['Add a configuration for a left- and right-hand version and check every intent in both.'],
      solution: 'Variables L, W, wall; a shelled box (#wall); a slot of 0.6 * #L symmetric about a construction centerline; holes symmetric about the same line. The audit lists each intent with its enforcing constraint and a note that ±20 % flexes regenerate.',
      checks: [check(v.slot < v.W - 2 * v.wall, 'Slot fits between the walls.')],
      related: ['robust-rebuild'],
    }),
  );
}

/* P95 ─ Challenge: Enclosure That Survives Five Change Requests */
{
  const d = dims({
    L: L(120, 'Starting length'),
    W: L(80, 'Starting width'),
    H: L(40, 'Starting height'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'robust-enclosure-challenge',
      title: 'Challenge: Enclosure That Survives Five Change Requests',
      module: 'design-intent-workshop',
      type: 'design_intent',
      independence: 'challenge',
      difficulty: 7,
      minutes: 120,
      parts: 2,
      summary: 'Design a base and lid, then process five change requests without a single failed feature.',
      brief:
        'This is how the Design Intent workshop is assessed. Build a two-part enclosure with bosses, a lid lip, a cable port and vents. Then apply five change requests. Success is measured by what does not break.',
      skills: { applies: ['robust-modeling', 'design-intent', 'layout-sketches', 'in-context-design', 'shell'], practices: ['variables'] },
      prerequisites: ['intent-audit', 'pcb-enclosure'],
      learningObjectives: ['Plan a robust multi-part model.', 'Verify robustness by processing real change requests.'],
      engineeringObjectives: ['Zero failed features across all five change requests.'],
      onshapeConcepts: ['Layout sketch', 'Variables', 'Split', 'Shell', 'Patterns', 'Fillets last'],
      requirements: [
        'Base and lid, {{dim:L}} × {{dim:W}} × {{dim:H}} closed, 2 mm walls, 2 mm lid lip with 0.2 mm clearance.',
        'Four screw bosses, one Ø8 cable port, a vent pattern on the lid.',
        'Change requests: (1) length +30 mm; (2) wall 2.5 mm; (3) move the cable port to the other end; (4) vent pattern 5 × 3 instead of 4 × 2; (5) height −10 mm.',
      ],
      dimensions: d.list,
      constraints: ['Each change request is applied by editing inputs only.'],
      steps: [],
      hints: [
        'Plan the references before the first feature: what drives what?',
        'Layout + variables drive the shell, split, bosses and port; patterns use variables for counts.',
        'Put the cable port position in a variable that is either #L / 2 or −#L / 2 (or a configuration).',
        'Apply the requests one at a time and fix the model, not the symptom, whenever something fails.',
      ],
      commonMistakes: mistakes(['Fixing a failed feature by deleting it.', 'Re-reference it so the next change does not break it again.']),
      checklist: checklist(['All five change requests applied.', 'No red features at the end.'], ['Onshape link submitted.', 'A short change log in your notes: what broke, what you re-referenced.']),
      evidence: [urlEvidence('document', 'Onshape document link', 'Paste your document link.'), countEvidence('changes', 'Change requests processed', { expected: 5 }, 'All five.')],
      extensions: ['Add a sixth change request of your own and have someone else process it.'],
      solution: 'A reference solution: a layout sketch and variables (#L, #W, #H, #wall, #portSide, vent rows and columns) drive a closed body split into base and lid, each shelled #wall; bosses and port are placed from the layout; vents are a two-direction pattern with counts from variables; fillets come last. Each request is one variable edit.',
      checks: [check(v.H > 20, 'Room for the height reduction.')],
      related: ['pcb-enclosure', 'robust-rebuild'],
    }),
  );
}

/* ═══════════════════════════ 4.2 Debugging Clinic ═══════════════════════════ */

/* P96 ─ Repair Job: Over-Defined Sketch */
{
  const d = dims({
    L: L(80, 'Plate length'),
    W: L(50, 'Plate width'),
    t: L(5, 'Thickness'),
    sx: L(40, 'Slot center from the left end'),
    sw: L(10, 'Slot width'),
    sl: L(30, 'Slot length, center to center'),
    conflicts: N(2, 'Conflicting constraints to find'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'debug-overdefined',
      title: 'Repair Job: Over-Defined Sketch',
      module: 'debugging-clinic',
      type: 'debugging',
      independence: 'guided',
      difficulty: 6,
      minutes: 30,
      summary: 'Two constraints that fight each other, found and removed without breaking the design.',
      brief:
        'An over-defined sketch has more constraints than it needs, and they disagree. Onshape highlights the conflicting ones in red. The fix is never to delete constraints at random but to find which one expresses the intent and remove the other.',
      skills: { practices: ['debug-sketch', 'fully-constrained', 'symmetric', 'debug-features'] },
      prerequisites: ['robust-enclosure-challenge', 'repair-deleted-parents'],
      learningObjectives: ['Recognize over-defined geometry.', 'Choose which of two conflicting constraints to keep.'],
      engineeringObjectives: ['Keep the slot centered: {{dim:sx}} from the left end of an {{dim:L}} plate.'],
      onshapeConcepts: ['Sketch constraints', 'Over-defined (red) geometry', 'Symmetric', 'Dimension'],
      requirements: ['Plate {{dim:L}} × {{dim:W}} × {{dim:t}} with a {{dim:sw}} × {{dim:sl}} horizontal slot, centered.', 'Find and remove the {{dim:conflicts}} constraints that conflict with the intent.'],
      dimensions: d.list,
      constraints: ['Do not delete the Symmetric constraint that centers the slot.'],
      steps: steps(
        ['Build it', 'Corner rectangle {{dim:L}} × {{dim:W}} from the origin; a horizontal Slot {{dim:sw}} × {{dim:sl}} made Symmetric about a vertical construction line at the plate middle.'],
        ['Over-define it', 'Add a 35 dimension from the left edge to the slot\'s left arc center, and a Horizontal constraint between a slot arc center and the plate corner. Both fight the existing constraints; they turn red.'],
        ['Diagnose', 'Click each red item. Ask: does it express the intent (slot centered, at mid-height), or contradict it?'],
        ['Repair', 'Delete the two added constraints; add a vertical position that centers the slot (Midpoint or a {{dim:W}}/2 dimension) if it is missing. Extrude {{dim:t}} and read the volume.'],
      ),
      hints: [
        'Red means over-defined: the sketch cannot satisfy every constraint at once.',
        'Keep constraints that state intent; remove ones that repeat or contradict it.',
        'Delete the 35 dimension and the stray Horizontal constraint; keep the Symmetric.',
        'The slot left arc center must sit at {{dim:sx}} − {{dim:sl}}/2 = 25 from the left edge; a 35 dimension contradicts the symmetry.',
      ],
      commonMistakes: mistakes(['Deleting the Symmetric constraint because it turned red too.', 'Red marks every constraint involved in the conflict, not just the wrong one.']),
      checklist: checklist(['No red constraints.', 'Slot centered by Symmetric.'], ['Volume verified.']),
      evidence: [volumeEvidence(v.L * v.W * v.t - (v.sl * v.sw + circleArea(v.sw)) * v.t, { required: true }), countEvidence('conflicts', 'Conflicting constraints removed', { expected: v.conflicts }, 'Count what you deleted.')],
      extensions: ['Make the plate length a variable and confirm the slot stays centered at any length.'],
      solution: 'The 35 dimension contradicts the Symmetric constraint (the arc center must be at 25), and the extra Horizontal constraint pins the slot to the corner height. Removing both leaves a fully defined sketch whose slot is centered by intent.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.L, v.W],
              ['sl', v.sx - v.sl / 2, v.W / 2, v.sx + v.sl / 2, v.W / 2, v.sw / 2],
              ['cl', v.sx, -4, v.sx, v.W + 4],
              ['dh', 0, 0, v.L, 0, -10, '{L}'],
              ['dv', v.L, 0, v.L, v.W, v.L + 8, '{W}'],
              ['dh', 0, v.W, v.sx, v.W / 2, v.W + 8, '{sx}'],
              ['dh', v.sx - v.sl / 2, v.W / 2, v.sx + v.sl / 2, v.W / 2, v.W / 2 - 14, '{sl}'],
            ],
          },
        ],
      },
      checks: [check(v.sx === v.L / 2, 'Slot is centered.')],
      related: ['repair-motor-plate-sketch'],
    }),
  );
}

/* P97 ─ Repair Job: Wrong Feature Order */
{
  const d = dims({
    L: L(60, 'Block length'),
    W: L(40, 'Block width'),
    H: L(12, 'Block height'),
    bd: L(20, 'Boss diameter'),
    bh: L(18, 'Boss height'),
    hd: L(8, 'Hole diameter'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'debug-feature-order',
      title: 'Repair Job: Wrong Feature Order',
      module: 'debugging-clinic',
      type: 'debugging',
      independence: 'guided',
      difficulty: 6,
      minutes: 25,
      summary: 'A hole that silently misses the boss because it comes first in the list.',
      brief:
        'Not every bug turns red. A feature only acts on what exists above it in the list, so a hole created before a boss never cuts that boss. The model regenerates without errors and is still wrong. Volume and section views catch it; reordering fixes it.',
      skills: { practices: ['debug-features', 'feature-tree', 'verification', 'hole'] },
      prerequisites: ['debug-overdefined'],
      learningObjectives: ['Detect silent errors with measurement.', 'Reorder features by dragging.'],
      engineeringObjectives: ['The Ø{{dim:hd}} hole must pass through block and boss.'],
      onshapeConcepts: ['Feature list order', 'Drag to reorder', 'Section view', 'Mass properties'],
      requirements: ['Block {{dim:L}} × {{dim:W}} × {{dim:H}}; centered Ø{{dim:bd}} boss {{dim:bh}} tall; Ø{{dim:hd}} hole through both.'],
      dimensions: d.list,
      constraints: ['Build it in the wrong order first.'],
      steps: steps(
        ['Wrong order', 'Block; then the Hole (Through all) at the center; then the boss.'],
        ['Detect', 'Section view [[Shift+X]]: the hole stops at the block top. Read the volume: it is too large by the hole in the boss.'],
        ['Reorder', 'Drag the Hole feature below the boss in the feature list. Nothing else changes.'],
        ['Verify', 'Section again and read the volume.'],
      ),
      hints: [
        'A feature acts on the geometry that exists at its position in the list.',
        'Move the hole after the boss.',
        'Drag the Hole below the boss extrude.',
        'Before reordering, the volume is larger by π × ({{dim:hd}}/2)² × {{dim:bh}}.',
      ],
      commonMistakes: mistakes(['Adding a second hole for the boss.', 'Reorder instead; one hole feature is the intent.']),
      checklist: checklist(['Silent error found by measurement.', 'Fixed by reordering.'], ['Volume verified.']),
      evidence: [volumeEvidence(v.L * v.W * v.H + circleArea(v.bd) * v.bh - circleArea(v.hd) * (v.H + v.bh), { required: true, help: 'After reordering.' })],
      extensions: ['Find a case where moving a fillet earlier makes a later Shell fail, and explain why.'],
      solution: 'With the Hole above the boss, it only cuts the block. Dragging it below the boss extrude makes Through all pass through both.',
      checks: [check(v.hd < v.bd - 4, 'Boss wall at least 2 mm.')],
      related: ['debug-overdefined'],
    }),
  );
}

/* P98 ─ Repair Job: Pattern Count Goes Below One */
{
  const d = dims({
    len: L(100, 'Rail length'),
    small: L(30, 'Short rail length that breaks the pattern'),
    edge: L(20, 'End margin'),
    pitch: L(15, 'Hole pitch'),
  });
  const v = d.v;
  const naive = (len: number) => Math.floor((len - 2 * v.edge) / v.pitch);
  P.push(
    project({
      slug: 'debug-pattern-count',
      title: 'Repair Job: Pattern Count Goes Below One',
      module: 'debugging-clinic',
      type: 'debugging',
      independence: 'guided',
      difficulty: 6,
      minutes: 25,
      summary: 'An expression that is fine for a long rail and invalid for a short one, fixed with max().',
      brief:
        'Parametric models fail at their extremes. A hole count computed from the length works for long rails but drops to zero or below for short ones, and a pattern needs at least one instance. You will make it fail, read the error, and guard the expression.',
      skills: { practices: ['debug-features', 'variables', 'linear-pattern', 'robust-modeling'] },
      prerequisites: ['debug-feature-order'],
      learningObjectives: ['Find the input range where a model breaks.', 'Guard expressions with max() and min().'],
      engineeringObjectives: ['At least one hole at any length.'],
      onshapeConcepts: ['Variables', 'floor(), max()', 'Linear pattern', 'Feature error'],
      requirements: ['Rail #len long; holes at {{dim:pitch}} pitch starting {{dim:edge}} from the end.', 'Count = floor((#len − 2 × {{dim:edge}}) / {{dim:pitch}}) at first; guarded with max(1, …) after the repair.'],
      dimensions: d.list,
      constraints: ['The fix is an expression change, not a manual count.'],
      steps: steps(
        ['Build', 'Variable len = {{dim:len}}; n = floor((#len - 2 * {{dim:edge}}) / {{dim:pitch}}); one hole and a Linear pattern of #n.'],
        ['Break it', 'Set len = {{dim:small}}: n becomes −1 and the pattern turns red. Hover it to read the error.'],
        ['Repair', 'Change n to max(1, floor((#len - 2 * {{dim:edge}}) / {{dim:pitch}})). The rail regenerates at both lengths.'],
        ['Verify', 'Count the holes at {{dim:len}} and at {{dim:small}}.'],
      ),
      hints: [
        'Test the smallest and largest values your model will ever see.',
        'Clamp the count so it never drops below what the pattern accepts.',
        'Wrap the whole expression: n = max(1, floor(…)).',
        'At {{dim:small}} the expression gives floor(−10 / 15) = −1 before clamping; anything below 1 fails.',
      ],
      commonMistakes: mistakes(['Typing a count of 1 for short rails.', 'Guard the expression so it works for every length.']),
      checklist: checklist(['Failure reproduced and read.', 'Expression guarded.'], ['Both lengths regenerate.']),
      evidence: [countEvidence('long', 'Holes at {{dim:len}}', { expected: naive(v.len) }, 'Count the pattern instances.'), countEvidence('short', 'Holes at {{dim:small}} after the fix', { expected: 1 }, 'Count again after the repair.')],
      extensions: ['Also cap the count with min() so a 2 m rail never gets more than 50 holes.'],
      solution: 'floor((#len − 40 mm) / 15 mm) is 4 at 100 mm but −1 at 30 mm, which a pattern cannot accept. max(1, …) clamps it: 4 holes at 100 mm, 1 at 30 mm.',
      checks: [check(naive(v.small) < 1, 'The short length really does break the naive count.')],
      related: ['cable-comb'],
    }),
  );
}

/* P99 ─ Repair Job: Broken Mates */
{
  const d = dims({
    errs: N(3, 'Assembly problems to find'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'debug-broken-mates',
      title: 'Repair Job: Broken Mates',
      module: 'debugging-clinic',
      type: 'debugging',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      parts: 3,
      summary: 'A mate that lost its face, a part that is flipped, and a part that still moves.',
      brief:
        'Assemblies fail in three typical ways: a mate references geometry that a part edit removed; a mate uses the wrong connector orientation so a part is flipped; a part is under-mated and drifts. You will cause each one on purpose and fix it.',
      skills: { introduces: ['debug-assembly'], practices: ['fastened-mate', 'revolute-mate', 'mate-connectors'] },
      prerequisites: ['debug-pattern-count', 'clevis-lever'],
      learningObjectives: ['Recognize failed, flipped and missing mates.', 'Re-reference a mate after a part change.'],
      engineeringObjectives: ['Every instance fully defined as intended.'],
      onshapeConcepts: ['Mate errors', 'Edit mate: reselect connector', 'Flip primary axis', 'Show mates (J)'],
      requirements: ['Use your clevis, pin and lever assembly (P-079).', 'Cause and fix: a mate that loses its face, a flipped lever, an unmated pin.'],
      dimensions: d.list,
      constraints: ['Repair mates by editing them, not by deleting parts.'],
      steps: steps(
        ['Lost face', 'In the lever\'s Part Studio, add a chamfer on the edge its mate connector uses. Back in the assembly the mate turns red. Edit it and pick a connector on stable geometry (the hole axis). {{skill:debug-assembly}}'],
        ['Flipped part', 'Edit the lever\'s revolute and flip the primary axis: the lever points into the clevis. Flip it back.'],
        ['Unmated part', 'Delete the pin\'s fastened mate and press [[J]] to show mates; drag the pin: it floats. Re-add the mate.'],
        ['Verify', 'Drag everything: only the lever turns.'],
      ),
      hints: [
        'Red mate = lost reference; wrong pose = orientation; drifting part = missing mate.',
        'Fix each by editing the mate, not the parts.',
        'Reselect connectors on axes and mid-planes, which survive edits better than edges.',
        'Show mates ([[J]]) reveals which instances have none.',
      ],
      commonMistakes: mistakes(['Fixing a flipped part by dragging it.', 'The mate decides the pose; fix the mate.']),
      checklist: checklist(['All three problems caused and fixed.'], ['Only the lever moves.']),
      evidence: [countEvidence('fixed', 'Problems fixed', { expected: v.errs }, 'Count them.')],
      extensions: ['Replace the pin\'s fastened mate with a cylindrical mate and a width mate, and compare how they behave after a part change.'],
      solution: 'The chamfer removed the edge the lever connector used, so the mate lost its reference: reselect a connector on the hole axis. The flip is corrected in the mate dialog. The drifting pin gets its fastened mate back.',
      checks: [check(v.errs === 3, 'Three problems.')],
      related: ['clevis-lever'],
    }),
  );
}

/* P100 ─ Repair Job: Sketch That Will Not Extrude */
{
  const d = dims({
    gap: L(0.3, 'Gap left in the outline'),
    L: L(70, 'Outline length'),
    W: L(40, 'Outline width'),
    t: L(6, 'Thickness'),
    ch: L(10, 'Corner chamfer (sketch)'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'debug-open-profile',
      title: 'Repair Job: Sketch That Will Not Extrude',
      module: 'debugging-clinic',
      type: 'debugging',
      independence: 'guided',
      difficulty: 5,
      minutes: 20,
      summary: 'A 0.3 mm gap that stops a region from forming, found and closed.',
      brief:
        'The most common beginner failure has a tiny cause: two lines that almost meet. No region forms, so Extrude has nothing to select. You will create the gap on purpose, find it quickly, and close it with a Coincident constraint.',
      skills: { practices: ['debug-sketch', 'coincident', 'sketch-editing'] },
      prerequisites: ['debug-broken-mates'],
      learningObjectives: ['Recognize an open profile.', 'Find a gap by zooming and by region shading.', 'Close it with Coincident.'],
      engineeringObjectives: ['A closed outline with one region.'],
      onshapeConcepts: ['Sketch regions', 'Coincident', 'Extrude'],
      requirements: ['Outline {{dim:L}} × {{dim:W}} with one {{dim:ch}} corner chamfer, drawn with lines; extruded {{dim:t}}.'],
      dimensions: d.list,
      constraints: ['Start with a {{dim:gap}} gap at one corner.'],
      steps: steps(
        ['Draw with a gap', 'Draw the outline with the Line tool but stop the last line {{dim:gap}} short of the start point.'],
        ['Symptom', 'Close the sketch and start an Extrude: there is no region to pick. The sketch is not shaded.'],
        ['Find it', 'Zoom into each corner; the open end shows as a loose endpoint. Select both endpoints and press [[I]].'],
        ['Verify', 'The region shades; extrude {{dim:t}} and read the volume.'],
      ),
      hints: [
        'No shaded region means the outline is not closed.',
        'Look for a loose endpoint at the corners.',
        'Coincident [[I]] between the two nearly touching endpoints.',
        'Drawing by clicking on existing endpoints avoids gaps in the first place: watch for the coincident marker.',
      ],
      commonMistakes: mistakes(['Drawing another line over the gap.', 'Overlapping lines create more problems; make the endpoints coincident.']),
      checklist: checklist(['Gap found and closed.'], ['Volume verified.']),
      evidence: [volumeEvidence((v.L * v.W - (v.ch * v.ch) / 2) * v.t, { required: true })],
      extensions: ['Find the same problem in a sketch with 20 lines using the region shading only.'],
      solution: 'The last line stopped {{dim:gap}} short, so no region formed. A Coincident constraint between the two endpoints closes the loop; the region shades and extrudes.',
      checks: [check(v.gap > 0, 'There is a gap to find.')],
      related: ['repair-motor-plate-sketch'],
    }),
  );
}

/* P101 ─ Challenge: Repair a Broken Product Model */
{
  const d = dims({
    faults: N(5, 'Faults to repair'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'debug-challenge',
      title: 'Challenge: Repair a Broken Product Model',
      module: 'debugging-clinic',
      type: 'debugging',
      independence: 'challenge',
      difficulty: 7,
      minutes: 90,
      parts: 3,
      summary: 'Five faults of different kinds in one small product, repaired and documented.',
      brief:
        'Pair up with a friend, or use one of your own earlier projects: introduce five faults of different kinds (deleted parent, feature order, invalid expression, broken mate, open sketch), then hand the document over, or wait a day and repair it yourself without looking at what you changed.',
      skills: { applies: ['debug-features', 'debug-sketch', 'debug-assembly', 'robust-modeling'] },
      prerequisites: ['debug-open-profile'],
      learningObjectives: ['Diagnose unknown faults systematically.', 'Document each fault and repair.'],
      engineeringObjectives: ['All features and mates valid; the product matches its original volumes.'],
      onshapeConcepts: ['Feature errors', 'Mate errors', 'Version history', 'Rollback bar'],
      requirements: ['Five faults, one of each kind above, in a 2–3 part assembly.', 'Repair each without deleting and rebuilding the affected feature.', 'Record fault → symptom → repair in your notes.'],
      dimensions: d.list,
      constraints: ['Create a Version before introducing faults so the original can be compared.'],
      steps: [],
      hints: [
        'Work top-down: fix the first red feature in the list first; later errors are often consequences.',
        'For silent faults, compare volumes with the saved version.',
        'Use the rollback bar to see the model just before a failing feature.',
        'Version history lets you compare the broken and original models side by side.',
      ],
      commonMistakes: mistakes(['Fixing later errors first.', 'They often disappear once the first one is fixed.']),
      checklist: checklist(['All five repaired.', 'Volumes match the saved version.'], ['Fault log in your notes.', 'Onshape link submitted.']),
      evidence: [countEvidence('faults', 'Faults repaired', { expected: v.faults }, 'Count them.'), urlEvidence('document', 'Onshape document link', 'Paste your document link.')],
      extensions: ['Swap documents with someone else in the course and repair theirs.'],
      solution: 'A systematic repair: create a Version, then work down the feature list. Deleted parents are re-referenced, the order fault is fixed by dragging, the invalid expression is guarded with max()/min(), the broken mate is re-referenced to an axis, and the open sketch is closed with Coincident. Compare volumes against the Version.',
      checks: [check(v.faults === 5, 'Five faults.')],
      related: ['debug-broken-mates'],
    }),
  );
}

export const level4a = P;
