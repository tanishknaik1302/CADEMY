/* LEVEL 2 · Modules 2.1 Parametric Thinking and 2.2 Advanced Features */
import { A, L, N, check, checklist, dims, lengthEvidence, mistakes, project, steps, volumeEvidence } from '../define';
import { PI, annulusArea, circleArea, cosd, frustumVolume, helixLength, hexArea, outerChamferVolume, range, rrArea, sind, tand } from '../geometry';
import type { DrawingItem, EvidenceSpec, ProjectSource } from '../types';

const P: ProjectSource[] = [];

const volume = (id: string, label: string, expected: number, help: string, relTol = 0.005): EvidenceSpec => ({ id, label, kind: 'volume', expected, relTol, required: true, help });

/* ═══════════════════════════ 2.1 Parametric Thinking ═══════════════════════════ */

/* P31 ─ Parametric Storage Box */
{
  const d = dims({
    L: L(120, 'Length (#L)'),
    W: L(80, 'Width (#W)'),
    H: L(50, 'Height (#H)'),
    t: L(2.5, 'Wall thickness (#t)'),
    cr: L(6, 'Vertical corner radius, outside'),
    divx: L(40, 'Divider centerline from the left end (#L / 3)'),
    drop: L(5, 'Divider top below the rim'),
    L2: L(150, 'Test value for #L'),
  });
  const v = d.v;
  const vol = (len: number) =>
    rrArea(len, v.W, v.cr) * v.H - rrArea(len - 2 * v.t, v.W - 2 * v.t, v.cr - v.t) * (v.H - v.t) + v.t * (v.W - 2 * v.t) * (v.H - v.t - v.drop);
  P.push(
    project({
      slug: 'parametric-box',
      title: 'Parametric Storage Box',
      module: 'parametric-thinking',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 45,
      summary: 'A box driven entirely by four variables, with a divider that stays at one third of the length.',
      brief:
        'Level 2 starts with the idea that makes models useful: the numbers that matter live in named variables, and every other size is an expression of them. You will build a divided storage box, then change its length and watch everything follow.',
      skills: { introduces: ['variables'], practices: ['shell', 'extrude', 'sketch-dimensions', 'design-intent'] },
      prerequisites: ['desk-organizer'],
      learningObjectives: [
        'Create Variable features and use #name in dimensions and depths.',
        'Write expressions such as #L / 3 and #W - 2 * #t.',
        'Test a model by changing a driving variable.',
      ],
      engineeringObjectives: ['Keep the divider at one third of the length and flush with the inner walls at any size.'],
      onshapeConcepts: ['Variable', 'Variable table', 'Expressions', 'Center point rectangle', 'Sketch fillet', 'Extrude', 'Shell'],
      requirements: [
        'Outside {{dim:L}} × {{dim:W}} × {{dim:H}} with R{{dim:cr}} vertical corners, driven by #L, #W and #H.',
        'Open top, walls and floor {{dim:t}} thick (#t).',
        'One divider, {{dim:t}} thick, spanning the inside width, its centerline {{dim:divx}} (#L / 3) from the left end and its top {{dim:drop}} below the rim.',
        'Changing #L to {{dim:L2}} must keep every requirement true without editing any sketch.',
      ],
      dimensions: d.list,
      constraints: ['Every size that depends on another is an expression, not a typed number.', 'The box is centered on the origin.'],
      steps: steps(
        ['Define the variables', 'Before any sketch, add four **Variable** features (Part Studio toolbar, the (x) icon): **L** = {{dim:L}}, **W** = {{dim:W}}, **H** = {{dim:H}}, **t** = {{dim:t}}, all of type Length. They appear at the top of the feature list and in the Variable table on the right. {{skill:variables}}'],
        ['Sketch the footprint', 'Sketch on **Top**: a **Center point rectangle** [[R]] on the origin. Dimension it by typing **#L** and **#W** into the dimension boxes instead of numbers. Round the four corners with the sketch fillet [[Shift+F]], R{{dim:cr}}, made equal with [[E]].'],
        ['Extrude and shell', 'Extrude the region **#H**. Then **Shell**: select the top face, thickness **#t**. The walls and floor are now driven by #t. {{skill:shell}}'],
        ['Sketch the divider', 'Sketch on **Top** again. Draw a thin rectangle across the inside. Dimension its thickness **#t**, its length **#W - 2 * #t** (inside width), and its centerline from the left outer edge **#L / 3**. Make its ends coincident with nothing: the expression places them.'],
        ['Extrude the divider', 'Extrude the divider region with **Add**, Blind **#H - 5 mm**. Onshape needs the unit on the 5 because #H carries one. The divider fuses with the floor and both walls.'],
        ['Verify at the default size', 'Open **Mass properties** and enter the volume in the first field below.'],
        ['Flex it', 'Edit the variable **L** and set it to {{dim:L2}}. The divider moves to the new third, the walls stay {{dim:t}}. Enter the new volume in the second field, then set L back to {{dim:L}}.'],
      ),
      hints: [
        'A parametric model is a set of rules. Ask of every number: is this a free choice, or does it follow from another size?',
        'Define the variables first, drive the footprint and height with them, and write every dependent size as an expression.',
        'Variable features at the top of the tree; #L, #W in the rectangle; #H in the extrude; #t in the shell; #L / 3 and #W - 2 * #t in the divider sketch.',
        'If the divider does not reach the walls after the flex, its length was typed as a number. Replace it with #W - 2 * #t. If Onshape rejects #H - 5, write #H - 5 mm.',
      ],
      commonMistakes: mistakes(
        ['Typing 75 for the divider length.', 'It must be #W - 2 * #t, or it breaks when W or t changes.'],
        ['Adding the variables after the sketches.', 'Features can only use variables defined above them in the list. Drag the Variable features to the top.'],
        ['Divider extruded as a new part.', 'Use Add so it fuses with the box.'],
      ),
      checklist: checklist(
        ['Four Variable features at the top of the feature list.', 'No dependent size typed as a plain number.', 'Divider flush with both inner walls after the flex.'],
        ['Model flexed to #L = 150 and back without errors.'],
      ),
      evidence: [
        volumeEvidence(vol(v.L), { required: true }),
        volume('volume150', 'Part volume with #L = {{dim:L2}}', vol(v.L2), 'Edit the L variable, then read Mass properties again. Every other variable stays the same.'),
      ],
      extensions: ['Add a variable #n for the number of dividers and use a Linear pattern with instance count #n, spaced #L / (#n + 1).'],
      solution:
        'Four Variable features come first. The footprint is a centered rectangle dimensioned #L × #W with R{{dim:cr}} corners, extruded #H and shelled #t from the top face. The divider sketch is #t wide, #W - 2 * #t long and located #L / 3 from the left end, extruded #H - 5 mm with Add. Because every dependent size is an expression, changing L to {{dim:L2}} regenerates a correct box with the divider at the new third.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', -v.L / 2, -v.W / 2, v.L, v.W, v.cr],
              ['rr', -v.L / 2 + v.t, -v.W / 2 + v.t, v.L - 2 * v.t, v.W - 2 * v.t, v.cr - v.t, 't'],
              ['r', -v.L / 2 + v.divx - v.t / 2, -v.W / 2 + v.t, v.t, v.W - 2 * v.t, 't'],
              ['dh', -v.L / 2, -v.W / 2, v.L / 2, -v.W / 2, -v.W / 2 - 10, '{L}'],
              ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 10, '{W}'],
              ['dh', -v.L / 2, v.W / 2, -v.L / 2 + v.divx, v.W / 2 - v.t, v.W / 2 + 8, '{divx}'],
              ['dr', v.L / 2 - v.cr, v.W / 2 - v.cr, v.cr, 45, 'R{cr}'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', -v.L / 2, 0, v.L, v.H],
              ['p', [-v.L / 2 + v.t, v.H, -v.L / 2 + v.t, v.t, v.L / 2 - v.t, v.t, v.L / 2 - v.t, v.H], false, 'h'],
              ['r', -v.L / 2 + v.divx - v.t / 2, v.t, v.t, v.H - v.t - v.drop, 'h'],
              ['dv', v.L / 2, 0, v.L / 2, v.H, v.L / 2 + 10, '{H}'],
              ['dv', -v.L / 2 + v.divx + v.t / 2, v.H - v.drop, -v.L / 2 + v.divx + v.t / 2, v.H, -v.L / 2 + v.divx + 12, '{drop}'],
              ['dh', -v.L / 2, v.H, -v.L / 2 + v.t, v.H, v.H + 7, '{t}'],
            ],
          },
        ],
      },
      checks: [
        check(Math.abs(v.divx - v.L / 3) < 1e-9, 'Divider position must equal #L / 3.'),
        check(v.cr > v.t, 'Outside corner radius must exceed the wall so the inside corners stay rounded.'),
        check(v.drop < v.H - v.t, 'Divider must rise above the floor.'),
      ],
      related: ['cable-comb'],
    }),
  );
}

/* P32 ─ Cable Comb */
{
  const d = dims({
    len: L(150, 'Comb length (#len)'),
    h: L(30, 'Comb height'),
    tb: L(4, 'Thickness'),
    sw: L(6, 'Slot width'),
    sd: L(18, 'Slot depth from the top edge'),
    edge: L(12, 'Minimum end margin (#edge)'),
    pitch: L(14, 'Slot pitch (#pitch)'),
    n: N(10, 'Slot count at the default length (#n)'),
    margin: L(12, 'Actual end margin at the default length (#margin)'),
    len2: L(200, 'Test value for #len'),
    n2: N(13, 'Slot count at the test length'),
  });
  const v = d.v;
  const count = (len: number) => Math.floor((len - 2 * v.edge) / v.pitch) + 1;
  const slotArea = v.sw * (v.sd - v.sw / 2) + (PI * v.sw * v.sw) / 8;
  const vol = (len: number) => len * v.h * v.tb - count(len) * slotArea * v.tb;
  const xs = range(v.n, (i) => v.margin + i * v.pitch);
  const outline: DrawingItem[] = [['l', 0, 0, v.len, 0], ['l', 0, 0, 0, v.h], ['l', v.len, 0, v.len, v.h]];
  let x0 = 0;
  for (const x of xs) {
    outline.push(['l', x0, v.h, x - v.sw / 2, v.h]);
    outline.push(['l', x - v.sw / 2, v.h, x - v.sw / 2, v.h - v.sd + v.sw / 2]);
    outline.push(['l', x + v.sw / 2, v.h, x + v.sw / 2, v.h - v.sd + v.sw / 2]);
    outline.push(['a', x, v.h - v.sd + v.sw / 2, v.sw / 2, 180, 360]);
    x0 = x + v.sw / 2;
  }
  outline.push(['l', x0, v.h, v.len, v.h]);
  const last = xs[xs.length - 1]!;
  P.push(
    project({
      slug: 'cable-comb',
      title: 'Cable Comb',
      module: 'parametric-thinking',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 40,
      summary: 'A slot count that computes itself from the length, with margins that stay equal.',
      brief:
        'A comb that keeps a bundle of cables tidy under a desk. The number of slots must follow the length: longer comb, more slots, equal margins at both ends. That takes three expressions, including one with floor(), which is exactly how real parametric families are built.',
      skills: { practices: ['variables', 'linear-pattern', 'extrude-remove', 'sketch-dimensions'] },
      prerequisites: ['parametric-box'],
      learningObjectives: ['Compute an integer count with floor() from lengths.', 'Center a pattern by computing its margin.', 'Drive a Linear pattern instance count with a variable.'],
      engineeringObjectives: ['Keep at least {{dim:edge}} of material at both ends and equal margins at any length.'],
      onshapeConcepts: ['Variable (Length and Number types)', 'floor() in expressions', 'Extrude (Remove)', 'Linear pattern'],
      requirements: [
        'Bar {{dim:len}} × {{dim:h}} × {{dim:tb}}.',
        'U-shaped slots {{dim:sw}} wide and {{dim:sd}} deep from the top edge, pitch {{dim:pitch}}.',
        'Slot count #n = floor((#len - 2 * #edge) / #pitch) + 1; margin #margin = (#len - (#n - 1) * #pitch) / 2. At {{dim:len}} this gives {{dim:n}} slots and {{dim:margin}} margins.',
        'At #len = {{dim:len2}} the comb must regenerate with {{dim:n2}} slots and equal margins.',
      ],
      dimensions: d.list,
      constraints: ['Slot count and margin are variables computed by expressions.', 'Only one slot is sketched; the rest come from a pattern.'],
      steps: steps(
        ['Driving variables', 'Add Variable features **len** = {{dim:len}}, **pitch** = {{dim:pitch}} and **edge** = {{dim:edge}} (Length).'],
        ['Computed variables', 'Add **n** as type **Number**: **floor((#len - 2 * #edge) / #pitch) + 1**. Dividing a length by a length gives a plain number, which floor() accepts. Then **margin** (Length): **(#len - (#n - 1) * #pitch) / 2**. Check the Variable table: n = {{dim:n}}, margin = {{dim:margin}}. {{skill:variables}}'],
        ['The bar', 'Sketch on **Front**: corner rectangle from the origin, **#len** × {{dim:h}}. Extrude {{dim:tb}}.'],
        ['One slot', 'Sketch on the front face: a vertical **Slot** or a rectangle with a semicircular bottom, {{dim:sw}} wide, reaching {{dim:sd}} down from the top edge, its centerline **#margin** from the left end. Extrude Remove Through all.'],
        ['Pattern it', '**Linear pattern** the slot feature along the bar: distance **#pitch**, instance count **#n**. {{skill:linear-pattern}}'],
        ['Verify and flex', 'Enter the volume. Then set len to {{dim:len2}}: n becomes {{dim:n2}}, the margins stay equal. Enter that volume too, and set len back.'],
      ),
      hints: [
        'A count is a length divided by a pitch, rounded down, plus one for the first slot.',
        'Compute n first, then the margin that centers n slots, then use both in the sketch and the pattern.',
        'Variables: n (Number) with floor(); margin (Length). Slot sketch dimensioned #margin from the end; Linear pattern with #pitch and #n.',
        'floor() rejects lengths. (#len - 2 * #edge) / #pitch is unitless because both are lengths. If the last slot runs off the end, the pattern count is not #n.',
      ],
      commonMistakes: mistakes(
        ['floor(#len / 14) fails with a units error.', 'Divide by #pitch (a length) so the result is a number.'],
        ['Margins unequal after the flex.', 'The first slot must be placed at #margin, not at #edge.'],
      ),
      checklist: checklist(['n and margin are computed variables.', 'Pattern count is #n.', 'Margins equal at both lengths.'], ['Flexed to #len = 200 and back.']),
      evidence: [volumeEvidence(vol(v.len), { required: true }), volume('volume200', 'Part volume with #len = {{dim:len2}}', vol(v.len2), 'Set the len variable to 200, read Mass properties, then set it back.')],
      extensions: ['Add a variable for the cable diameter and derive the slot width from it with 0.5 mm of clearance.'],
      solution:
        'Variables len, pitch and edge are free choices; n = floor((#len - 2 * #edge) / #pitch) + 1 and margin = (#len - (#n - 1) * #pitch) / 2 are consequences. One U-slot is placed #margin from the end and patterned #n times at #pitch. At {{dim:len}}: {{dim:n}} slots with {{dim:margin}} margins; at {{dim:len2}}: {{dim:n2}} slots with equal 16 mm margins.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ...outline,
              ['dh', 0, 0, v.len, 0, -10, '{len}'],
              ['dv', v.len, 0, v.len, v.h, v.len + 10, '{h}'],
              ['dh', 0, v.h, v.margin, v.h, v.h + 8, '{margin}'],
              ['dh', xs[0]!, v.h, xs[1]!, v.h, v.h + 16, '{pitch}'],
              ['dh', xs[2]! - v.sw / 2, v.h, xs[2]! + v.sw / 2, v.h, v.h + 8, '{sw}'],
              ['dv', last, v.h - v.sd, last, v.h, v.len + 22, '{sd}'],
              ['t', v.len / 2, -22, '{n}X SLOTS, PATTERNED', 'm'],
            ],
          },
          { name: 'RIGHT', items: [['r', 0, 0, v.tb, v.h], ['dh', 0, 0, v.tb, 0, -8, '{tb}']] },
        ],
      },
      checks: [
        check(count(v.len) === v.n, 'Slot count at the default length must match #n.'),
        check(count(v.len2) === v.n2, 'Slot count at the test length must match.'),
        check(Math.abs((v.len - (v.n - 1) * v.pitch) / 2 - v.margin) < 1e-9, 'Margin must equal (#len - (#n - 1) * #pitch) / 2.'),
        check(v.margin >= v.edge, 'Margin must be at least #edge.'),
        check(v.sd < v.h - 5, 'Slots must leave at least 5 mm of spine.'),
      ],
      related: ['parametric-box', 'washer-family'],
    }),
  );
}

/* P33 ─ ISO 7089 Washer Family */
{
  const sizes = [
    ['m3', 'M3', 3.2, 7, 0.5],
    ['m4', 'M4', 4.3, 9, 0.8],
    ['m5', 'M5', 5.3, 10, 1],
    ['m6', 'M6', 6.4, 12, 1.6],
    ['m8', 'M8', 8.4, 16, 1.6],
    ['m10', 'M10', 10.5, 20, 2],
  ] as const;
  const spec: Record<string, ReturnType<typeof L>> = {};
  for (const [k, name, d1, d2, h] of sizes) {
    spec[`${k}d1`] = L(d1, `${name} hole diameter d1`);
    spec[`${k}d2`] = L(d2, `${name} outside diameter d2`);
    spec[`${k}h`] = L(h, `${name} thickness h`);
  }
  const d = dims(spec);
  const v = d.v;
  const vol = (k: string) => annulusArea(v[`${k}d2`]!, v[`${k}d1`]!) * v[`${k}h`]!;
  P.push(
    project({
      slug: 'washer-family',
      title: 'ISO 7089 Washer Family',
      module: 'parametric-thinking',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'Six standard washer sizes in one part, chosen from a configuration list.',
      brief:
        'A plain washer has three sizes: hole, outside diameter, thickness. ISO 7089 fixes them for each bolt size. Instead of six files, you will build one part with a List configuration input whose rows are the standard sizes, the way hardware libraries are built.',
      skills: { introduces: ['config-inputs'], practices: ['circles-arcs', 'concentric-midpoint', 'extrude'] },
      prerequisites: ['cable-comb'],
      learningObjectives: ['Add a List configuration input with rows.', 'Configure sketch dimensions and feature depths per row.', 'Check every configuration, not just the default.'],
      engineeringObjectives: ['Reproduce a standard size table exactly.'],
      onshapeConcepts: ['Configurations panel', 'List input', 'Configure dimension', 'Extrude'],
      requirements: [
        'One Part Studio, one part, configured by a List input "Size" with rows M3, M4, M5, M6, M8, M10 (ISO 7089, normal series).',
        'M3: Ø{{dim:m3d1}} / Ø{{dim:m3d2}} × {{dim:m3h}}. M4: Ø{{dim:m4d1}} / Ø{{dim:m4d2}} × {{dim:m4h}}. M5: Ø{{dim:m5d1}} / Ø{{dim:m5d2}} × {{dim:m5h}}.',
        'M6: Ø{{dim:m6d1}} / Ø{{dim:m6d2}} × {{dim:m6h}}. M8: Ø{{dim:m8d1}} / Ø{{dim:m8d2}} × {{dim:m8h}}. M10: Ø{{dim:m10d1}} / Ø{{dim:m10d2}} × {{dim:m10h}}.',
      ],
      dimensions: d.list,
      constraints: ['Default configuration: M6.', 'The two circles are concentric on the origin.'],
      steps: steps(
        ['Model the M6 washer', 'Sketch on **Top**: two circles on the origin, Ø{{dim:m6d2}} and Ø{{dim:m6d1}}. Extrude the ring {{dim:m6h}}. Rename the part "Washer ISO 7089".'],
        ['Add a List input', 'Open the **Configurations** panel on the right side of the Part Studio → **List**. Name it **Size**; add rows M3, M4, M5, M6, M8, M10. Make M6 the default. {{skill:config-inputs}}'],
        ['Configure the diameters', 'Edit the sketch, right-click the Ø{{dim:m6d2}} dimension → **Configure**. A column appears in the configuration table: fill in d2 for every row. Do the same for the hole diameter.'],
        ['Configure the thickness', 'Edit the Extrude, right-click the depth → **Configure**, and fill in h for every row.'],
        ['Check every row', 'Switch the configuration at the top of the Configurations panel through all six sizes. Measure one diameter in each to catch typing errors.'],
        ['Verify', 'Enter the M6 and M10 volumes from Mass properties.'],
      ),
      hints: [
        'One model, one table: the configuration table is the ISO table typed in once.',
        'Build the default size normally, then configure each dimension that differs between sizes.',
        'List input "Size", then Configure on the two sketch diameters and the extrude depth; three columns, six rows.',
        'If a size looks wrong, open the table and check the row. Values are typed with units; a missing "mm" in an inch document changes everything.',
      ],
      commonMistakes: mistakes(['Only the default row is checked.', 'Switch through every configuration and measure.'], ['Configuring the circle instead of its dimension.', 'Right-click the dimension value itself.']),
      checklist: checklist(['List input with six rows.', 'Three configured parameters.', 'Every row inspected.'], ['M6 and M10 volumes verified.']),
      evidence: [volume('volumeM6', 'M6 configuration volume', vol('m6'), 'Configuration M6 → Mass properties → volume in mm³.'), volume('volumeM10', 'M10 configuration volume', vol('m10'), 'Switch to M10 and read the volume again.')],
      extensions: ['Add the ISO 7093 large series as a second List input (Series: Normal / Large) driving the outside diameter.'],
      solution:
        'A ring sketch with two concentric circles and one extrude, configured by a List input with six rows. Three parameters are configured: outside diameter, hole diameter and thickness. The M6 row is the default; the M10 row gives Ø{{dim:m10d1}} / Ø{{dim:m10d2}} × {{dim:m10h}}.',
      drawing: {
        views: [
          { name: 'TOP (M6)', items: [['c', 0, 0, v.m6d2! / 2], ['c', 0, 0, v.m6d1! / 2], ['cm', 0, 0, 3], ['dd', 0, 0, v.m6d2! / 2, 35, 'Ø{m6d2}'], ['dd', 0, 0, v.m6d1! / 2, 210, 'Ø{m6d1}', (v.m6d2! - v.m6d1!) / 2 + 2]] },
          {
            name: 'FRONT (M6)',
            items: [
              ['r', -v.m6d2! / 2, 0, v.m6d2!, v.m6h!],
              ['l', -v.m6d1! / 2, 0, -v.m6d1! / 2, v.m6h!, 'h'],
              ['l', v.m6d1! / 2, 0, v.m6d1! / 2, v.m6h!, 'h'],
              ['dv', v.m6d2! / 2, 0, v.m6d2! / 2, v.m6h!, v.m6d2! / 2 + 5, '{m6h}'],
            ],
          },
        ],
      },
      checks: sizes.map(([k, name]) => check(v[`${k}d2`]! > v[`${k}d1`]! + 2, `${name}: outside diameter must exceed the hole.`)),
      related: ['standoff-config', 'm10-flat-washer'],
    }),
  );
}

/* P34 ─ Configurable Hex Standoff */
{
  const d = dims({
    af: L(5.5, 'Hex across flats'),
    rd: L(6, 'Round body diameter'),
    len: L(20, 'Default length (configuration variable #len)'),
    len2: L(35, 'Test length'),
    lmin: L(5, 'Minimum length'),
    lmax: L(60, 'Maximum length'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'standoff-config',
      title: 'Configurable Hex Standoff',
      module: 'parametric-thinking',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 40,
      summary: 'A length the user types in, and a checkbox that swaps the hex body for a round one.',
      brief:
        'Standoffs come in any length and two body styles. A List would need a row per length, so this part uses a configuration variable for length and a checkbox that suppresses one body and unsuppresses the other. You will also meet the rollback bar, the way to measure a model as it was before a feature.',
      skills: { introduces: ['config-variables'], practices: ['config-inputs', 'slots-polygons', 'hole', 'extrude'] },
      prerequisites: ['washer-family', 'standoff-spacer'],
      learningObjectives: ['Create a Length configuration variable with a range.', 'Configure feature suppression with a Checkbox input.', 'Measure an earlier state of the model with the rollback bar.'],
      engineeringObjectives: ['Offer every length from {{dim:lmin}} to {{dim:lmax}} without editing the model.'],
      onshapeConcepts: ['Configuration variable', 'Checkbox input', 'Configure suppression', 'Circumscribed polygon', 'Hole (tapped)', 'Rollback bar'],
      requirements: [
        'Hex body {{dim:af}} across flats, or a Ø{{dim:rd}} round body when "Round body" is checked.',
        'Length = configuration variable #len, default {{dim:len}}, allowed {{dim:lmin}} to {{dim:lmax}}.',
        'M3 tapped hole through the full length.',
      ],
      dimensions: d.list,
      constraints: ['Exactly one body feature active in each configuration.'],
      steps: steps(
        ['Configuration variable', 'Configurations panel → **Configuration variable**. Name **len**, type Length, default {{dim:len}}, range {{dim:lmin}} to {{dim:lmax}}. {{skill:config-variables}}'],
        ['Hex body', 'Sketch on **Top**: **Circumscribed polygon**, 6 sides, around a circle on the origin; dimension the circle Ø{{dim:af}} (that is the across-flats size) and make one flat horizontal [[H]]. Extrude **#len**. Rename it "Hex body". {{skill:slots-polygons}}'],
        ['Round body', 'New sketch on **Top**: a Ø{{dim:rd}} circle on the origin, Extrude **#len** as a new feature named "Round body". For now two bodies overlap; the checkbox will fix that.'],
        ['Checkbox', 'Configurations panel → **Checkbox**, named **Round body**. Right-click each body feature in the list → **Configure suppression**: Hex body suppressed when checked, Round body suppressed when unchecked.'],
        ['Tapped hole', '**Hole** on the top face center: Tapped, ISO, M3 × 0.5, termination **Through**. The cosmetic thread shows on the hole. {{skill:hole}}'],
        ['Verify with the rollback bar', 'Drag the **rollback bar** (the line under the last feature) up above the Hole. Read the hex body volume, then set len to {{dim:len2}} and read it again, then check Round body at len {{dim:len}}. Drag the bar back down to the end.'],
      ),
      hints: [
        'Some choices are lists (sizes), some are continuous values (length), some are on/off options (style). Each has its own configuration input type.',
        'Length: configuration variable. Style: checkbox driving suppression of two alternative body features.',
        'Circumscribed polygon + Extrude #len; circle + Extrude #len; Checkbox with configured suppression; Hole Tapped Through.',
        'If both bodies appear, one suppression state is wrong in the table. The rollback bar is dragged, not deleted: drag it back to the bottom when done.',
      ],
      commonMistakes: mistakes(
        ['Inscribed polygon used, so the size across corners is 5.5.', 'Use a circumscribed polygon: its circle touches the flats.'],
        ['Hole placed before both bodies exist.', 'Put the Hole after both bodies so it works in either configuration.'],
        ['Rollback bar left in the middle.', 'Features below it are ignored until you drag it back to the end.'],
      ),
      checklist: checklist(['Configuration variable with a range.', 'Checkbox suppression works both ways.', 'Rollback bar returned to the end.'], ['All three volumes read with the Hole rolled back.']),
      evidence: [
        volume('volHex20', 'Hex body, len {{dim:len}}, before the hole', hexArea(v.af) * v.len, 'Rollback bar above the Hole, Round body unchecked.'),
        volume('volHex35', 'Hex body, len {{dim:len2}}, before the hole', hexArea(v.af) * v.len2, 'Same state, len changed to 35.'),
        volume('volRound20', 'Round body, len {{dim:len}}, before the hole', circleArea(v.rd) * v.len, 'Round body checked, len back to 20.'),
      ],
      extensions: ['Add a second checkbox "Male end" that adds an M3 × 6 threaded stud (a Ø3 cylinder with an External thread) to one end.'],
      solution:
        'A Length configuration variable #len drives both body extrudes. A Checkbox "Round body" suppresses the hex extrude when checked and the round extrude when unchecked. One tapped Hole, Through, comes after both bodies so it serves either. Rolled back above the Hole, the hex body is {{dim:af}} across flats × #len.',
      drawing: {
        views: [
          { name: 'TOP', items: [['ng', 6, 0, 0, v.af / Math.sqrt(3), 30], ['c', 0, 0, 1.25], ['c', 0, 0, 1.5, 'h'], ['dh', -v.af / 2, 0, v.af / 2, 0, -v.af / Math.sqrt(3) - 5, '{af}'], ['ld', 1.06, 1.06, v.af / 2 + 4, v.af / 2 + 3, 'M3 THRU']] },
          { name: 'FRONT', items: [['r', -v.af / 2, 0, v.af, v.len], ['cl', 0, -2, 0, v.len + 2], ['l', 0, 0, 0, v.len], ['l', -1.25, 0, -1.25, v.len, 'h'], ['l', 1.25, 0, 1.25, v.len, 'h'], ['l', -1.5, 0, -1.5, v.len, 'h'], ['l', 1.5, 0, 1.5, v.len, 'h'], ['dv', v.af / 2, 0, v.af / 2, v.len, v.af / 2 + 6, '{len}']] },
        ],
      },
      checks: [check(v.lmin < v.len && v.len < v.lmax && v.len2 < v.lmax, 'Test lengths must lie inside the allowed range.'), check(v.rd > v.af, 'Round body should cover the hex footprint across flats.')],
      related: ['washer-family', 'standoff-spacer'],
    }),
  );
}

/* P35 ─ Choose the Right Parent (pocket on a plate) */
{
  const d = dims({
    bl: L(80, 'Plate length'),
    bw: L(50, 'Plate width'),
    bt: L(10, 'Original thickness'),
    bt2: L(14, 'Thickness after the change request'),
    pl: L(30, 'Pocket length'),
    pw: L(20, 'Pocket width'),
    pd: L(5, 'Pocket depth, measured from the top face'),
    px: L(15, 'Pocket from the left edge'),
    py: L(15, 'Pocket from the front edge'),
    floor2: L(9, 'Pocket floor to bottom face after the change'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'choose-the-parent',
      title: 'Choose the Right Parent',
      module: 'parametric-thinking',
      type: 'design_intent',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'A change request that silently buries a pocket, and the one-click fix that shows what a parent is.',
      brief:
        'Every sketch and feature has parents: the plane it sits on, the edges it is dimensioned to. When a parent changes, children follow it. Here you will deliberately give a pocket the wrong parent, apply a change request, watch the pocket vanish inside the part, and fix it by re-parenting.',
      skills: { introduces: ['parent-child'], practices: ['design-intent', 'planes', 'extrude-remove', 'verification'] },
      prerequisites: ['standoff-config'],
      learningObjectives: ['Identify the parents of a sketch and a feature.', 'See how a fixed reference fails under change.', 'Re-parent a sketch to a reference that carries the intent.'],
      engineeringObjectives: ['The pocket depth is specified from the top face, so it must stay {{dim:pd}} deep when the plate gets thicker.'],
      onshapeConcepts: ['Plane (Offset)', 'Sketch plane selection', 'Extrude (Remove)', 'Section view', 'Measure'],
      requirements: [
        'Plate {{dim:bl}} × {{dim:bw}} × {{dim:bt}}, later changed to {{dim:bt2}} thick.',
        'Pocket {{dim:pl}} × {{dim:pw}}, {{dim:pd}} deep from the top face, {{dim:px}} from the left and {{dim:py}} from the front edge.',
        'After the change the pocket must still open at the top: floor {{dim:floor2}} above the bottom face.',
      ],
      dimensions: d.list,
      constraints: ['The first version must use a fixed offset plane; that is the point of the exercise.'],
      steps: steps(
        ['Plate', 'Sketch on **Top**, corner rectangle from the origin, {{dim:bl}} × {{dim:bw}}; extrude {{dim:bt}}. Name it "Plate".'],
        ['A fixed plane', '**Plane** → Offset from Top by {{dim:bt}}. It coincides with the top face today, but its parent is the Top plane, not the plate. {{skill:planes}}'],
        ['Pocket on the plane', 'Sketch on that plane: rectangle {{dim:pl}} × {{dim:pw}} located {{dim:px}} and {{dim:py}} from the plate edges. Extrude Remove {{dim:pd}} downward. Name it "Pocket".'],
        ['The change request', 'Edit "Plate": depth {{dim:bt2}}. The pocket disappears from the top. Press [[Shift+X]] for a Section view: it is still there, buried as a void, because its parent plane stayed at {{dim:bt}}. {{skill:parent-child}}'],
        ['Re-parent', 'Edit the pocket sketch, click the sketch plane field and select the **top face** of the plate instead. The pocket jumps to the top. Delete the now unused plane.'],
        ['Verify', 'Measure from the pocket floor to the bottom face and read the volume.'],
      ),
      hints: [
        'When a model changes, children follow their parents. The question is always which parent carries the intent.',
        'The pocket depth is measured from the top face, so the top face should be its parent.',
        'Edit the pocket sketch and change its sketch plane to the top face; nothing else needs to change.',
        'If the pocket is still buried, the Extrude Remove may be using a depth measured from the old plane. Check its start and direction after re-parenting.',
      ],
      commonMistakes: mistakes(
        ['Deleting and redrawing the pocket.', 'Changing the sketch plane keeps the sketch and its dimensions.'],
        ['Thinking the pocket vanished.', 'A Section view shows buried features; the Measure tool finds them too.'],
      ),
      checklist: checklist(['Section view used to find the buried pocket.', 'Pocket sketch re-parented to the top face.', 'Unused offset plane deleted.'], ['Pocket open at the top at the new thickness.']),
      evidence: [
        lengthEvidence('floor', 'Pocket floor to bottom face, after the fix', { expected: v.floor2, absTol: 0.01 }, 'Measure: select the pocket floor and the bottom face.'),
        volumeEvidence(v.bl * v.bw * v.bt2 - v.pl * v.pw * v.pd, { required: true }),
      ],
      extensions: ['Replace the fixed numbers with variables so thickness and pocket depth can both change, and check that a pocket deeper than the plate is impossible.'],
      solution:
        'The first pocket was sketched on a plane offset {{dim:bt}} from Top, so its parent was the Top plane. Thickening the plate to {{dim:bt2}} left the pocket buried as a void. Re-parenting the sketch to the top face makes the pocket follow the face: its floor sits {{dim:pd}} below the top and {{dim:floor2}} above the bottom. Volume cannot tell the two states apart; the Measure check can.',
      drawing: {
        views: [
          { name: 'TOP', items: [['r', 0, 0, v.bl, v.bw], ['r', v.px, v.py, v.pl, v.pw], ['dh', 0, 0, v.bl, 0, -10, '{bl}'], ['dv', v.bl, 0, v.bl, v.bw, v.bl + 10, '{bw}'], ['dh', 0, v.bw, v.px, v.py + v.pw, v.bw + 8, '{px}'], ['dv', 0, 0, v.px, v.py, -8, '{py}'], ['dh', v.px, v.py, v.px + v.pl, v.py, v.py - 6, '{pl}'], ['dv', v.px + v.pl, v.py, v.px + v.pl, v.py + v.pw, v.px + v.pl + 6, '{pw}']] },
          { name: 'FRONT (AFTER CHANGE)', items: [['r', 0, 0, v.bl, v.bt2], ['r', v.px, v.bt2 - v.pd, v.pl, v.pd, 'h'], ['dv', v.bl, 0, v.bl, v.bt2, v.bl + 10, '{bt2}'], ['dv', v.px, v.bt2 - v.pd, v.px, v.bt2, v.px - 6, '{pd}'], ['dv', v.px + v.pl, 0, v.px + v.pl, v.bt2 - v.pd, v.px + v.pl + 6, '{floor2}']] },
        ],
      },
      checks: [check(Math.abs(v.bt2 - v.pd - v.floor2) < 1e-9, 'Floor height must equal thickness minus pocket depth.'), check(v.px + v.pl < v.bl && v.py + v.pw < v.bw, 'Pocket must fit on the plate.')],
      related: ['centered-slot-plate'],
    }),
  );
}

/* P36 ─ Shaft Collar Family */
{
  const rows = [
    [6, 'M3'],
    [8, 'M3'],
    [10, 'M4'],
    [12, 'M4'],
  ] as const;
  const spec: Record<string, ReturnType<typeof L>> = {};
  for (const [b] of rows) {
    spec[`d${b}`] = L(b, `Bore, size ${b}`);
    spec[`D${b}`] = L(2 * b + 8, `Outside diameter, size ${b} (2 × bore + 8)`);
    spec[`w${b}`] = L(b + 4, `Width, size ${b} (bore + 4)`);
  }
  const d = dims(spec);
  const v = d.v;
  const vol = (b: number) => annulusArea(v[`D${b}`]!, v[`d${b}`]!) * v[`w${b}`]!;
  P.push(
    project({
      slug: 'shaft-collar-family',
      title: 'Shaft Collar Family',
      module: 'parametric-thinking',
      type: 'part',
      independence: 'partial',
      difficulty: 5,
      minutes: 45,
      summary: 'Four collar sizes generated by two design rules, with an optional set-screw hole.',
      brief:
        'A product family is more than a size table: its members follow rules. Here the outside diameter and width are computed from the bore, so a List only chooses the bore and the rules do the rest. The set-screw hole is a Checkbox option because some assemblies clamp the collar differently.',
      skills: { introduces: ['parametric-families'], practices: ['config-inputs', 'config-variables', 'variables', 'hole'] },
      prerequisites: ['choose-the-parent'],
      learningObjectives: ['Encode design rules as variables.', 'Configure a single driving variable per family member.', 'Suppress an optional feature per configuration.'],
      engineeringObjectives: ['Keep wall thickness proportional to the bore so every size is equally robust.'],
      onshapeConcepts: ['Variable', 'List input', 'Configured variable value', 'Checkbox input', 'Hole (tapped)'],
      requirements: [
        'Sizes (bore): {{dim:d6}}, {{dim:d8}}, {{dim:d10}}, {{dim:d12}}.',
        'Outside diameter #D = 2 × #d + 8 mm; width #w = #d + 4 mm.',
        'Radial set-screw hole at mid-width: M3 for the 6 and 8 sizes, M4 for 10 and 12; optional via a "Set screw" checkbox.',
      ],
      dimensions: d.list,
      constraints: ['Only the bore is configured; D and w are expressions.'],
      steps: steps(
        ['Rules as variables', 'Variable **d** = {{dim:d10}}; **D** = **2 * #d + 8 mm**; **w** = **#d + 4 mm**. Build the collar ring from #D, #d and #w.'],
        ['Configure the bore', 'List input "Size" with rows 6, 8, 10, 12; configure the value of variable d (right-click its value → Configure). Check that D and w follow. {{skill:parametric-families}}'],
        ['Optional set screw', 'Tapped Hole at mid-width through one wall; configure its size (M3/M4) and add a Checkbox "Set screw" that suppresses it.'],
        ['Verify', 'With "Set screw" unchecked, read the volumes of sizes 10 and 6.'],
      ),
      hints: [
        'Separate the free choice (bore) from the consequences (outside diameter, width).',
        'Only the variable d is configured. D and w are expressions of d, so they never appear in the configuration table.',
        'Variables d, D, w → ring sketch and extrude → Hole with configured size → Checkbox suppression.',
        'If the table shows columns for D and w, those were configured directly; remove them and make them expressions of #d.',
      ],
      commonMistakes: mistakes(['Configuring D and w separately.', 'That duplicates the rule; configure d only.'], ['Hole size not configured.', 'An M4 hole in the 6 mm collar leaves too little wall.']),
      checklist: checklist(['Rules implemented as expressions.', 'One configured value per row.', 'Set-screw checkbox works in every size.']),
      evidence: [volume('vol10', 'Size 10, no set screw', vol(10), 'Size 10, "Set screw" unchecked → Mass properties.'), volume('vol6', 'Size 6, no set screw', vol(6), 'Switch to size 6 and read the volume.')],
      extensions: ['Add a clamp-style variant: a radial slit and a tangential M3 clamping screw, chosen by a second List input.'],
      solution:
        'Variables d (configured by the Size list), D = 2 * #d + 8 mm and w = #d + 4 mm drive a single ring extrude. The Hole size is configured (M3 or M4) and a Checkbox suppresses it. Size 10 gives Ø{{dim:D10}} × {{dim:w10}}, size 6 gives Ø{{dim:D6}} × {{dim:w6}}.',
      drawing: {
        views: [
          { name: 'FRONT (SIZE 10)', items: [['c', 0, 0, v.D10! / 2], ['c', 0, 0, v.d10! / 2], ['cm', 0, 0, 4], ...[-2, -1.65, 1.65, 2].map((x) => ['l', x, v.d10! / 2, x, v.D10! / 2, 'h'] as DrawingItem), ['cl', 0, v.d10! / 2 - 2, 0, v.D10! / 2 + 3], ['ld', 2, (v.d10! + v.D10!) / 4, v.D10! / 2 + 4, v.D10! / 2 + 6, 'M4 SET SCREW (OPTIONAL)'], ['dd', 0, 0, v.D10! / 2, 40, 'Ø{D10}'], ['dd', 0, 0, v.d10! / 2, 220, 'Ø{d10}']] },
          { name: 'RIGHT (SIZE 10)', items: [...[-2, -1.65, 1.65, 2].map((x) => ['l', x, v.d10! / 2, x, v.D10! / 2, 'h'] as DrawingItem), ['r', -v.w10! / 2, -v.D10! / 2, v.w10!, v.D10!], ['l', -v.w10! / 2, -v.d10! / 2, v.w10! / 2, -v.d10! / 2, 'h'], ['l', -v.w10! / 2, v.d10! / 2, v.w10! / 2, v.d10! / 2, 'h'], ['cl', 0, v.d10! / 2, 0, v.D10! / 2 + 3], ['dh', -v.w10! / 2, -v.D10! / 2, v.w10! / 2, -v.D10! / 2, -v.D10! / 2 - 6, '{w10}']] },
        ],
      },
      checks: rows.map(([b]) => check(v[`D${b}`]! === 2 * b + 8 && v[`w${b}`]! === b + 4, `Size ${b} follows the family rules.`)),
      related: ['washer-family', 'standoff-config'],
    }),
  );
}

/* ═══════════════════════════ 2.2 Advanced Features ═══════════════════════════ */

/* P37 ─ Ribbed Shelf Bracket */
{
  const d = dims({
    A: L(80, 'Base leg length'),
    B: L(100, 'Upright height'),
    t: L(6, 'Leg thickness'),
    W: L(40, 'Width'),
    c: L(50, 'Rib leg (45°)'),
    rt: L(5, 'Rib thickness'),
    hd: L(5.5, 'Screw hole diameter'),
    hx: L(55, 'Base holes from the upright outer face'),
    hz: L(70, 'Upright holes above the base underside'),
    hy: L(12, 'Holes off the centerline'),
  });
  const v = d.v;
  const vol = (v.A * v.t + (v.B - v.t) * v.t) * v.W + ((v.c * v.c) / 2) * v.rt - 4 * circleArea(v.hd) * v.t;
  P.push(
    project({
      slug: 'ribbed-bracket',
      title: 'Ribbed Shelf Bracket',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 40,
      summary: 'A single Rib feature turns a flexible angle into a stiff shelf bracket.',
      brief:
        'An L-bracket loaded at the tip bends at the corner. A triangular web between the legs, a rib, stops that. The Rib feature builds it from a single line, so you can move or resize it by editing one sketch.',
      skills: { introduces: ['rib'], practices: ['extrude', 'hole', 'lines-rectangles', 'planes'] },
      prerequisites: ['l-bracket', 'shaft-collar-family'],
      learningObjectives: ['Create a rib from an open sketch line.', 'Choose the rib extrusion direction.', 'Place a rib on a symmetric part.'],
      engineeringObjectives: ['Stiffen the corner without adding weight at the tip.'],
      onshapeConcepts: ['Extrude (Symmetric)', 'Rib', 'Hole', 'Mass properties'],
      requirements: [
        'L-profile: base {{dim:A}}, upright {{dim:B}}, both {{dim:t}} thick, {{dim:W}} wide, symmetric about the Front plane.',
        'One {{dim:rt}}-thick rib on the Front plane, a 45° web with {{dim:c}} legs from the inside corner.',
        'Four Ø{{dim:hd}} through holes, {{dim:hy}} either side of center: two in the base {{dim:hx}} from the upright outer face, two in the upright {{dim:hz}} up.',
      ],
      dimensions: d.list,
      constraints: ['The rib is one feature from one sketch line.'],
      steps: steps(
        ['L-profile', 'Sketch on **Front**: the L outline from the origin, base {{dim:A}}, upright {{dim:B}}, thickness {{dim:t}} on both legs. Extrude **Symmetric** {{dim:W}}.'],
        ['Rib line', 'New sketch on **Front**: one line from the upright inner face, {{dim:c}} above the inside corner, to the base top face, {{dim:c}} from the corner. Only a line: no closed region.'],
        ['Rib', '**Rib**: select the line, thickness {{dim:rt}}, extrusion direction **Parallel to sketch plane** so the web fills the triangle toward the part. Keep "Extend profiles up to part" on. {{skill:rib}}'],
        ['Holes', 'Four **Hole** features (or two, each with two points): Simple, Ø{{dim:hd}}, Through, at the positions on the drawing.'],
        ['Verify', 'Read the volume in Mass properties.'],
      ),
      hints: [
        'A rib is a wall defined by its centerline; Onshape adds the thickness and fills up to the part.',
        'Sketch only the diagonal line on the Front plane, which is the mid-plane of the bracket, then let the Rib feature do the rest.',
        'Rib, thickness {{dim:rt}}, direction Parallel to sketch plane.',
        'If the rib grows sideways through the bracket, the direction is Normal to sketch plane; switch it. If it stops short, check the line endpoints touch both faces or enable Extend profiles up to part.',
      ],
      commonMistakes: mistakes(['Sketching a closed triangle and extruding it.', 'Works, but the Rib is one line and stays editable as a rib.'], ['Rib on a plane that is not the mid-plane.', 'The bracket is symmetric about Front, so sketch the rib on Front.']),
      checklist: checklist(['Rib is a single feature from a single line.', 'Holes clear the rib.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true })],
      extensions: ['Add two more ribs at ±{{dim:hy}} using offset planes, then decide which layout stiffens more for the same added material.'],
      solution:
        'A symmetric L-profile extrude, one Rib from a single 45° line on the Front plane (thickness {{dim:rt}}, parallel to the sketch plane), and four Ø{{dim:hd}} holes placed off-center so they clear the rib. The rib adds a {{dim:c}} × {{dim:c}} triangular web.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [0, 0, v.A, 0, v.A, v.t, v.t, v.t, v.t, v.B, 0, v.B], true],
              ['p', [v.t, v.t + v.c, v.t + v.c, v.t, v.t, v.t], true],
              ['dh', 0, 0, v.A, 0, -10, '{A}'],
              ['dv', 0, 0, 0, v.B, -10, '{B}'],
              ['dh', v.t, v.t, v.t + v.c, v.t, -20, '{c}'],
              ['dv', v.A, 0, v.A, v.t, v.A + 7, '{t}'],
              ['cl', v.hx, -3, v.hx, v.t + 3],
              ['dh', 0, v.t, v.hx, v.t, v.B / 2, '{hx}'],
              ['cl', -3, v.hz, v.t + 3, v.hz],
              ['dv', v.t, 0, v.t, v.hz, v.A * 0.9, '{hz}'],
            ],
          },
          {
            name: 'TOP',
            items: [
              ['r', 0, -v.W / 2, v.A, v.W],
              ['r', v.t, -v.rt / 2, v.c, v.rt],
              ['l', v.t, -v.W / 2, v.t, v.W / 2],
              ['c', v.hx, v.hy, v.hd / 2],
              ['c', v.hx, -v.hy, v.hd / 2],
              ['dv', v.A, -v.W / 2, v.A, v.W / 2, v.A + 8, '{W}'],
              ['dv', v.hx, 0, v.hx, v.hy, v.hx + 12, '{hy}'],
              ['dd', v.hx, -v.hy, v.hd / 2, 240, '2X Ø{hd} THRU', 4],
            ],
          },
          {
            name: 'LEFT',
            items: [
              ['r', -v.W / 2, 0, v.W, v.B],
              ['c', -v.hy, v.hz, v.hd / 2],
              ['c', v.hy, v.hz, v.hd / 2],
              ['cm', -v.hy, v.hz, 4],
              ['cm', v.hy, v.hz, 4],
              ['dd', v.hy, v.hz, v.hd / 2, 60, '2X Ø{hd} THRU', 4],
            ],
          },
        ],
      },
      checks: [
        check(v.t + v.c < Math.min(v.A, v.B), 'Rib must fit inside both legs.'),
        check(v.hy - v.hd / 2 > v.rt / 2 + 2, 'Holes must clear the rib by 2 mm.'),
        check(v.hx + v.hd / 2 < v.A - 3, 'Base holes need 3 mm to the base end.'),
        check(v.hz > v.t + v.c + v.hd, 'Upright holes must sit above the rib.'),
      ],
      related: ['l-bracket'],
    }),
  );
}

/* P38 ─ Drafted Parts Tray */
{
  const d = dims({
    L: L(100, 'Length at the base'),
    W: L(60, 'Width at the base'),
    H: L(25, 'Height'),
    t: L(2, 'Wall thickness'),
    a: A(2, 'Draft angle'),
  });
  const v = d.v;
  const Lt = v.L - 2 * v.H * tand(v.a);
  const Wt = v.W - 2 * v.H * tand(v.a);
  P.push(
    project({
      slug: 'drafted-tray',
      title: 'Drafted Parts Tray',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'Why molded parts taper, and how Draft adds the taper without redrawing anything.',
      brief:
        'A part molded in a two-piece mold must slide out of it. Walls exactly parallel to the pull direction scrape and stick, so molded parts get draft: a small taper. You will draft the outside of a tray, then shell it so the inside walls inherit the same draft.',
      skills: { introduces: ['draft'], practices: ['shell', 'extrude', 'verification'] },
      prerequisites: ['ribbed-bracket'],
      learningObjectives: ['Apply Draft with a neutral plane and a pull direction.', 'Order Draft before Shell so the walls stay uniform.', 'Measure the effect of draft.'],
      engineeringObjectives: ['Taper every side wall {{dim:a}} so the tray releases upward from the mold.'],
      onshapeConcepts: ['Draft', 'Neutral plane', 'Shell', 'Measure'],
      requirements: ['Base {{dim:L}} × {{dim:W}}, height {{dim:H}}.', 'All four outside walls drafted {{dim:a}}, narrower at the top.', 'Shelled {{dim:t}} from the top face after drafting.'],
      dimensions: d.list,
      constraints: ['Draft comes before Shell in the feature list.'],
      steps: steps(
        ['Block', 'Sketch on **Top**, center point rectangle {{dim:L}} × {{dim:W}}; extrude {{dim:H}}.'],
        ['Draft', '**Draft**: neutral plane = the bottom face; draft faces = the four side faces; angle {{dim:a}}. Flip the direction if the top gets wider: the requirement is narrower at the top. {{skill:draft}}'],
        ['Shell', '**Shell**: remove the top face, thickness {{dim:t}}. The inside walls come out drafted too because Shell offsets the drafted faces.'],
        ['Measure', 'Measure the long and the short outside edge of the rim. Draft of {{dim:a}} over {{dim:H}} removes 2 × {{dim:H}} × tan({{dim:a}}) from each size.'],
      ),
      hints: [
        'Draft rotates faces about the line where they meet the neutral plane.',
        'Neutral plane at the bottom keeps the base footprint exact; the top shrinks.',
        'Draft (neutral plane: bottom face; faces: four sides; {{dim:a}}), then Shell (top face, {{dim:t}}).',
        'If the rim edges measure {{dim:L}}, the draft went the wrong way or applied to the wrong faces. If the inside walls are vertical, the Shell was placed before the Draft.',
      ],
      commonMistakes: mistakes(['Shell before draft.', 'The inside walls stay vertical and the wall thickness varies.'], ['Top face drafted.', 'Only the side faces get draft.']),
      checklist: checklist(['Draft before Shell.', 'Top narrower than base.'], ['Rim edges measured.']),
      evidence: [
        lengthEvidence('rimLength', 'Rim outside edge, long side', { expected: Lt, absTol: 0.02 }, 'Measure tool: click the long top outside edge.'),
        lengthEvidence('rimWidth', 'Rim outside edge, short side', { expected: Wt, absTol: 0.02 }, 'Measure the short top outside edge.'),
      ],
      extensions: ['Add R1 fillets to the inside floor edges (after the shell) and check the draft still reads correctly with the Draft analysis in curve and surface analysis.'],
      solution: 'Block → Draft ({{dim:a}}, neutral plane at the bottom, pull up, four side faces) → Shell ({{dim:t}}, top face removed). Each rim edge is 2 × {{dim:H}} × tan {{dim:a}} shorter than the base edge.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [-v.L / 2, 0, v.L / 2, 0, Lt / 2, v.H, -Lt / 2, v.H], true],
              ['dh', -v.L / 2, 0, v.L / 2, 0, -8, '{L}'],
              ['dv', v.L / 2, 0, v.L / 2, v.H, v.L / 2 + 10, '{H}'],
              ['ld', (v.L + Lt) / 4, v.H / 2, v.L / 2 + 12, v.H / 2 + 8, 'DRAFT {a}, ALL WALLS'],
            ],
          },
          { name: 'TOP', items: [['r', -v.L / 2, -v.W / 2, v.L, v.W], ['r', -Lt / 2, -Wt / 2, Lt, Wt], ['r', -Lt / 2 + v.t, -Wt / 2 + v.t, Lt - 2 * v.t, Wt - 2 * v.t], ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 8, '{W}'], ['ld', Lt / 2 - 4, Wt / 2 - 4 - v.t, v.L / 2 + 14, v.W / 2 + 8, 'WALL {t}']] },
        ],
      },
      checks: [check(v.a > 0 && v.a <= 5, 'Draft between 0 and 5°.'), check(Lt > 2 * v.t + 10, 'Rim must stay wider than the walls.')],
      related: ['tool-tray'],
    }),
  );
}

/* P39 ─ Swept Drawer Pull */
{
  const d = dims({
    cc: L(96, 'Hole spacing, center to center'),
    h: L(32, 'Height of the bar centerline'),
    R: L(10, 'Bend radius at the centerline'),
    bd: L(10, 'Bar diameter'),
  });
  const v = d.v;
  const path = 2 * (v.h - v.R) + (v.cc - 2 * v.R) + PI * v.R;
  const ro = v.R + v.bd / 2;
  const ri = v.R - v.bd / 2;
  const x = v.cc / 2;
  P.push(
    project({
      slug: 'drawer-pull',
      title: 'Swept Drawer Pull',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 40,
      summary: 'A round bar swept along a path with rounded bends, located with a Pierce constraint.',
      brief:
        'A bar handle is a circle dragged along a path. The path carries the design (hole spacing, height, bend radius), the profile carries the grip size. Keeping them in separate sketches means either can change without touching the other.',
      skills: { introduces: ['sweep', 'pierce'], practices: ['sketch-editing', 'sketch-dimensions', 'hole'] },
      prerequisites: ['drafted-tray'],
      learningObjectives: ['Sketch a sweep path with tangent bends.', 'Position a profile with Pierce.', 'Sweep a profile along a path.'],
      engineeringObjectives: ['Hit the standard {{dim:cc}} hole spacing exactly at the leg centerlines.'],
      onshapeConcepts: ['Sketch fillet', 'Pierce constraint', 'Sweep', 'Hole (tapped)'],
      requirements: ['Leg centerlines {{dim:cc}} apart; bar centerline {{dim:h}} high; bends R{{dim:R}} at the centerline.', 'Ø{{dim:bd}} round bar, flat leg ends on the drawer face.', 'M4 tapped hole, 8 deep, in each leg end (after verification).'],
      dimensions: d.list,
      constraints: ['Path and profile are separate sketches.'],
      steps: steps(
        ['Path', 'Sketch on **Front**: a line up from (−{{dim:cc}}/2, 0), across, and down to ({{dim:cc}}/2, 0): three lines forming an upside-down U, symmetric about the vertical axis, {{dim:h}} tall. Sketch fillet both corners R{{dim:R}}. Dimension the leg spacing {{dim:cc}}.'],
        ['Profile', 'Sketch on **Top** (normal to the legs at their start). Draw a Ø{{dim:bd}} circle near the left leg. Select its center and the path, press [[Shift+G]]: **Pierce** snaps the center to where the path crosses the Top plane. {{skill:pierce}}'],
        ['Sweep', '**Sweep**: profile = the circle region, path = the path sketch edges (select all five). New part. {{skill:sweep}}'],
        ['Verify', 'Read the volume before adding the holes.'],
        ['Holes', '**Hole** on each leg end face: Tapped, M4 × 0.7, Blind 8.'],
      ),
      hints: [
        'A sweep is a profile that follows a path. Design the path first; it holds the key dimensions.',
        'Path on Front, profile on Top, joined by a Pierce constraint so the profile sits exactly on the path.',
        'Sketch fillets at the path corners, Pierce ([[Shift+G]]) the circle center to the path, Sweep with all path edges selected.',
        'If Sweep fails, the path corners are sharp or the profile is not on the path. A bend radius smaller than the bar radius also fails: R{{dim:R}} must exceed {{dim:bd}}/2.',
      ],
      commonMistakes: mistakes(['Circle placed by eye near the path.', 'Use Pierce so it sits exactly on the path.'], ['Sharp path corners.', 'Sweep needs tangent-continuous paths for a smooth bar.']),
      checklist: checklist(['Path fully defined with R{{dim:R}} bends.', 'Profile located by Pierce.', 'Leg ends flat.'], ['Volume verified before the holes.']),
      evidence: [volumeEvidence((PI * v.bd * v.bd * path) / 4, { required: true, help: 'Before the Hole features (drag the rollback bar above them, or verify before adding them). For a sweep, volume = profile area × path length.' })],
      extensions: ['Make the handle configurable for 128 mm hole spacing with a List input driving the path spacing.'],
      solution:
        'Path: three lines with two R{{dim:R}} sketch fillets, legs {{dim:cc}} apart and {{dim:h}} high. Profile: Ø{{dim:bd}} circle on Top, pierced to the path. The swept volume equals the circle area times the path length: 2({{dim:h}} − {{dim:R}}) + ({{dim:cc}} − 2 × {{dim:R}}) + π × {{dim:R}}.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['l', -x - v.bd / 2, 0, -x - v.bd / 2, v.h - v.R],
              ['a', -x + v.R, v.h - v.R, ro, 180, 90],
              ['l', -x + v.R, v.h + v.bd / 2, x - v.R, v.h + v.bd / 2],
              ['a', x - v.R, v.h - v.R, ro, 90, 0],
              ['l', x + v.bd / 2, v.h - v.R, x + v.bd / 2, 0],
              ['l', -x + v.bd / 2, 0, -x + v.bd / 2, v.h - v.R],
              ['a', -x + v.R, v.h - v.R, ri, 180, 90],
              ['l', -x + v.R, v.h - v.bd / 2, x - v.R, v.h - v.bd / 2],
              ['a', x - v.R, v.h - v.R, ri, 90, 0],
              ['l', x - v.bd / 2, v.h - v.R, x - v.bd / 2, 0],
              ['l', -x - v.bd / 2, 0, -x + v.bd / 2, 0],
              ['l', x - v.bd / 2, 0, x + v.bd / 2, 0],
              ['cl', -x, -3, -x, v.h - v.R],
              ['cl', x, -3, x, v.h - v.R],
              ['a', -x + v.R, v.h - v.R, v.R, 180, 90, 'c'],
              ['cl', -x + v.R, v.h, x - v.R, v.h],
              ['dh', -x, 0, x, 0, -10, '{cc}'],
              ['dv', x, 0, x, v.h, x + 16, '{h}'],
              ['dr', -x + v.R, v.h - v.R, v.R, 135, 'R{R}'],
              ['dh', x - v.bd / 2, v.h / 2, x + v.bd / 2, v.h / 2, v.h / 2 - 12, 'Ø{bd}'],
            ],
          },
        ],
      },
      checks: [check(v.R > v.bd / 2, 'Bend radius must exceed the bar radius.'), check(v.h > v.R + v.bd, 'Legs must be taller than the bend.')],
      related: ['compression-spring'],
    }),
  );
}

/* P40 ─ Compression Spring */
{
  const d = dims({
    Dm: L(20, 'Mean coil diameter'),
    wd: L(2, 'Wire diameter'),
    p: L(6, 'Pitch'),
    n: N(8, 'Active turns'),
    Lf: L(48, 'Helix height (turns × pitch)'),
  });
  const v = d.v;
  const Lh = helixLength(v.Dm / 2, v.p, v.n);
  P.push(
    project({
      slug: 'compression-spring',
      title: 'Compression Spring',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'A helix, a plane normal to its start, and a swept wire.',
      brief:
        'Springs, augers and threads all follow a helix. Here you build one from a sketch circle, put a plane at the start of the helix so the wire profile is exactly perpendicular to it, and sweep. The wire volume then checks the whole setup.',
      skills: { introduces: ['helix'], practices: ['sweep', 'pierce', 'planes'] },
      prerequisites: ['drawer-pull'],
      learningObjectives: ['Create a helix from a circular edge with turns and pitch.', 'Create a plane normal to a curve at a point.', 'Sweep along a 3D curve.'],
      engineeringObjectives: ['Model the wire so its mean coil diameter is exact.'],
      onshapeConcepts: ['Helix', 'Plane (Curve point)', 'Pierce', 'Sweep'],
      requirements: ['Mean diameter {{dim:Dm}}, pitch {{dim:p}}, {{dim:n}} turns (height {{dim:Lf}}).', 'Ø{{dim:wd}} wire.', 'Open, unground ends (a simplification; real compression springs usually have closed and ground ends).'],
      dimensions: d.list,
      constraints: ['The helix is driven by a Ø{{dim:Dm}} circle.'],
      steps: steps(
        ['Base circle', 'Sketch on **Top**: a Ø{{dim:Dm}} circle on the origin. Close the sketch.'],
        ['Helix', '**Helix**: select the circle (sketch circles count as circular edges). Type **Turns and pitch**: {{dim:n}} turns, pitch {{dim:p}}. {{skill:helix}}'],
        ['Normal plane', '**Plane** → type **Curve point**: select the helix; the plane sits at its end, normal to it. Use the start end (flip if needed).'],
        ['Wire profile', 'Sketch on that plane: a Ø{{dim:wd}} circle; Pierce ([[Shift+G]]) its center to the helix.'],
        ['Sweep', '**Sweep**: profile = the small circle, path = the helix. Hide the base circle sketch.'],
        ['Verify', 'Wire volume = wire area × helix length. Enter the Mass properties volume.'],
      ),
      hints: [
        'The spring is a circle swept along a helix; everything depends on the helix being right.',
        'Build the helix from the mean diameter, then place the wire profile on a plane normal to the helix start.',
        'Helix (Turns and pitch), Plane (Curve point), sketch Ø{{dim:wd}} with Pierce, Sweep.',
        'If the sweep twists or fails, the profile plane is not normal to the helix at its start. Recreate it with Curve point on the start vertex.',
      ],
      commonMistakes: mistakes(['Helix drawn from the outside diameter.', 'The helix is the wire centerline: use the mean diameter.'], ['Profile on the Front plane.', 'It must be normal to the path at the start.']),
      checklist: checklist(['Helix from the Ø{{dim:Dm}} circle.', 'Profile pierced to the helix.'], ['Wire volume verified.']),
      evidence: [volumeEvidence((PI * v.wd * v.wd * Lh) / 4, { required: true, relTol: 0.01, help: 'Mass properties of the swept wire. Helix length = turns × √((π × Dm)² + pitch²).' })],
      extensions: ['Close and grind the ends: add a zero-pitch turn at each end (two extra helices) and cut both ends flat with an Extrude Remove.'],
      solution:
        'A Ø{{dim:Dm}} sketch circle drives a Helix ({{dim:n}} turns, pitch {{dim:p}}). A Curve point plane at the helix start carries a Ø{{dim:wd}} circle pierced to the helix, swept along it. The helix length is {{dim:n}} × √((π × {{dim:Dm}})² + {{dim:p}}²) ≈ 505 mm.',
      drawing: {
        views: [
          {
            name: 'FRONT (SIMPLIFIED)',
            items: [
              ...range(v.n + 1, (i) => ['l', -v.Dm / 2, i * v.p, v.Dm / 2, i * v.p + v.p / 2, 't'] as DrawingItem),
              ['l', -v.Dm / 2 - v.wd / 2, 0, -v.Dm / 2 - v.wd / 2, v.Lf],
              ['l', v.Dm / 2 + v.wd / 2, 0, v.Dm / 2 + v.wd / 2, v.Lf],
              ['cl', 0, -3, 0, v.Lf + 3],
              ['dh', -v.Dm / 2, v.Lf, v.Dm / 2, v.Lf, v.Lf + 8, 'Ø{Dm} MEAN'],
              ['dv', v.Dm / 2 + v.wd / 2, 0, v.Dm / 2 + v.wd / 2, v.Lf, v.Dm / 2 + 10, '{Lf}'],
              ['dv', -v.Dm / 2 - v.wd / 2, 0, -v.Dm / 2 - v.wd / 2, v.p, -v.Dm / 2 - 10, '{p}'],
              ['t', 0, -8, '{n} TURNS, WIRE Ø{wd}', 'm'],
            ],
          },
        ],
      },
      checks: [check(Math.abs(v.n * v.p - v.Lf) < 1e-9, 'Height must equal turns × pitch.'), check(v.p > v.wd * 1.5, 'Pitch must leave space between coils.')],
      related: ['drawer-pull', 'hex-bolt'],
    }),
  );
}

/* P41 ─ M8 Hex Bolt */
{
  const d = dims({
    s: L(13, 'Head across flats (ISO 4017, M8)'),
    k: L(5.3, 'Head height'),
    dd: L(8, 'Nominal diameter'),
    l: L(30, 'Length under the head'),
    c: L(1, 'Tip chamfer, 45°'),
    pitch: L(1.25, 'Thread pitch (coarse)'),
  });
  const v = d.v;
  const vol = hexArea(v.s) * v.k + circleArea(v.dd) * v.l - outerChamferVolume(v.dd / 2, v.c);
  P.push(
    project({
      slug: 'hex-bolt',
      title: 'M8 × 30 Hex Bolt',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 35,
      summary: 'A standard bolt with a cosmetic thread, and why its volume does not change.',
      brief:
        'In real projects you insert bolts from a library. Modeling one once teaches what a thread callout means and how Onshape represents threads: the External thread feature adds a cosmetic thread that drawings understand, without slowing the model with helical geometry.',
      skills: { introduces: ['threads'], practices: ['slots-polygons', 'extrude', 'chamfer'] },
      prerequisites: ['compression-spring', 'hex-nut-blank'],
      learningObjectives: ['Read an ISO bolt designation.', 'Add a cosmetic External thread.', 'Tell cosmetic from modeled threads.'],
      engineeringObjectives: ['Match ISO 4017 head and thread sizes for M8.'],
      onshapeConcepts: ['Circumscribed polygon', 'Extrude', 'Chamfer', 'External thread'],
      requirements: [
        'Hex head {{dim:s}} across flats, {{dim:k}} high (simplified: no 30° head chamfer or washer face).',
        'Ø{{dim:dd}} shank, {{dim:l}} under the head, fully threaded M8 × {{dim:pitch}} (cosmetic).',
        '{{dim:c}} × 45° chamfer at the tip.',
      ],
      dimensions: d.list,
      constraints: ['No modeled thread in this part.'],
      steps: steps(
        ['Head', 'Sketch on **Top**: circumscribed hexagon on the origin, {{dim:s}} across flats. Extrude {{dim:k}}.'],
        ['Shank', 'Sketch on the underside of the head: Ø{{dim:dd}} circle, concentric. Extrude {{dim:l}} away from the head (Add).'],
        ['Tip chamfer', '**Chamfer** the tip edge, {{dim:c}}.'],
        ['External thread', '**External thread**: select the shank\'s circular edge at the tip; Standard ISO, size M8 × {{dim:pitch}}; End type **Up to next** (it runs to the head). A cosmetic thread appears. {{skill:threads}}'],
        ['Verify', 'Read the volume. It is the same as before the thread: cosmetic threads do not change geometry.'],
      ),
      hints: [
        'A bolt is a head, a shank and a thread specification. The thread is information, not geometry.',
        'Model head and shank as simple solids, then add the thread as a cosmetic feature.',
        'Circumscribed polygon + Extrude, circle + Extrude, Chamfer, External thread (ISO, M8 × 1.25).',
        'If the thread size list does not offer M8, the selected edge is not Ø8; check the shank diameter.',
      ],
      commonMistakes: mistakes(['Modeling the thread with a helix for an assembly part.', 'Use the cosmetic External thread; model threads only when you print them.'], ['Shank drawn at the thread minor diameter.', 'External threads are modeled at the nominal diameter.']),
      checklist: checklist(['Cosmetic thread visible.', 'Head across flats {{dim:s}}.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true, help: 'Mass properties volume in mm³. The cosmetic thread adds no volume.' })],
      extensions: ['Save a copy for 3D printing and replace the cosmetic thread with a modeled one: a triangular profile swept along a helix of pitch {{dim:pitch}}, with 0.2 mm of clearance for printing.'],
      solution:
        'Hexagon ({{dim:s}} AF) extruded {{dim:k}}, a Ø{{dim:dd}} shank extruded {{dim:l}}, a {{dim:c}} tip chamfer, and an External thread M8 × {{dim:pitch}} ending at the head. Because the thread is cosmetic, the volume equals the plain head plus shank minus the chamfer.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.s / 2, v.l, v.s, v.k],
              ['l', 0, v.l, 0, v.l + v.k],
              ['p', [-v.dd / 2, v.l, -v.dd / 2, v.c, -v.dd / 2 + v.c, 0, v.dd / 2 - v.c, 0, v.dd / 2, v.c, v.dd / 2, v.l], false],
              ['l', -v.dd / 2 + 0.6, v.c, -v.dd / 2 + 0.6, v.l, 'h'],
              ['l', v.dd / 2 - 0.6, v.c, v.dd / 2 - 0.6, v.l, 'h'],
              ['cl', 0, -3, 0, v.l + v.k + 3],
              ['dv', v.s / 2, v.l, v.s / 2, v.l + v.k, v.s / 2 + 8, '{k}'],
              ['dv', v.dd / 2, 0, v.dd / 2, v.l, v.s / 2 + 8, '{l}'],
              ['dh', -v.dd / 2, 0, v.dd / 2, 0, -8, 'Ø{dd}'],
              ['ld', -v.dd / 2 + 0.6, v.l / 2, -v.s - 8, v.l / 2, 'M8 × {pitch}'],
            ],
          },
          { name: 'TOP', items: [['ng', 6, 0, 0, v.s / Math.sqrt(3), 30], ['c', 0, 0, v.dd / 2, 'h'], ['dh', -v.s / 2, 0, v.s / 2, 0, -12, '{s}']] },
        ],
      },
      checks: [check(v.s > v.dd * 1.5, 'Head must be wider than the shank.'), check(v.c < v.dd / 4, 'Tip chamfer must be small.')],
      related: ['hex-nut-blank', 'compression-spring'],
    }),
  );
}

/* P42 ─ Lofted Funnel */
{
  const d = dims({
    D1: L(80, 'Rim diameter'),
    D2: L(12, 'Spout diameter'),
    hc: L(60, 'Cone height'),
    hs: L(30, 'Spout length'),
    t: L(1.6, 'Wall thickness'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'lofted-funnel',
      title: 'Lofted Funnel',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 30,
      summary: 'A loft between two circles on different planes, merged with a spout and shelled.',
      brief:
        'Loft blends between profiles on different planes. Between two circles it makes a cone, which you could also revolve, but the same workflow later blends squares into circles and airfoils into each other. You will loft, merge a spout, and shell the whole thing in one feature.',
      skills: { introduces: ['loft'], practices: ['planes', 'shell', 'extrude'] },
      prerequisites: ['hex-bolt'],
      learningObjectives: ['Loft between two profiles.', 'Use a face as a loft profile.', 'Shell through several features at once.'],
      engineeringObjectives: ['Keep a constant {{dim:t}} wall through cone and spout.'],
      onshapeConcepts: ['Plane (Offset)', 'Loft', 'Extrude', 'Shell'],
      requirements: ['Spout Ø{{dim:D2}} × {{dim:hs}}.', 'Cone from Ø{{dim:D2}} to Ø{{dim:D1}} over {{dim:hc}}.', 'Shelled {{dim:t}}, open at the rim and the spout end.'],
      dimensions: d.list,
      constraints: ['Loft, not revolve, for the cone.'],
      steps: steps(
        ['Spout', 'Sketch on **Top**: Ø{{dim:D2}} circle; extrude {{dim:hs}} **downward**.'],
        ['Rim plane', '**Plane**: Offset from Top by {{dim:hc}}. Sketch a Ø{{dim:D1}} circle on it, concentric with the spout.'],
        ['Loft', '**Loft** (Add): profiles = the spout\'s top face and the Ø{{dim:D1}} sketch region. With only two profiles and no end conditions the result is a straight cone. {{skill:loft}}'],
        ['Verify before shelling', 'Read the solid volume now: a frustum plus the spout cylinder.'],
        ['Shell', '**Shell**: remove the rim face and the spout end face, thickness {{dim:t}}.'],
      ),
      hints: [
        'A loft needs profiles on different planes and blends between them.',
        'Model the spout first; its top face becomes the small loft profile, so cone and spout match exactly.',
        'Extrude spout → Offset plane → circle → Loft (Add) → Shell (two faces removed).',
        'If the loft twists or looks wavy, you have extra profiles or end conditions; two circles with defaults give a clean cone.',
      ],
      commonMistakes: mistakes(['Lofting to a second sketch circle at z = 0 instead of the spout face.', 'Using the face keeps cone and spout identical in size.'], ['Shelling each feature separately.', 'One Shell removing both end faces makes a continuous wall.']),
      checklist: checklist(['Loft between spout face and rim sketch.', 'One Shell with two faces removed.'], ['Solid volume verified before the shell.']),
      evidence: [volumeEvidence(frustumVolume(v.D1 / 2, v.D2 / 2, v.hc) + circleArea(v.D2) * v.hs, { required: true, help: 'Before the Shell: drag the rollback bar above it. Frustum = π h (R² + Rr + r²) / 3.' })],
      extensions: ['Replace the round rim with a 70 × 70 square profile, which a revolve could never make, and compare the shape.'],
      solution: 'Spout extruded down {{dim:hs}}; a plane {{dim:hc}} up carries the Ø{{dim:D1}} rim circle; Loft (Add) from the spout face to the rim; one Shell ({{dim:t}}) removing the rim and spout faces. Before the shell the solid is a frustum plus a cylinder.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [-v.D2 / 2, -v.hs, v.D2 / 2, -v.hs, v.D2 / 2, 0, v.D1 / 2, v.hc, -v.D1 / 2, v.hc, -v.D2 / 2, 0], true],
              ['l', -v.D2 / 2, 0, v.D2 / 2, 0, 't'],
              ['cl', 0, -v.hs - 4, 0, v.hc + 4],
              ['dh', -v.D1 / 2, v.hc, v.D1 / 2, v.hc, v.hc + 8, 'Ø{D1}'],
              ['dh', -v.D2 / 2, -v.hs, v.D2 / 2, -v.hs, -v.hs - 8, 'Ø{D2}'],
              ['dv', v.D1 / 2, 0, v.D1 / 2, v.hc, v.D1 / 2 + 8, '{hc}'],
              ['dv', v.D2 / 2, -v.hs, v.D2 / 2, 0, v.D2 / 2 + 10, '{hs}'],
              ['ld', -v.D1 / 4, v.hc / 2, -v.D1 / 2 - 10, v.hc / 2 + 10, 'WALL {t}'],
            ],
          },
        ],
      },
      checks: [check(v.D2 > 4 * v.t, 'Spout bore must stay open after shelling.')],
      related: ['pencil-cup'],
    }),
  );
}

/* P43 ─ Wrapped Grip Ribs */
{
  const d = dims({
    D: L(30, 'Handle diameter'),
    Lh: L(100, 'Handle length'),
    rl: L(60, 'Rib length'),
    rw: L(3, 'Rib width (around the circumference)'),
    rh: L(0.6, 'Rib height'),
    n: N(8, 'Number of ribs'),
    ro: L(20, 'Rib start from the bottom end'),
  });
  const v = d.v;
  const oneRib = v.rl * v.rw * v.rh * (1 + v.rh / v.D);
  P.push(
    project({
      slug: 'grip-ribs',
      title: 'Handle with Wrapped Grip Ribs',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 30,
      summary: 'Flat sketch geometry wrapped onto a cylinder as raised ribs.',
      brief:
        'Grip textures, scales and labels on round parts are drawn flat and wrapped onto the curved face. Wrap preserves lengths along the surface, so a rectangle drawn 3 mm wide becomes a rib exactly 3 mm wide around the circumference.',
      skills: { introduces: ['wrap'], practices: ['circular-pattern', 'extrude', 'boolean'] },
      prerequisites: ['lofted-funnel'],
      learningObjectives: ['Wrap sketch regions onto a cylinder as a solid.', 'Choose between New and Add, and control thickness direction.', 'Pattern wrapped features around an axis.'],
      engineeringObjectives: ['Raise each rib {{dim:rh}} above the surface, outward.'],
      onshapeConcepts: ['Wrap (Solid body)', 'U shift / V shift', 'Circular pattern', 'Boolean'],
      requirements: ['Handle Ø{{dim:D}} × {{dim:Lh}}.', '{{dim:n}} ribs, each {{dim:rl}} long, {{dim:rw}} wide, {{dim:rh}} high, starting {{dim:ro}} from the bottom, equally spaced.'],
      dimensions: d.list,
      constraints: ['Ribs made with Wrap, not with extruded boxes.'],
      steps: steps(
        ['Handle', 'Sketch on **Top**: Ø{{dim:D}} circle; extrude {{dim:Lh}}.'],
        ['Flat rib', 'Sketch on **Right**: a rectangle {{dim:rw}} wide and {{dim:rl}} tall, bottom edge {{dim:ro}} above the origin, centered on the vertical axis.'],
        ['Wrap one rib', '**Wrap**: type **Solid body**, operation **New**, tools = the rectangle region, target = the cylindrical face, thickness {{dim:rh}} outward. Adjust U shift / V shift if the rib is not where the drawing shows. Read the single rib\'s volume now (it is a separate part). {{skill:wrap}}'],
        ['Merge and pattern', '**Boolean** union the rib with the handle, then **Circular pattern** the Wrap and Boolean features {{dim:n}}× around the handle axis. Or wrap with **Add** and pattern that single feature.'],
        ['Verify', 'Count the ribs and read the total volume.'],
      ),
      hints: [
        'Wrap maps a flat drawing onto a curved face without stretching it.',
        'Draw one rib flat, wrap it, then pattern it around the axis.',
        'Wrap: Solid body, thickness {{dim:rh}}, target = the cylinder face; then Circular pattern.',
        'If the single-rib volume is about 4 % lower than expected, the thickness went inward. Flip its direction.',
      ],
      commonMistakes: mistakes(['Ribs extruded from a tangent plane.', 'They would have flat tops; wrapped ribs follow the curvature.'], ['Wrapping all eight rectangles drawn flat.', 'Works, but patterning one rib keeps a single parameter for spacing.']),
      checklist: checklist(['Rib made with Wrap.', '{{dim:n}} ribs, equally spaced.'], ['Single rib volume checked before merging.']),
      evidence: [
        volume('rib', 'One wrapped rib (created with New)', oneRib, 'Select only the rib part in Mass properties. Outward thickness t on radius R gives area × t × (1 + t / 2R).', 0.015),
        volumeEvidence(circleArea(v.D) * v.Lh + v.n * oneRib, { required: true, relTol: 0.003, help: 'Total volume after the union and pattern.' }),
      ],
      extensions: ['Wrap your initials as raised text (0.4 mm) on the opposite end, using Wrap with the Split face option first to see where it lands.'],
      solution:
        'A Ø{{dim:D}} × {{dim:Lh}} cylinder, one {{dim:rw}} × {{dim:rl}} rectangle on the Right plane wrapped as a solid {{dim:rh}} outward, unioned and patterned {{dim:n}}× about the axis. Each rib is {{dim:rl}} × {{dim:rw}} × {{dim:rh}} × (1 + {{dim:rh}}/{{dim:D}}) because its outer face sits on a larger radius.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.D / 2, 0, v.D, v.Lh],
              ...range(v.n, (i) => (360 * i) / v.n).flatMap((th): DrawingItem[] => {
                const Ro = v.D / 2 + v.rh;
                if (Math.abs(sind(th)) < 1e-6) return [['r', cosd(th) > 0 ? v.D / 2 : -Ro, v.ro, v.rh, v.rl]];
                if (sind(th) > 0) return [];
                const a = Ro * cosd(th + 5.73);
                const b = Ro * cosd(th - 5.73);
                return [['r', Math.min(a, b), v.ro, Math.abs(b - a), v.rl]];
              }),
              ['cl', 0, -3, 0, v.Lh + 3],
              ['dh', -v.D / 2, 0, v.D / 2, 0, -8, 'Ø{D}'],
              ['dv', v.D / 2, 0, v.D / 2, v.Lh, v.D / 2 + 14, '{Lh}'],
              ['dv', -v.rw / 2, 0, -v.rw / 2, v.ro, -v.D / 2 - 8, '{ro}'],
              ['dv', v.rw / 2, v.ro, v.rw / 2, v.ro + v.rl, v.D / 2 + 6, '{rl}'],
            ],
          },
          { name: 'TOP', items: [['c', 0, 0, v.D / 2], ...range(v.n, (i) => (360 * i) / v.n).flatMap((th): DrawingItem[] => [
            ['a', 0, 0, v.D / 2 + v.rh, th - 5.73, th + 5.73],
            ['l', (v.D / 2) * cosd(th - 5.73), (v.D / 2) * sind(th - 5.73), (v.D / 2 + v.rh) * cosd(th - 5.73), (v.D / 2 + v.rh) * sind(th - 5.73)],
            ['l', (v.D / 2) * cosd(th + 5.73), (v.D / 2) * sind(th + 5.73), (v.D / 2 + v.rh) * cosd(th + 5.73), (v.D / 2 + v.rh) * sind(th + 5.73)],
          ]), ['t', 0, -v.D / 2 - 8, '{n}X RIBS', 'm']] },
        ],
      },
      checks: [check(v.ro + v.rl <= v.Lh - 10, 'Ribs must stop 10 mm short of the top.'), check(v.n * v.rw < PI * v.D * 0.5, 'Ribs must cover less than half the circumference.')],
      related: ['drawer-pull'],
    }),
  );
}

/* P44 ─ Soap Dish with Full-Round Ribs */
{
  const d = dims({
    pl: L(110, 'Plate length'),
    pw: L(80, 'Plate width'),
    pt: L(4, 'Plate thickness'),
    pr: L(10, 'Plate corner radius'),
    n: N(5, 'Number of ribs'),
    rl: L(70, 'Rib length'),
    rw: L(3, 'Rib width'),
    rh: L(6, 'Rib height above the plate'),
    rp: L(12, 'Rib pitch'),
  });
  const v = d.v;
  const ribSection = v.rw * (v.rh - v.rw / 2) + (PI * v.rw * v.rw) / 8;
  const xs = range(v.n, (i) => (i - (v.n - 1) / 2) * v.rp);
  P.push(
    project({
      slug: 'soap-dish',
      title: 'Soap Dish with Full-Round Ribs',
      module: 'advanced-features',
      type: 'part',
      independence: 'guided',
      difficulty: 5,
      minutes: 30,
      summary: 'Full round fillets on thin ribs, patterned together with the ribs they belong to.',
      brief:
        'A fillet radius typed by hand on a thin rib never quite meets in the middle. A full round fillet replaces the whole top face with one blend between the two sides, whatever the rib width. You will round one rib and pattern rib and fillet together.',
      skills: { introduces: ['advanced-fillets'], practices: ['fillet', 'linear-pattern', 'extrude'] },
      prerequisites: ['grip-ribs'],
      learningObjectives: ['Create a Full round fillet.', 'Pattern a feature together with its fillet.', 'Relate fillet geometry to cross-section area.'],
      engineeringObjectives: ['Round the rib tops so water runs off and the soap does not stick.'],
      onshapeConcepts: ['Fillet (Full round)', 'Linear pattern (feature pattern)', 'Sketch fillet'],
      requirements: ['Plate {{dim:pl}} × {{dim:pw}} × {{dim:pt}}, R{{dim:pr}} corners.', '{{dim:n}} ribs {{dim:rw}} × {{dim:rh}} × {{dim:rl}}, pitch {{dim:rp}}, centered, full-round tops.'],
      dimensions: d.list,
      constraints: ['One rib is modeled; the others are a pattern of rib and fillet.'],
      steps: steps(
        ['Plate', 'Sketch on **Top**: center point rectangle {{dim:pl}} × {{dim:pw}}, sketch fillets R{{dim:pr}}; extrude {{dim:pt}}.'],
        ['First rib', 'Sketch on the plate top: a {{dim:rw}} × {{dim:rl}} rectangle, centered in length, its centerline {{dim:rp}} × 2 left of center. Extrude {{dim:rh}} (Add).'],
        ['Full round', '**Fillet** → type **Full round**. Select one long side face of the rib, then the opposite side face, then the top face to replace. {{skill:advanced-fillets}}'],
        ['Pattern both', '**Linear pattern**, feature pattern: select the rib extrude and the full round, direction along the plate length, {{dim:rp}} spacing, {{dim:n}} instances.'],
        ['Verify', 'Read the volume.'],
      ),
      hints: [
        'A full round is a fillet defined by the faces it spans, not by a radius.',
        'Round one rib, then pattern the rib and its fillet together so every rib is identical.',
        'Fillet type Full round: side face, opposite side face, center face. Then a feature Linear pattern with both features.',
        'Onshape cannot full-round non-contiguous faces in one go, which is why the pattern comes after the fillet.',
      ],
      commonMistakes: mistakes(['An R1.5 edge fillet on each top edge.', 'It leaves a sliver of flat top; Full round removes the face completely.'], ['Patterning only the rib.', 'Add the fillet to the same pattern.']),
      checklist: checklist(['Full round on the first rib.', 'Feature pattern includes the fillet.'], ['Volume verified.']),
      evidence: [volumeEvidence(rrArea(v.pl, v.pw, v.pr) * v.pt + v.n * ribSection * v.rl, { required: true, help: 'Each rib section is a rectangle plus a half circle of diameter {{dim:rw}}.' })],
      extensions: ['Add a variable fillet along the plate rim: R1 at the ends of the long edges rising to R3 in the middle.'],
      solution: 'A rounded plate, one rib extruded on its top, a Full round fillet on that rib (side, opposite side, top), then a feature Linear pattern of rib and fillet, {{dim:n}} instances at {{dim:rp}}. Each rib cross-section is {{dim:rw}} × ({{dim:rh}} − {{dim:rw}}/2) plus a half disk.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', -v.pl / 2, -v.pw / 2, v.pl, v.pw, v.pr],
              ...xs.map((x) => ['r', x - v.rw / 2, -v.rl / 2, v.rw, v.rl] as DrawingItem),
              ['dh', -v.pl / 2, -v.pw / 2, v.pl / 2, -v.pw / 2, -v.pw / 2 - 10, '{pl}'],
              ['dv', v.pl / 2, -v.pw / 2, v.pl / 2, v.pw / 2, v.pl / 2 + 10, '{pw}'],
              ['dh', xs[0]!, v.rl / 2, xs[1]!, v.rl / 2, v.pw / 2 + 6, '{rp}'],
              ['dv', xs[v.n - 1]! + v.rw / 2, -v.rl / 2, xs[v.n - 1]! + v.rw / 2, v.rl / 2, v.pl / 2 - 12, '{rl}'],
              ['dr', v.pl / 2 - v.pr, v.pw / 2 - v.pr, v.pr, 45, 'R{pr}'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', -v.pl / 2, 0, v.pl, v.pt],
              ...xs.flatMap((x) => [
                ['l', x - v.rw / 2, v.pt, x - v.rw / 2, v.pt + v.rh - v.rw / 2] as DrawingItem,
                ['l', x + v.rw / 2, v.pt, x + v.rw / 2, v.pt + v.rh - v.rw / 2] as DrawingItem,
                ['a', x, v.pt + v.rh - v.rw / 2, v.rw / 2, 0, 180] as DrawingItem,
              ]),
              ['dv', v.pl / 2, 0, v.pl / 2, v.pt, v.pl / 2 + 8, '{pt}'],
              ['dv', xs[v.n - 1]! + v.rw / 2, v.pt, xs[v.n - 1]! + v.rw / 2, v.pt + v.rh, xs[v.n - 1]! + 12, '{rh}'],
              ['dh', xs[0]! - v.rw / 2, v.pt + 2, xs[0]! + v.rw / 2, v.pt + 2, v.pt + v.rh + 8, '{rw}'],
            ],
          },
        ],
      },
      checks: [check(xs[v.n - 1]! + v.rw / 2 < v.pl / 2 - v.pr, 'Ribs must stay clear of the plate corners.'), check(v.rl < v.pw - 6, 'Ribs must end 3 mm inside the plate.')],
      related: ['drink-coaster'],
    }),
  );
}

export const level2a = P;
