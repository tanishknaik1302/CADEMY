/* LEVEL 4 · Modules 4.3 Sheet Metal, 4.4 Design for Manufacturing, 4.5 Engineering Drawings */
import { A, L, N, check, checklist, countEvidence, dims, lengthEvidence, mistakes, project, steps, urlEvidence, volumeEvidence } from '../define';
import { PI, circleArea, rrArea, tand } from '../geometry';
import type { DrawingItem, ProjectSource } from '../types';

const P: ProjectSource[] = [];

/** Quarter-annulus area of a 90° bend with inside radius R and thickness T. */
const bendArea = (R: number, T: number) => (PI / 4) * ((R + T) ** 2 - R * R);
/** Neutral-axis length of a 90° bend (flat-pattern bend allowance). */
const bendAllowance = (R: number, T: number, K: number) => (PI / 2) * (R + K * T);

/* ═══════════════════════════ 4.3 Sheet Metal ═══════════════════════════ */

/* P102 ─ Sheet Metal L-Bracket from a Profile */
{
  const d = dims({
    a: L(40, 'Upright, inside, to the virtual sharp'),
    b: L(30, 'Base leg, inside, to the virtual sharp'),
    W: L(50, 'Width'),
    T: L(1.5, 'Thickness'),
    R: L(1.5, 'Inside bend radius'),
    K: { value: 0.45, label: 'K factor', kind: 'ratio' as const },
  });
  const v = d.v;
  const straights = v.a - v.R + (v.b - v.R);
  const vol = v.W * (v.T * straights + bendArea(v.R, v.T));
  const flat = straights + bendAllowance(v.R, v.T, v.K);
  P.push(
    project({
      slug: 'sheet-l-bracket',
      title: 'Sheet Metal L-Bracket from a Profile',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'A bent bracket made from one sketched profile, with its flat length predicted from the K factor.',
      brief:
        'Sheet metal parts are flat blanks bent on a brake. Onshape models the bent part and keeps its flat pattern in sync. How long the blank must be depends on where the neutral axis sits in each bend, set by the K factor. You will predict it and check it.',
      skills: { introduces: ['sheet-metal-model'], practices: ['lines-rectangles', 'sketch-dimensions', 'verification'] },
      prerequisites: ['debug-challenge', 'l-bracket'],
      learningObjectives: ['Create a sheet metal part from an open profile.', 'Set thickness, bend radius and K factor.', 'Relate bent and flat dimensions.'],
      engineeringObjectives: ['Blank length = straight lengths + bend allowance π/2 × (R + K × T).'],
      onshapeConcepts: ['Sheet metal model (Extrude)', 'Thickness, bend radius, K factor', 'Sheet metal table and flat view'],
      requirements: ['Inside legs {{dim:a}} and {{dim:b}} to the virtual sharp, {{dim:W}} wide.', 'Thickness {{dim:T}}, inside bend radius {{dim:R}}, K factor {{dim:K}}.', 'Material outside the sketch (the sketch is the inside of the bracket).'],
      dimensions: d.list,
      constraints: ['One sketch, one Sheet metal model feature.'],
      steps: steps(
        ['Profile', 'Sketch on **Front**: two lines forming an L, vertical {{dim:a}}, horizontal {{dim:b}}, meeting at a sharp corner. Onshape adds the bend radius itself.'],
        ['Sheet metal model', '**Sheet metal model**, option **Extrude**: select the two lines, end type Blind, depth {{dim:W}}. Thickness {{dim:T}}, Bend radius {{dim:R}}, K Factor {{dim:K}}. Click the thickness arrow so the material sits outside the L. {{skill:sheet-metal-model}}'],
        ['Flat view', 'Open the **Sheet metal table and flat view** panel: the flat pattern appears next to the bent part, with one bend listed.'],
        ['Verify', 'Read the bent part\'s volume. Optionally measure the flat pattern\'s length (or dimension it in a drawing of the flat).'],
      ),
      hints: [
        'Model the finished bent part; Onshape derives the blank.',
        'Sketch the inside profile as sharp corners and let Sheet metal model add the bends.',
        'Sheet metal model from the two lines; T {{dim:T}}, R {{dim:R}}, K {{dim:K}}; material outside.',
        'If the volume is about 4 % low, the material is inside the sketch: click the thickness arrow.',
      ],
      commonMistakes: mistakes(['Drawing the bend arc in the sketch.', 'Sketch sharp corners; the bend radius is a sheet metal parameter.'], ['Extruding a solid L and shelling it.', 'That solid has no flat pattern.']),
      checklist: checklist(['Sheet metal model, not a solid.', 'One bend in the table.'], ['Volume verified.']),
      evidence: [
        volumeEvidence(vol, { required: true, help: 'Bent part volume: straight legs plus a quarter annulus at the bend.' }),
        lengthEvidence('flat', 'Flat pattern length', { expected: flat, absTol: 0.05 }, 'Straight lengths plus π/2 × (R + K × T).', false),
      ],
      extensions: ['Change the K factor to 0.33 and see how much the flat length changes for this one bend.'],
      solution: 'One L profile, one Sheet metal model (T {{dim:T}}, R {{dim:R}}, K {{dim:K}}) with material outside the sketch. Straight lengths are {{dim:a}} − R and {{dim:b}} − R; the bend adds a quarter annulus to the volume and π/2 × (R + K × T) to the flat length.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [0, v.a, 0, v.R], false],
              ['a', v.R, v.R, v.R, 180, 270],
              ['p', [v.R, 0, v.b, 0], false],
              ['p', [-v.T, v.a, -v.T, v.R], false],
              ['a', v.R, v.R, v.R + v.T, 180, 270],
              ['p', [v.R, -v.T, v.b, -v.T], false],
              ['l', 0, v.a, -v.T, v.a],
              ['l', v.b, 0, v.b, -v.T],
              ['dv', 0, 0, 0, v.a, 10, '{a}'],
              ['dh', 0, 0, v.b, 0, 10, '{b}'],
              ['dr', v.R, v.R, v.R, 225, 'R{R}'],
              ['ld', -v.T / 2, v.a * 0.7, -v.a * 0.5, v.a * 0.8, 'THK {T}'],
            ],
          },
        ],
      },
      checks: [check(v.R > 0 && v.T > 0, 'Positive radius and thickness.'), check(v.b > 3 * v.T && v.a > 3 * v.T, 'Legs long enough to bend.')],
      related: ['sheet-u-channel'],
    }),
  );
}

/* P103 ─ U-Channel with Flanges */
{
  const d = dims({
    B: L(40, 'Channel width, outside'),
    H: L(25, 'Flange height (outer virtual sharp to tip)'),
    Lc: L(120, 'Channel length'),
    T: L(1.5, 'Thickness'),
    R: L(1.5, 'Inside bend radius'),
    K: { value: 0.45, label: 'K factor', kind: 'ratio' as const },
  });
  const v = d.v;
  const straights = v.B - 2 * (v.R + v.T) + 2 * (v.H - v.R - v.T);
  const vol = v.Lc * (v.T * straights + 2 * bendArea(v.R, v.T));
  const flat = straights + 2 * bendAllowance(v.R, v.T, v.K);
  P.push(
    project({
      slug: 'sheet-u-channel',
      title: 'U-Channel with Flanges',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'Flanges added to a flat blank, and exactly what their height means.',
      brief:
        'Most sheet metal parts start flat and gain walls with Flange. Onshape measures a flange\'s height from the outer virtual sharp, the corner the outside faces would make without a bend, to the tip. Knowing that, you can predict the channel\'s volume and blank width exactly.',
      skills: { introduces: ['flanges-bends'], practices: ['sheet-metal-model', 'verification'] },
      prerequisites: ['sheet-l-bracket'],
      learningObjectives: ['Start sheet metal from a flat region.', 'Add flanges with a chosen alignment and height.', 'Predict flat width.'],
      engineeringObjectives: ['Outside width {{dim:B}} and flange height {{dim:H}}, both to virtual sharps.'],
      onshapeConcepts: ['Sheet metal model (from a region)', 'Flange (Outer alignment, Blind)', 'Flat view'],
      requirements: ['Flat base {{dim:Lc}} × {{dim:B}}, thickness {{dim:T}}, bend radius {{dim:R}}, K {{dim:K}}.', 'Flanges on both long edges, alignment **Outer**, height {{dim:H}}, 90°.'],
      dimensions: d.list,
      constraints: ['The outside width stays {{dim:B}}.'],
      steps: steps(
        ['Blank', 'Sketch a {{dim:Lc}} × {{dim:B}} rectangle on Top; Sheet metal model from the region, T {{dim:T}}, R {{dim:R}}, K {{dim:K}}.'],
        ['Flanges', '**Flange**: select both long top edges, alignment **Outer** (outer wall on the base edge), end type Blind, height {{dim:H}}, 90°. {{skill:flanges-bends}}'],
        ['Check', 'Measure the outside width ({{dim:B}}) and read the volume.'],
        ['Flat', 'Open the flat view: the blank is wider than the base by the two flanges minus what the bends consume.'],
      ),
      hints: [
        'A flange\'s height is measured from where the outside faces would meet, not from the bend.',
        'Outer alignment keeps the outside width equal to the base width.',
        'Flange, both edges, Outer, Blind {{dim:H}}.',
        'Blank width = (B − 2(R + T)) + 2(H − R − T) + 2 × π/2 × (R + K × T).',
      ],
      commonMistakes: mistakes(['Inner alignment.', 'The outside width grows by 2T.']),
      checklist: checklist(['Outer alignment.', 'Two bends in the table.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true }), lengthEvidence('flat', 'Flat blank width', { expected: flat, absTol: 0.05 }, 'Across the flat pattern.', false)],
      extensions: ['Add a Jog in the middle of the base so the channel steps down 5 mm.'],
      solution: 'A flat blank from a region, then one Flange on both long edges with Outer alignment and a Blind height of {{dim:H}}. The straight parts are B − 2(R + T) and H − R − T; each bend adds a quarter annulus.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [v.T, v.H, v.T, v.R + v.T], false],
              ['a', v.R + v.T, v.R + v.T, v.R, 180, 270],
              ['p', [v.R + v.T, v.T, v.B - v.R - v.T, v.T], false],
              ['a', v.B - v.R - v.T, v.R + v.T, v.R, 270, 360],
              ['p', [v.B - v.T, v.R + v.T, v.B - v.T, v.H], false],
              ['l', 0, v.H, v.T, v.H],
              ['l', v.B - v.T, v.H, v.B, v.H],
              ['p', [0, v.H, 0, v.R + v.T], false],
              ['a', v.R + v.T, v.R + v.T, v.R + v.T, 180, 270],
              ['p', [v.R + v.T, 0, v.B - v.R - v.T, 0], false],
              ['a', v.B - v.R - v.T, v.R + v.T, v.R + v.T, 270, 360],
              ['p', [v.B, v.R + v.T, v.B, v.H], false],
              ['dh', 0, 0, v.B, 0, -8, '{B}'],
              ['dv', v.B, 0, v.B, v.H, v.B + 8, '{H}'],
              ['ld', v.T / 2, v.H * 0.7, -14, v.H * 0.8, 'THK {T}'],
            ],
          },
        ],
      },
      checks: [check(v.H > 2 * (v.R + v.T), 'Flange long enough to form.')],
      related: ['sheet-l-bracket', 'sheet-tray-reliefs'],
    }),
  );
}

/* P104 ─ Tray with Corner and Bend Reliefs */
{
  const d = dims({
    Lb: L(120, 'Tray length (outside)'),
    Wb: L(80, 'Tray width (outside)'),
    H: L(20, 'Wall height'),
    T: L(1.2, 'Thickness'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'sheet-tray-reliefs',
      title: 'Tray with Corner and Bend Reliefs',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'Four walls meeting at corners, and the small cutouts that let them bend cleanly.',
      brief:
        'When two flanges meet at a corner, the material in the corner has nowhere to go. Corner reliefs remove it so the blank can fold without tearing or overlapping. You will build a four-sided tray and choose its relief type.',
      skills: { introduces: ['reliefs'], practices: ['flanges-bends', 'sheet-metal-model'] },
      prerequisites: ['sheet-u-channel'],
      learningObjectives: ['Add flanges on all four edges.', 'Choose corner reliefs.', 'Check the flat pattern for overlaps.'],
      engineeringObjectives: ['A flat pattern with no overlapping material.'],
      onshapeConcepts: ['Flange (4 edges, Automatic miter)', 'Corner (relief types)', 'Sheet metal table and flat view'],
      requirements: ['Base {{dim:Lb}} × {{dim:Wb}}, walls {{dim:H}} on all four edges, T {{dim:T}}.', '**Round - Scaled** corner reliefs at all four corners.'],
      dimensions: d.list,
      constraints: ['Flat pattern free of overlaps.'],
      steps: steps(
        ['Base and walls', 'Sheet metal model from a rectangle region; one **Flange** on all four top edges, Outer, {{dim:H}}. Automatic miter is on by default, so the walls meet cleanly.'],
        ['Corners', '**Corner**: select an edge, vertex or face at a corner and set the relief to **Round - Scaled**. Repeat for the other three corners. {{skill:reliefs}}'],
        ['Flat check', 'Open the flat view: each corner shows its relief cutout and nothing overlaps.'],
      ),
      hints: [
        'At a corner, two walls compete for the same material.',
        'Let the flange miter the walls, then choose the corner relief.',
        'Flange on 4 edges, then Corner with Round - Scaled.',
        'The sheet metal table lists every bend with its angle and radius; you should see four.',
      ],
      commonMistakes: mistakes(['Four separate Flange features.', 'One Flange on all four edges miters the corners for you.']),
      checklist: checklist(['Reliefs at all four corners.', 'No overlap in the flat.'], ['Bends counted.']),
      evidence: [countEvidence('bends', 'Bends in the sheet metal table', { expected: 4 }, 'Count the bend rows in the table.'), countEvidence('corners', 'Corners with reliefs', { expected: 4 }, 'Count them in the flat view.')],
      extensions: ['Change one corner to **Closed** and compare the flat pattern with the round relief.'],
      solution: 'A rectangular base, one Flange on four edges with Automatic miter, and Corner features setting Round - Scaled reliefs at all four corners; the table lists four bends and the flat shows four relief cutouts.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.Lb, v.Wb],
              ['r', v.T, v.T, v.Lb - 2 * v.T, v.Wb - 2 * v.T],
              ['ld', v.T, v.T, -18, -12, '4X CORNER RELIEF'],
              ['dh', 0, 0, v.Lb, 0, -10, '{Lb}'],
              ['dv', v.Lb, 0, v.Lb, v.Wb, v.Lb + 10, '{Wb}'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['p', [0, v.H, 0, 0, v.Lb, 0, v.Lb, v.H], false],
              ['p', [v.T, v.H, v.T, v.T, v.Lb - v.T, v.T, v.Lb - v.T, v.H], false, 'h'],
              ['l', 0, v.H, v.Lb, v.H],
              ['dv', v.Lb, 0, v.Lb, v.H, v.Lb + 10, '{H}'],
              ['ld', 0, v.H * 0.6, -16, v.H * 0.9, 'THK {T}'],
            ],
          },
        ],
      },
      checks: [check(v.H < v.Wb / 2, 'Walls lower than half the width.')],
      related: ['sheet-u-channel'],
    }),
  );
}

/* P105 ─ Safe Edges: Hem and Tab */
{
  const d = dims({
    hl: L(8, 'Hem total length'),
    hr: L(0.5, 'Hem inner radius'),
    T: L(1, 'Thickness'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'sheet-hem-tab',
      title: 'Safe Edges: Hem and Tab',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'guided',
      difficulty: 6,
      minutes: 30,
      summary: 'A hem that turns a sharp edge into a safe, stiff one, and a tab that adds material to a flange.',
      brief:
        'A cut sheet edge is sharp. Folding it back on itself (a hem) makes it safe to touch and stiffer. Tabs add material where you need a mounting ear. Both are single features in Onshape.',
      skills: { introduces: ['tabs-hems'], practices: ['flanges-bends', 'reliefs'] },
      prerequisites: ['sheet-tray-reliefs'],
      learningObjectives: ['Add a Straight hem.', 'Add a Tab from a sketch on a flange.'],
      engineeringObjectives: ['No exposed cut edge on the front of the tray.'],
      onshapeConcepts: ['Hem (Straight, Total length, Inner radius)', 'Tab', 'Sheet metal table and flat view'],
      requirements: ['On your tray (P-104): a Straight hem on the front wall\'s top edge, Total length {{dim:hl}}, Inner radius {{dim:hr}}.', 'A 20 × 15 tab on a side wall with a Ø4.5 hole.'],
      dimensions: d.list,
      constraints: ['Hem and tab are sheet metal features, not solids.'],
      steps: steps(
        ['Hem', '**Hem**: select the top edge of the front wall, type **Straight**, clear **Flattened**, Inner radius {{dim:hr}}, Total length {{dim:hl}}. {{skill:tabs-hems}}'],
        ['Tab', 'Sketch a 20 × 15 rectangle overlapping the side wall\'s top edge on the wall\'s plane; **Tab**: select the region and the wall.'],
        ['Hole and flat', 'A Ø4.5 hole in the tab; check the flat view.'],
      ),
      hints: [
        'A hem is a 180° fold; a tab is extra flat material.',
        'Hem the edge people touch; add the tab where something mounts.',
        'Hem (Straight), Tab from a sketch on the wall plane.',
        'Onshape measures Total length from the outermost edge of the hem to its end; measure the same way.',
      ],
      commonMistakes: mistakes(['Extruding a solid block as a "tab".', 'It would not appear in the flat pattern.']),
      checklist: checklist(['Hem on the front edge.', 'Tab with a hole.'], ['Hem length measured.']),
      evidence: [lengthEvidence('hem', 'Hem total length', { expected: v.hl, absTol: 0.05 }, 'Outermost edge of the hem to its end.'), countEvidence('bends', 'Rows in the bend table after adding the hem', { expected: 5 }, 'Four walls plus the hem: Onshape lists hems in the bend table.')],
      extensions: ['Try Rolled and Teardrop hems on a copy and compare their flat patterns.'],
      solution: 'A Straight hem ({{dim:hl}}, R{{dim:hr}}) on the front wall edge and a Tab from a sketched rectangle on a side wall, with a hole. The table shows one more bend for the hem.',
      checks: [check(v.hl > 4 * v.T, 'Hem long enough to form.')],
      related: ['sheet-tray-reliefs'],
    }),
  );
}

/* P106 ─ Z-Bracket Flat Pattern and DXF */
{
  const d = dims({
    B: L(40, 'Middle web, outside'),
    H1: L(30, 'Upper flange height'),
    H2: L(30, 'Lower flange height'),
    W: L(40, 'Width'),
    T: L(2, 'Thickness'),
    R: L(2, 'Inside bend radius'),
    K: { value: 0.45, label: 'K factor', kind: 'ratio' as const },
  });
  const v = d.v;
  const straights = v.B - 2 * (v.R + v.T) + (v.H1 - v.R - v.T) + (v.H2 - v.R - v.T);
  const flat = straights + 2 * bendAllowance(v.R, v.T, v.K);
  const vol = v.W * (v.T * straights + 2 * bendArea(v.R, v.T));
  P.push(
    project({
      slug: 'sheet-z-flat',
      title: 'Z-Bracket Flat Pattern and DXF',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'Two opposite bends, a predicted blank length, and a DXF ready for the laser cutter.',
      brief:
        'The laser cutter needs the flat blank, not the bent part. Onshape computes it from the bends and K factor. You will predict the blank length by hand, compare it with Onshape, and export the flat pattern as DXF.',
      skills: { introduces: ['flat-pattern'], practices: ['flanges-bends', 'sheet-metal-model'] },
      prerequisites: ['sheet-hem-tab'],
      learningObjectives: ['Predict a flat length with bend allowances.', 'Export a flat pattern.'],
      engineeringObjectives: ['Blank length within 0.05 mm of the prediction.'],
      onshapeConcepts: ['Flange (direction arrow)', 'Sheet metal table and flat view', 'Export DXF/DWG of flat pattern'],
      requirements: ['Web {{dim:B}} (outside to outside), one flange up {{dim:H1}} and one down {{dim:H2}} on opposite edges, both Outer alignment.', 'W {{dim:W}}, T {{dim:T}}, R {{dim:R}}, K {{dim:K}}.', 'Flat pattern exported as DXF.'],
      dimensions: d.list,
      constraints: ['Two bends only.'],
      steps: steps(
        ['Predict', 'Blank = (B − 2(R + T)) + (H1 − R − T) + (H2 − R − T) + 2 × π/2 × (R + K × T). Write the number in your notes.'],
        ['Model', 'Flat web {{dim:B}} × {{dim:W}}. **Flange** on one edge, Outer, {{dim:H1}}. A second **Flange** on the opposite edge, Outer, {{dim:H2}}; click its direction arrow so it goes the other way.'],
        ['Compare', 'Open the flat view and measure the blank length (or dimension it in a drawing of the flat). {{skill:flat-pattern}}'],
        ['Export', 'Right-click the flat pattern in the flat view → **Export DXF/DWG of flat pattern**, format DXF.'],
      ),
      hints: [
        'Bent length and flat length differ by what each bend consumes and adds.',
        'Subtract the setbacks, add the bend allowances.',
        'Straight parts + 2 × π/2 × (R + K × T).',
        'With these numbers the blank is about 93.1 mm.',
      ],
      commonMistakes: mistakes(['Adding the outside lengths.', 'That ignores what the bends consume.']),
      checklist: checklist(['Prediction written first.', 'DXF exported.'], ['Flat length compared.']),
      evidence: [lengthEvidence('flat', 'Flat blank length', { expected: flat, absTol: 0.05 }, 'Measure the flat pattern.'), volumeEvidence(vol, { required: true })],
      extensions: ['Recompute the blank with K = 0.33 and change the model to confirm.'],
      solution: 'Web plus two Outer flanges in opposite directions. Straight parts: 40 − 8 = 32, 30 − 4 = 26 twice; bends: 2 × π/2 × (2 + 0.9) ≈ 9.11; blank ≈ 93.11 mm.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              // web
              ['l', v.T + v.R, 0, v.B - v.T - v.R, 0],
              ['l', v.T + v.R, v.T, v.B - v.T - v.R, v.T],
              // bend up, flange up
              ['a', v.B - v.T - v.R, v.T + v.R, v.R, 270, 360],
              ['a', v.B - v.T - v.R, v.T + v.R, v.R + v.T, 270, 360],
              ['l', v.B, v.T + v.R, v.B, v.H1],
              ['l', v.B - v.T, v.T + v.R, v.B - v.T, v.H1],
              ['l', v.B - v.T, v.H1, v.B, v.H1],
              // bend down, flange down
              ['a', v.T + v.R, -v.R, v.R, 90, 180],
              ['a', v.T + v.R, -v.R, v.R + v.T, 90, 180],
              ['l', 0, -v.R, 0, v.T - v.H2],
              ['l', v.T, -v.R, v.T, v.T - v.H2],
              ['l', 0, v.T - v.H2, v.T, v.T - v.H2],
              ['dh', 0, v.T - v.H2, v.B, 0, v.T - v.H2 - 8, '{B}'],
              ['dv', v.B, 0, v.B, v.H1, v.B + 8, '{H1}'],
              ['dv', 0, v.T, 0, v.T - v.H2, -8, '{H2}'],
              ['dr', v.B - v.T - v.R, v.T + v.R, v.R, 315, 'R{R}'],
              ['ld', v.B - v.T / 2, v.H1 * 0.7, v.B + 20, v.H1 * 0.85, 'THK {T}'],
            ],
          },
        ],
      },
      checks: [check(Math.abs(flat - 93.111) < 0.01, 'Stated blank length matches the formula.')],
      related: ['sheet-u-channel'],
    }),
  );
}

/* P107 ─ Chassis to Sheet Metal Design Rules */
{
  const d = dims({
    T: L(1.5, 'Thickness'),
    R: L(1.5, 'Inside bend radius'),
    hmin: L(5.25, 'Minimum hole-to-bend distance (2.5 × T + R)'),
    fmin: L(6, 'Minimum flange length (4 × T, a common guideline)'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'sheet-chassis',
      title: 'Chassis to Sheet Metal Design Rules',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'partial',
      difficulty: 7,
      minutes: 60,
      summary: 'An electronics chassis whose holes, flanges and reliefs follow common fabrication rules.',
      brief:
        'A part that folds in CAD can still be impossible to make: holes too close to bends distort, short flanges will not sit in the brake. Here you design a chassis to common rules of thumb; your fabricator\'s own guide always wins.',
      skills: { introduces: ['sheet-metal-design'], practices: ['flanges-bends', 'reliefs', 'flat-pattern', 'hole'] },
      prerequisites: ['sheet-z-flat'],
      learningObjectives: ['Apply hole-to-bend and flange-length rules.', 'Review a flat pattern like a fabricator.'],
      engineeringObjectives: ['Every hole at least {{dim:hmin}} from a bend; every flange at least {{dim:fmin}} long.'],
      onshapeConcepts: ['Flange', 'Hole', 'Corner', 'Flat view', 'Measure'],
      requirements: ['Chassis 200 × 150 × 40, T {{dim:T}}, R {{dim:R}}.', 'Four mounting holes in the base; ventilation slots in one wall; a cable hole.', 'All holes ≥ {{dim:hmin}} from bends; flanges ≥ {{dim:fmin}}.'],
      dimensions: d.list,
      constraints: ['Rules checked with Measure, not by eye.'],
      steps: steps(
        ['Milestone 1: chassis', 'Base and walls with reliefs.'],
        ['Milestone 2: holes and slots', 'Place them with the minimum distances as dimensions, not guesses.'],
        ['Milestone 3: review', 'Measure the closest hole-to-bend distance; check the flat for anything under the minimums.'],
      ),
      hints: [
        'Rules of thumb exist because the bend deforms nearby material.',
        'Dimension each hole from the bend line with the minimum as a lower bound.',
        'Hole-to-bend ≥ 2.5 × T + R; flange ≥ 4 × T.',
        'Measure from the hole edge to the start of the bend, in the flat view if easier.',
      ],
      commonMistakes: mistakes(['Measuring hole center to bend.', 'The rule is about the hole edge.']),
      checklist: checklist(['All holes checked.', 'All flanges checked.'], ['Closest distance recorded.']),
      evidence: [lengthEvidence('closest', 'Closest hole edge to bend distance', { min: v.hmin }, 'Measure the worst case.'), lengthEvidence('shortest', 'Shortest flange length', { min: v.fmin }, 'Measure the shortest flange.')],
      extensions: ['Add self-clinching nut locations and check their own edge-distance requirements in a supplier catalogue.'],
      solution: 'Base and walls with round corner reliefs; holes and slots dimensioned from bend lines with at least 2.5 × T + R to the hole edge; no flange shorter than 4 × T.',
      checks: [check(Math.abs(v.hmin - (2.5 * v.T + v.R)) < 1e-9, 'Rule value.'), check(Math.abs(v.fmin - 4 * v.T) < 1e-9, 'Flange rule value.')],
      related: ['sheet-tray-reliefs'],
    }),
  );
}

/* P108 ─ Challenge: Two-Part Sheet Metal Enclosure */
{
  const d = dims({ T: L(1.2, 'Thickness'), cl: L(0.5, 'Clearance between base and cover') });
  const v = d.v;
  P.push(
    project({
      slug: 'sheet-enclosure-challenge',
      title: 'Challenge: Two-Part Sheet Metal Enclosure',
      module: 'sheet-metal',
      type: 'sheet_metal',
      independence: 'challenge',
      difficulty: 7,
      minutes: 120,
      parts: 2,
      summary: 'A base and a U-cover that overlap, screw together, and both flatten cleanly.',
      brief:
        'Many electronic products are two folded parts: a base tray and a U-shaped cover sliding over it. Design both in one Part Studio so the cover fits over the base with {{dim:cl}} clearance, add screw holes that line up, and deliver both flat patterns.',
      skills: { applies: ['sheet-metal-model', 'flanges-bends', 'reliefs', 'flat-pattern', 'sheet-metal-design'], practices: ['in-context-design'] },
      prerequisites: ['sheet-chassis'],
      learningObjectives: ['Design mating sheet metal parts.', 'Deliver manufacturable flats.'],
      engineeringObjectives: ['Cover clears the base by {{dim:cl}} on each side; screw holes coaxial.'],
      onshapeConcepts: ['Multiple sheet metal parts', 'Flange', 'Hole', 'Interference detection', 'Flat export'],
      requirements: ['Base tray and U-cover, T {{dim:T}}.', 'Cover inside = base outside + {{dim:cl}} per side.', 'Four screw holes through both, aligned.', 'Both flats exported as DXF, no overlaps.'],
      dimensions: d.list,
      constraints: ['Cover built in context of the base.'],
      steps: [],
      hints: [
        'Build the base first; the cover follows its outside.',
        'Offset the cover from the base\'s outer faces by the clearance.',
        'Sheet metal model for the cover from projected base edges plus the clearance.',
        'Run Interference detection with both parts in an assembly before exporting.',
      ],
      commonMistakes: mistakes(['Cover sized from the base\'s inside.', 'It must clear the outside.']),
      checklist: checklist(['No interference.', 'Holes aligned.'], ['Two DXF flats exported.', 'Onshape link submitted.']),
      evidence: [urlEvidence('document', 'Onshape document link', 'Paste your document link.'), countEvidence('flats', 'Flat patterns exported', { expected: 2 }, 'One per part.')],
      extensions: ['Add louvers with a Form feature from a form library, if your plan includes one.'],
      solution: 'A base tray, then a U-cover whose inside is offset {{dim:cl}} from the base outside, both T {{dim:T}}; screw holes placed from shared sketch points; interference checked; both flats exported.',
      checks: [check(v.cl > 0, 'Positive clearance.')],
      related: ['sheet-chassis'],
    }),
  );
}

/* ═══════════════════════════ 4.4 Design for Manufacturing ═══════════════════════════ */

/* P109 ─ Print-in-Place Hinge Coupon */
{
  const d = dims({
    kd: L(10, 'Knuckle diameter'),
    cd: L(6, 'Cone base diameter'),
    cone: A(45, 'Cone half-angle (from the axis)'),
    rc: L(0.4, 'Gap between the cone faces'),
    ag: L(0.4, 'Axial gap between knuckles'),
  });
  const v = d.v;
  const coneHeight = v.cd / 2 / tand(v.cone);
  P.push(
    project({
      slug: 'print-in-place-hinge',
      title: 'Print-in-Place Hinge Coupon',
      module: 'manufacturing',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      parts: 2,
      summary: 'A hinge that prints already assembled, designed around clearance and overhang limits.',
      brief:
        'Filament printers cannot print into thin air, and gaps of a tenth of a millimetre fuse shut. A print-in-place hinge works only if every gap stays open and every downward-facing surface is steep enough to print without support. Cones instead of a pin satisfy both.',
      skills: { introduces: ['dfm-printing'], practices: ['multi-part', 'revolve'] },
      prerequisites: ['sheet-enclosure-challenge', 'derived-hinge'],
      learningObjectives: ['Design clearances for FDM printing.', 'Keep downward-facing surfaces at 45° or steeper.', 'Check gaps with Measure.'],
      engineeringObjectives: ['Every gap at least {{dim:rc}}; nothing needs support in the print orientation.'],
      onshapeConcepts: ['Multi-part Part Studio', 'Revolve (Add / Remove)', 'Sketch Offset', 'Measure'],
      requirements: [
        'Leaf A with two outer knuckles, leaf B with one middle knuckle; knuckles Ø{{dim:kd}}, axial gaps {{dim:ag}}.',
        'B carries a {{dim:cone}} cone, base Ø{{dim:cd}}, on each end of its knuckle; A has matching recesses with a {{dim:rc}} gap.',
        'Printed with the knuckle axis horizontal; no downward-facing surface flatter than 45°.',
      ],
      dimensions: d.list,
      constraints: ['Two separate parts in one Part Studio, never touching.'],
      steps: steps(
        ['Leaves and knuckles', 'Leaf A with two outer knuckles and leaf B with the middle one, Ø{{dim:kd}}, leaving {{dim:ag}} between knuckle faces. Create B with **New**, not Add, so it stays a separate part.'],
        ['Male cones', 'On a plane through the knuckle axis, sketch a {{dim:cone}} cone profile with a Ø{{dim:cd}} base on each end face of B\'s knuckle. **Revolve** it, Add, merging with B only. {{skill:dfm-printing}}'],
        ['Recesses', 'New sketch on the same plane: press [[U]] and pick the cone lines from the previous sketch, then **Offset** [[O]] them outward by {{dim:rc}} and close the profile. **Revolve** Remove, merging with A only.'],
        ['Check', 'Measure between a cone face and the recess around it, and between facing knuckle faces.'],
      ),
      hints: [
        'Printers need clearance to keep parts apart and slopes to build on.',
        'Replace the pin with two cones: they print without support and still hold the leaves together.',
        'Male cones on the middle knuckle; recesses in the outer knuckles offset {{dim:rc}}.',
        'An Offset measures square to the cone faces, which is how Measure reports the gap too.',
      ],
      commonMistakes: mistakes(
        ['0.1 mm clearance.', 'It fuses on most printers; start around 0.3 to 0.5 mm and test.'],
        ['A cylindrical pin printed on its side.', 'Its underside is almost flat over a tiny gap and tends to droop; a 45° cone does not.'],
      ),
      checklist: checklist(['Gaps at least {{dim:rc}} everywhere.', 'No surface flatter than 45° facing down.'], ['Measurements recorded.']),
      evidence: [
        lengthEvidence('cone-gap', 'Gap between a cone and its recess', { expected: v.rc, absTol: 0.02 }, 'Measure between the two conical faces.'),
        lengthEvidence('axial', 'Axial gap between knuckles', { expected: v.ag, absTol: 0.02 }, 'Measure between facing knuckle end faces.'),
      ],
      extensions: ['Print it, then make versions with 0.3 and 0.5 mm gaps and record which ones free up on your printer.'],
      solution: 'Interleaved knuckles with {{dim:ag}} gaps; {{dim:cone}} cones on the middle knuckle sitting in recesses offset {{dim:rc}} in the outer knuckles. With the axis horizontal every downward-facing surface is at 45°, so it prints without support and the leaves stay captive.',
      checks: [
        check(v.rc >= 0.3, 'Gap printable on typical FDM printers.'),
        check((v.kd - v.cd - 2 * v.rc) / 2 >= 1.2, 'At least 1.2 mm of wall around each recess.'),
        check(coneHeight > v.ag + v.rc, 'Cones reach well past the gap, so the leaves are captive.'),
      ],
      related: ['derived-hinge'],
    }),
  );
}

/* P110 ─ Machinable Pocketed Plate */
{
  const d = dims({
    pl: L(150, 'Plate length'),
    pw: L(100, 'Plate width'),
    pt: L(25, 'Plate thickness'),
    em: L(15, 'Border around the pockets'),
    web: L(4, 'Wall between pockets'),
    tool: L(6, 'End mill diameter'),
    rin: L(3.5, 'Inside pocket corner radius'),
    depth: L(20, 'Pocket depth'),
    maxDepth: L(24, 'Maximum pocket depth (4 × tool)'),
    hd: L(6.6, 'Clearance holes (M6, ISO 273 medium)'),
    hx: L(7.5, 'Hole centers from both edges'),
  });
  const v = d.v;
  const px = (v.pl - 2 * v.em - v.web) / 2;
  const py = (v.pw - 2 * v.em - v.web) / 2;
  const vol = v.pl * v.pw * v.pt - 4 * rrArea(px, py, v.rin) * v.depth - 4 * circleArea(v.hd) * v.pt;
  P.push(
    project({
      slug: 'machinable-plate',
      title: 'Machinable Pocketed Plate',
      module: 'manufacturing',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      summary: 'A lightweight plate whose pockets a milling machine can actually cut.',
      brief:
        'An end mill is round, so inside corners of a pocket are round too. Designs with sharp inside corners or very deep narrow pockets cost extra or cannot be made. You will design pockets around a {{dim:tool}} mm tool.',
      skills: { introduces: ['dfm-machining'], practices: ['extrude-remove', 'fillet', 'linear-pattern'] },
      prerequisites: ['print-in-place-hinge'],
      learningObjectives: ['Size inside radii for a tool.', 'Limit pocket depth.', 'Prefer standard drill sizes.'],
      engineeringObjectives: ['Inside corner radii slightly larger than the tool radius; depth no more than 4 × the tool diameter, a common shop guideline.'],
      onshapeConcepts: ['Extrude (Remove)', 'Sketch fillets', 'Linear pattern', 'Measure'],
      requirements: [
        'Plate {{dim:pl}} × {{dim:pw}} × {{dim:pt}} with four equal pockets {{dim:depth}} deep, {{dim:em}} from the edges and {{dim:web}} apart.',
        'Inside pocket corners R{{dim:rin}} (tool radius + 0.5).',
        'Four Ø{{dim:hd}} through holes (M6 clearance, a standard drill size), {{dim:hx}} from both edges at each corner.',
      ],
      dimensions: d.list,
      constraints: ['No sharp inside vertical corners.'],
      steps: steps(
        ['Plate and one pocket', 'Plate; one pocket sketch with R{{dim:rin}} corners, {{dim:em}} from two edges; Extrude Remove {{dim:depth}}. {{skill:dfm-machining}}'],
        ['Pattern and holes', 'Linear pattern the pocket in both directions ({{dim:web}} between pockets); add the four holes with the Hole feature.'],
        ['Check', 'Measure the smallest inside radius and the pocket depth, and read the volume.'],
      ),
      hints: [
        'The tool shape is the corner shape.',
        'Radius slightly above the tool radius so the cutter does not dwell fully engaged.',
        'Sketch fillets R{{dim:rin}} on each pocket corner.',
        'Depth {{dim:depth}} ≤ 4 × {{dim:tool}} = {{dim:maxDepth}}.',
      ],
      commonMistakes: mistakes(['Sharp inside corners.', 'A round tool cannot cut them.']),
      checklist: checklist(['All inside corners R{{dim:rin}}.', 'Depth within limit.'], ['Measured.']),
      evidence: [
        lengthEvidence('radius', 'Smallest inside corner radius', { min: v.tool / 2 }, 'Measure a pocket corner.'),
        lengthEvidence('depth', 'Pocket depth', { expected: v.depth, absTol: 0.02, max: v.maxDepth }, 'Measure.'),
        volumeEvidence(vol, { required: true }),
      ],
      extensions: ['Add a chamfer on all outside edges (deburr) and a note specifying it for the drawing.'],
      solution: 'Four pockets with R{{dim:rin}} inside corners for a Ø{{dim:tool}} end mill, {{dim:depth}} deep (within 4 × tool), {{dim:web}} walls between them, and standard Ø{{dim:hd}} clearance holes in the border.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.pl, v.pw],
              ['rr', v.em, v.em, px, py, v.rin],
              ['rr', v.em + px + v.web, v.em, px, py, v.rin],
              ['rr', v.em, v.em + py + v.web, px, py, v.rin],
              ['rr', v.em + px + v.web, v.em + py + v.web, px, py, v.rin],
              ['c', v.hx, v.hx, v.hd / 2],
              ['c', v.pl - v.hx, v.hx, v.hd / 2],
              ['c', v.hx, v.pw - v.hx, v.hd / 2],
              ['c', v.pl - v.hx, v.pw - v.hx, v.hd / 2],
              ['dh', 0, 0, v.pl, 0, -10, '{pl}'],
              ['dv', v.pl, 0, v.pl, v.pw, v.pl + 10, '{pw}'],
              ['dh', 0, v.pw, v.em, v.pw, v.pw + 8, '{em}'],
              ['dh', v.em + px, v.pw - v.em, v.em + px + v.web, v.pw - v.em, v.pw + 8, '{web}'],
              ['dv', v.hx, 0, v.hx, v.hx, -8, '{hx}'],
              ['dd', v.pl - v.hx, v.pw - v.hx, v.hd / 2, 80, '4X Ø{hd} THRU', 6],
              ['dr', v.em + v.rin, v.em + v.rin, v.rin, 225, 'R{rin}'],
              ['t', v.pl / 2, -22, '4X POCKET {depth} DEEP', 'm'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', 0, 0, v.pl, v.pt],
              ['r', v.em, v.pt - v.depth, px, v.depth, 'h'],
              ['r', v.em + px + v.web, v.pt - v.depth, px, v.depth, 'h'],
              ...[v.hx, v.pl - v.hx].flatMap((x) => [x - v.hd / 2, x + v.hd / 2]).map((x) => ['l', x, 0, x, v.pt, 'h'] as DrawingItem),
              ['dv', v.pl, 0, v.pl, v.pt, v.pl + 10, '{pt}'],
              // outside the part: inside it, the label sat on the holes' hidden lines
              ['dv', v.em, v.pt - v.depth, v.em, v.pt, -10, '{depth}'],
            ],
          },
        ],
      },
      checks: [
        check(v.rin > v.tool / 2, 'Radius above the tool radius.'),
        check(v.depth <= v.maxDepth, 'Depth within the limit.'),
        check(v.hx - v.hd / 2 >= 3 && v.em - v.hx - v.hd / 2 >= 3, 'At least 3 mm of material around each hole.'),
      ],
      related: ['aluminum-123-block'],
    }),
  );
}

/* P111 ─ Molded Cap Design Rules */
{
  const d = dims({
    D: L(60, 'Cap diameter'),
    Hc: L(20, 'Cap height'),
    wall: L(2, 'Nominal wall'),
    rib: L(1.2, 'Rib thickness (60 % of the wall)'),
    hole: L(2.5, 'Boss hole'),
    boss: L(5, 'Boss outside diameter (2 × hole)'),
    bx: L(15, 'Boss centers from the axis'),
    draft: A(1, 'Draft'),
  });
  const v = d.v;
  const r = v.D / 2;
  const top = v.Hc - v.wall;
  const bossEnd = 4;
  // a boss hanging from the inside of the top, with its screw hole, traced right to left along the top
  const bossNotch = (x: number) => [x + v.boss / 2, top, x + v.boss / 2, bossEnd, x + v.hole / 2, bossEnd, x + v.hole / 2, top, x - v.hole / 2, top, x - v.hole / 2, bossEnd, x - v.boss / 2, bossEnd, x - v.boss / 2, top];
  P.push(
    project({
      slug: 'molded-cap',
      title: 'Molded Cap Design Rules',
      module: 'manufacturing',
      type: 'part',
      independence: 'guided',
      difficulty: 7,
      minutes: 50,
      summary: 'Uniform walls, thin ribs, cored bosses and draft: the rules that keep moldings from sinking and warping.',
      brief:
        'Molten plastic shrinks as it cools; thick sections shrink more and leave sink marks or warp. Injection-molded parts therefore have uniform walls, ribs thinner than the wall, cored bosses and draft on every face that slides out of the mold.',
      skills: { introduces: ['dfm-molding'], practices: ['draft', 'rib', 'shell'] },
      prerequisites: ['machinable-plate'],
      learningObjectives: ['Apply wall, rib and boss proportions.', 'Draft every pulled face.'],
      engineeringObjectives: ['Ribs {{dim:rib}} on a {{dim:wall}} wall; bosses Ø{{dim:boss}} around Ø{{dim:hole}} holes; {{dim:draft}} draft.'],
      onshapeConcepts: ['Shell', 'Draft', 'Rib', 'Draft analysis'],
      requirements: [
        'Round cap Ø{{dim:D}} × {{dim:Hc}}, wall {{dim:wall}}.',
        'Four ribs {{dim:rib}} thick on the inside; two bosses Ø{{dim:boss}} with Ø{{dim:hole}} holes, {{dim:bx}} from the axis.',
        '{{dim:draft}} draft on all walls, ribs and bosses.',
      ],
      dimensions: d.list,
      constraints: ['No section thicker than {{dim:wall}}.'],
      steps: steps(
        ['Shell with draft', 'Revolve or extrude the cap, draft the side {{dim:draft}}, shell {{dim:wall}} from the open face. {{skill:dfm-molding}}'],
        ['Ribs and bosses', 'Ribs {{dim:rib}} thick; cored bosses Ø{{dim:boss}}/Ø{{dim:hole}}; draft them too.'],
        ['Check', 'Measure a rib and a boss; run **Draft analysis** with the pull direction along the cap axis.'],
      ),
      hints: [
        'Thickness variation is the enemy of molded parts.',
        'Keep everything near the nominal wall; ribs thinner.',
        'Rib = 0.6 × wall; boss OD = 2 × hole; draft ≥ 1°.',
        'A solid boss would be a thick section: core it with the hole.',
      ],
      commonMistakes: mistakes(['Ribs as thick as the wall.', 'They cause sink marks on the outside face.']),
      checklist: checklist(['Uniform wall.', 'Draft everywhere it slides.'], ['Rib and boss measured.']),
      evidence: [lengthEvidence('rib', 'Rib thickness', { expected: v.rib, absTol: 0.02 }, 'Measure a rib.'), lengthEvidence('boss', 'Boss outside diameter', { expected: v.boss, absTol: 0.05 }, 'Measure a boss (at its base; draft makes it taper).')],
      extensions: ['Add a living hinge (0.4 mm) to a flip cap version and note which plastics allow it.'],
      solution: 'A drafted, shelled cap with {{dim:wall}} walls, four {{dim:rib}} ribs, cored Ø{{dim:boss}} bosses, and {{dim:draft}} draft on every pulled face.',
      drawing: {
        views: [
          {
            name: 'SECTION THROUGH THE BOSSES',
            items: [
              ['hatch', [-r, 0, -r, v.Hc, r, v.Hc, r, 0, r - v.wall, 0, r - v.wall, top, ...bossNotch(v.bx), ...bossNotch(-v.bx), -r + v.wall, top, -r + v.wall, 0]],
              ['cl', 0, -4, 0, v.Hc + 4],
              ['dh', -r, 0, r, 0, -8, 'Ø{D}'],
              ['dv', r, 0, r, v.Hc, r + 8, '{Hc}'],
              ['dh', -r, v.Hc / 2, -r + v.wall, v.Hc / 2, v.Hc / 2, '{wall}'],
              ['dh', 0, v.Hc, v.bx, v.Hc, v.Hc + 6, '{bx}'],
              ['dd', v.bx, bossEnd + 4, v.boss / 2, 20, 'Ø{boss}'],
              ['t', 0, -18, 'DRAFT {draft} ON WALLS, RIBS AND BOSSES (NOT SHOWN)', 'm'],
            ],
          },
        ],
      },
      checks: [check(Math.abs(v.rib - 0.6 * v.wall) < 1e-9, 'Rib rule.'), check(v.boss === 2 * v.hole, 'Boss rule.'), check(v.bx + v.boss / 2 < r - v.wall, 'Bosses clear the wall.')],
      related: ['drafted-tray'],
    }),
  );
}

/* P112 ─ Fits: Bearing Seat and Pin */
{
  const d = dims({
    pinN: L(8, 'Pin nominal diameter'),
    h7: L(0.015, 'H7 tolerance band for Ø8 (IT7)'),
    g6hi: L(0.005, 'g6 upper deviation magnitude for Ø8 (−0.005)'),
    g6lo: L(0.014, 'g6 lower deviation magnitude for Ø8 (−0.014)'),
    k6hi: L(0.01, 'k6 upper deviation for Ø8 (+0.010)'),
    k6lo: L(0.001, 'k6 lower deviation for Ø8 (+0.001)'),
    bore: L(0.008, '608 bore tolerance, normal class (0 / −0.008)'),
  });
  const v = d.v;
  const maxClear = v.h7 + v.g6lo;
  const minClear = v.g6hi;
  const maxInterf = v.k6hi + v.bore;
  P.push(
    project({
      slug: 'fits-bearing',
      title: 'Fits: Bearing Seat and Pin',
      module: 'manufacturing',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'Clearance and interference fits worked out from ISO tolerance bands, then written onto the model.',
      brief:
        'A pin that must turn freely and a bearing that must not creep are both "8 mm", but they are made to different limits. ISO fits name those limits: H7/g6 for a precise sliding pin, k6 for a shaft carrying a bearing\'s inner ring. You will compute the extremes and model at nominal size with the fit noted.',
      skills: { introduces: ['fits-clearances'], practices: ['revolve', 'hole'] },
      prerequisites: ['molded-cap', 'pillow-block'],
      learningObjectives: ['Read ISO 286 fit designations.', 'Compute maximum and minimum clearance or interference.', 'Choose a fit for a function.'],
      engineeringObjectives: ['H7/g6 pin: clearance {{dim:g6hi}} to {{dim:h7}} + {{dim:g6lo}}. k6 shaft in a 608 bore: up to {{dim:k6hi}} + {{dim:bore}} interference.'],
      onshapeConcepts: ['Model at nominal size', 'Part properties / notes for the fit', 'Measure'],
      requirements: [
        'Pin Ø{{dim:pinN}} g6 in a hole Ø{{dim:pinN}} H7: hole 0 / +{{dim:h7}}; pin −{{dim:g6hi}} / −{{dim:g6lo}}.',
        'Shaft Ø{{dim:pinN}} k6 (+{{dim:k6lo}} / +{{dim:k6hi}}) in a 608 bore (0 / −{{dim:bore}}).',
        'Model both at nominal; write the fit designations in the part names or notes.',
      ],
      dimensions: d.list,
      constraints: ['Values from ISO 286 for the 6–10 mm range.'],
      steps: steps(
        ['Compute the pin fit', 'Maximum clearance = largest hole − smallest pin; minimum = smallest hole − largest pin. {{skill:fits-clearances}}'],
        ['Compute the bearing fit', 'Maximum interference = largest shaft − smallest bore.'],
        ['Model', 'Pin, hole block and shaft at Ø{{dim:pinN}} nominal; note H7/g6 and k6 in their names or properties for the drawing stage.'],
      ),
      hints: [
        'A fit is two tolerance bands side by side.',
        'Extremes come from pairing opposite ends of the two bands.',
        'Max clearance = 0.015 + 0.014; min clearance = 0 + 0.005.',
        'For the bearing, use the bore\'s lower limit and the shaft\'s upper limit.',
      ],
      commonMistakes: mistakes(['Modeling the pin at 7.99 "to show the fit".', 'Model nominal; tolerances belong on the drawing.']),
      checklist: checklist(['Both fits computed.', 'Fit designations recorded.'], ['Values entered.']),
      evidence: [
        lengthEvidence('maxClear', 'H7/g6: maximum clearance', { expected: maxClear, absTol: 0.0005 }, 'In mm.'),
        lengthEvidence('minClear', 'H7/g6: minimum clearance', { expected: minClear, absTol: 0.0005 }, 'In mm.'),
        lengthEvidence('maxInterf', 'k6 shaft in a 608 bore: maximum interference', { expected: maxInterf, absTol: 0.0005 }, 'In mm.'),
      ],
      extensions: ['Look up the housing fit for the 608 outer ring (J7 or H7 depending on load) and compute its extremes.'],
      solution: 'H7/g6 at Ø8: hole 8.000–8.015, pin 7.986–7.995; clearance 0.005 to 0.029. k6 shaft 8.001–8.010 in a bore of 7.992–8.000: interference 0.001 to 0.018.',
      checks: [check(Math.abs(maxClear - 0.029) < 1e-9 && Math.abs(minClear - 0.005) < 1e-9, 'Pin fit values.'), check(Math.abs(maxInterf - 0.018) < 1e-9, 'Bearing fit value.')],
      related: ['pillow-block'],
    }),
  );
}

/* P113 ─ Bolted Joint Design */
{
  const d = dims({
    m: L(6, 'Screw size (M6)'),
    clear: L(6.6, 'Clearance hole, ISO 273 medium'),
    engage: L(9, 'Minimum thread engagement in aluminium (1.5 × d)'),
    cb: L(11, 'Counterbore diameter for an M6 socket head'),
    cbd: L(6.5, 'Counterbore depth'),
    pt: L(12, 'Top plate thickness'),
    tap: L(5, 'Tap drill for M6 × 1 (diameter − pitch)'),
  });
  const v = d.v;
  const drill = v.engage + 3;
  const half = 20;
  const plateLeft = [-half, 0, -half, v.pt, -v.cb / 2, v.pt, -v.cb / 2, v.pt - v.cbd, -v.clear / 2, v.pt - v.cbd, -v.clear / 2, 0];
  const plateRight = plateLeft.map((n, i) => (i % 2 === 0 ? -n : n));
  // tap-drill hole with its 118° drill point
  const block = [-half, 0, -half, -30, half, -30, half, 0, v.tap / 2, 0, v.tap / 2, -drill, 0, -drill - (v.tap / 2) / Math.tan((59 * Math.PI) / 180), -v.tap / 2, -drill, -v.tap / 2, 0];
  P.push(
    project({
      slug: 'bolted-joint',
      title: 'Bolted Joint Design',
      module: 'manufacturing',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      parts: 2,
      summary: 'Clearance holes, counterbores and thread engagement chosen by rule, not by feel.',
      brief:
        'A bolted joint works when the holes line up with clearance, the head sits below the surface if it must, and the thread in the mating part is long enough not to strip. You will size each from standard rules and let the Hole feature build them.',
      skills: { introduces: ['fasteners'], practices: ['hole', 'threads', 'fits-clearances'] },
      prerequisites: ['fits-bearing'],
      learningObjectives: ['Pick clearance holes from ISO 273.', 'Choose thread engagement by material.', 'Build counterbored and tapped holes.'],
      engineeringObjectives: ['M6 into aluminium: engagement ≥ {{dim:engage}}; head flush in a counterbore.'],
      onshapeConcepts: ['Hole (Counterbore style, Clearance type)', 'Hole (Tapped type, Tapped depth)', 'Measure'],
      requirements: ['Top plate {{dim:pt}} thick with two Ø{{dim:clear}} counterbored holes (Ø{{dim:cb}} × {{dim:cbd}}).', 'Base block, aluminium, with M6 tapped holes (Ø{{dim:tap}} tap drill), thread depth ≥ {{dim:engage}}.'],
      dimensions: d.list,
      constraints: ['Holes placed from shared sketch points so they align.'],
      steps: steps(
        ['Clearance and counterbore', '**Hole** in the top plate: style Counterbore, type Clearance, standard ISO, size M6. Check the diameters Onshape fills in against Ø{{dim:clear}} and Ø{{dim:cb}} × {{dim:cbd}}; if your fit choice gives other values, type these. {{skill:fasteners}}'],
        ['Tapped holes', '**Hole** in the block, from the same sketch points: type Tapped, M6 × 1, Tapped depth at least {{dim:engage}}.'],
        ['Check', 'Measure the clearance hole and the counterbore; read the tapped depth in the Hole feature.'],
      ),
      hints: [
        'Clearance for the shank, counterbore for the head, engagement for the thread.',
        'Let the Hole feature size counterbores from the fastener standard.',
        'Counterbore Hole for the plate; Tapped Hole for the block.',
        'Aluminium threads are weaker than steel bolts: engage at least 1.5 × d.',
      ],
      commonMistakes: mistakes(['Engagement of 1 × d in aluminium.', 'Use about 1.5 × d or a thread insert.']),
      checklist: checklist(['Standard clearance.', 'Engagement ≥ {{dim:engage}}.'], ['Measured.']),
      evidence: [lengthEvidence('clear', 'Clearance hole diameter', { expected: v.clear, absTol: 0.02 }, 'Measure.'), lengthEvidence('thread', 'Tapped thread depth', { min: v.engage }, 'Measure or read the Hole feature.')],
      extensions: ['Replace the tapped holes with through holes and nuts, and compare the parts count and assembly steps.'],
      solution: 'ISO 273 medium clearance Ø{{dim:clear}} with an Ø{{dim:cb}} × {{dim:cbd}} counterbore in the plate; M6 × 1 tapped holes at least {{dim:engage}} deep in the aluminium block.',
      drawing: {
        views: [
          {
            name: 'SECTION THROUGH A SCREW HOLE',
            items: [
              ['hatch', plateLeft],
              ['hatch', plateRight],
              ['hatch', block, 135],
              ['l', -v.m / 2, 0, -v.m / 2, -v.engage, 't'],
              ['l', v.m / 2, 0, v.m / 2, -v.engage, 't'],
              ['cl', 0, v.pt + 6, 0, -drill - 6],
              ['dh', -v.cb / 2, v.pt, v.cb / 2, v.pt, v.pt + 6, 'Ø{cb}'],
              ['dv', v.cb / 2, v.pt, v.cb / 2, v.pt - v.cbd, v.cb / 2 + 8, '{cbd}'],
              ['dh', -v.clear / 2, 2, v.clear / 2, 2, 2, 'Ø{clear}'],
              ['dv', half, 0, half, v.pt, half + 8, '{pt}'],
              ['dv', -v.m / 2, 0, -v.m / 2, -v.engage, -half - 8, '{engage}'],
              ['ld', v.m / 2, -v.engage / 2, half + 6, -v.engage, 'M6 × 1 TAPPED'],
            ],
          },
        ],
      },
      checks: [check(Math.abs(v.engage - 1.5 * v.m) < 1e-9, 'Engagement rule.'), check(v.pt - v.cbd >= 5, 'At least 5 mm of plate under the head.')],
      related: ['bearing-block-assembly'],
    }),
  );
}

/* P114 ─ Independent: DFM Review of One Part, Two Processes */
{
  const d = dims({
    ov: A(45, 'Steepest printable overhang, from vertical'),
    hc: L(0.2, 'Starting hole enlargement for printing (tune with a test print)'),
    rin: L(3.5, 'Machined inside corner radius (Ø6 end mill)'),
    diffs: N(5, 'Differences to explain'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'dfm-review',
      title: 'Independent: One Part, Two Processes',
      module: 'manufacturing',
      type: 'part',
      independence: 'independent',
      difficulty: 7,
      minutes: 75,
      summary: 'Redesign the same bracket once for 3D printing and once for machining, and explain every difference.',
      brief:
        'The same function leads to different shapes for different processes. Take the NEMA 17 bracket (P-053) and make two variants: one for FDM printing, one for 3-axis milling from aluminium. Write down what changed and why.',
      skills: { applies: ['dfm-printing', 'dfm-machining', 'fasteners'], practices: ['config-inputs'] },
      prerequisites: ['bolted-joint', 'nema17-bracket'],
      learningObjectives: ['Adapt geometry to a process.', 'Justify design changes in writing.'],
      engineeringObjectives: ['Each variant respects the rules of its process.'],
      onshapeConcepts: ['Configurations or two Part Studios', 'Fillets vs chamfers', 'Hole feature'],
      requirements: [
        'Printed variant: no overhang beyond {{dim:ov}} from vertical in the orientation you choose, no supports, holes enlarged by about {{dim:hc}}.',
        'Machined variant: inside corners R{{dim:rin}} or larger, standard drill sizes, no deep narrow pockets.',
        'Notes explaining at least {{dim:diffs}} differences and the rule behind each.',
      ],
      dimensions: d.list,
      constraints: ['Same interfaces (motor pattern, mounting slots) in both.'],
      steps: [],
      hints: [
        'Start from the interfaces; they stay the same.',
        'List each rule and the feature it changes.',
        'A configuration "Process: Print / Machine" can switch features.',
        'Typical differences: fillets vs chamfers, ribs vs thicker walls, hole sizes.',
      ],
      commonMistakes: mistakes(['Changing interfaces.', 'Both variants must bolt to the same motor and base.']),
      checklist: checklist(['Two variants.', 'Differences explained.'], ['Onshape link submitted.']),
      evidence: [urlEvidence('document', 'Onshape document link', 'Paste your document link.')],
      extensions: ['Add a sheet metal variant and compare all three.'],
      solution: 'One reasonable result: the printed bracket gains 45° gussets and chamfered bottom edges and prints lying on its back; the machined one has R{{dim:rin}} inside corners, drilled standard holes and no gussets (a thicker upright instead).',
      checks: [check(v.rin > 3, 'Corner radius above the Ø6 tool radius.')],
      related: ['nema17-bracket'],
    }),
  );
}

/* ═══════════════════════════ 4.5 Engineering Drawings ═══════════════════════════ */

/* P115 ─ First Drawing: Pillow Block */
{
  const d = dims({ views: N(4, 'Views on the sheet') });
  const v = d.v;
  P.push(
    project({
      slug: 'drawing-pillow-block',
      title: 'First Drawing: Pillow Block',
      module: 'engineering-drawings',
      type: 'drawing',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      summary: 'Standard views of a part on a drawing sheet, linked to the model.',
      brief:
        'A drawing is how a part leaves your computer and reaches a workshop. Onshape drawings are linked to the model: change the part and the views update. Start with the views: a base view, projected views, and an isometric for orientation.',
      skills: { introduces: ['drawing-views'], practices: ['verification'] },
      prerequisites: ['dfm-review', 'pillow-block'],
      learningObjectives: ['Create a Drawing from a Part Studio.', 'Place base and projected views.', 'Choose scale and sheet size.'],
      engineeringObjectives: ['Views chosen so every feature is visible in true shape at least once.'],
      onshapeConcepts: ['Create Drawing', 'Template', 'Base view', 'Projected view (P)', 'Isometric view'],
      requirements: ['Drawing of the P-054 pillow block: front, top, right and isometric views.', 'A sheet and scale where every view is readable.'],
      dimensions: d.list,
      constraints: ['Views aligned (projected), not placed freely.'],
      steps: steps(
        ['Create', 'Tab bar **+** → **Create Drawing**, choose a template (ISO A4 or ANSI A) and the pillow block part.'],
        ['Base view', 'Place the front view. The Projected view tool starts automatically: click above, right and diagonally for top, right and isometric. {{skill:drawing-views}}'],
        ['Tidy', 'Set a scale where the views fill the sheet without crowding; fill in the title block.'],
      ),
      hints: [
        'The front view should show the most characteristic shape.',
        'Pick the front view first; the others project from it.',
        'Base view, then Projected view [[P]] clicks in each direction.',
        'Projected views stay aligned with the base view; moving the base moves them.',
      ],
      commonMistakes: mistakes(['Placing each view as a separate base view.', 'They lose alignment; project them.']),
      checklist: checklist(['Four views.', 'Title block filled in.'], ['Views counted.']),
      evidence: [countEvidence('views', 'Views on the sheet', { expected: v.views }, 'Count them.')],
      extensions: ['Add a second sheet with a detail of the bearing seat at 2:1.'],
      solution: 'A drawing from a template with the front view of the pillow block, projected top and right views, and an isometric, at a scale that fits the sheet.',
      checks: [],
      related: ['pillow-block', 'section-detail-shaft'],
    }),
  );
}

/* P116 ─ Section and Detail Views: Stepped Shaft */
{
  const d = dims({ views: N(3, 'Views: base, section, detail') });
  const v = d.v;
  P.push(
    project({
      slug: 'section-detail-shaft',
      title: 'Section and Detail Views: Stepped Shaft',
      module: 'engineering-drawings',
      type: 'drawing',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'A section through the keyway and an enlarged detail of a small feature.',
      brief:
        'Some features hide inside or are too small to dimension at the sheet scale. A section view cuts the part to show the inside; a detail view enlarges a region. The stepped shaft needs both: a section through the keyway and a detail of the chamfered end.',
      skills: { introduces: ['section-detail'], practices: ['drawing-views'] },
      prerequisites: ['drawing-pillow-block', 'stepped-shaft'],
      learningObjectives: ['Create a section view from a cutting line.', 'Create a detail view at a larger scale.'],
      engineeringObjectives: ['The keyway depth and the end chamfer are both clearly dimensionable.'],
      onshapeConcepts: ['Section view', 'Detail view', 'View labels and scales'],
      requirements: ['Base view of the P-051 shaft.', 'Section A-A through the keyway.', 'Detail B of the chamfered end at 4:1.'],
      dimensions: d.list,
      constraints: ['Section and detail labels match their callouts.'],
      steps: steps(
        ['Base view', 'Drawing of the shaft, front view along its axis.'],
        ['Section', '**Section view**: draw the cutting line across the keyway in the base view and place the section. {{skill:section-detail}}'],
        ['Detail', '**Detail view**: circle the chamfered end and place it at 4:1.'],
      ),
      hints: [
        'Sections show what is inside; details show what is small.',
        'Cut through the keyway; circle the chamfer.',
        'Section view line across the keyway; Detail view circle at the end.',
        'Check the labels: A-A for the section, B for the detail, each with its scale.',
      ],
      commonMistakes: mistakes(['Section line not through the keyway.', 'Then the section shows only a full circle.']),
      checklist: checklist(['Section through the keyway.', 'Detail at 4:1.'], ['Views counted.']),
      evidence: [countEvidence('views', 'Views on the sheet', { expected: v.views }, 'Base, section, detail.')],
      extensions: ['Add a broken view to shorten the long shaft on the sheet.'],
      solution: 'A base view of the shaft, section A-A through the keyway, and detail B at 4:1 of the end chamfer.',
      checks: [],
      related: ['drawing-pillow-block'],
    }),
  );
}

/* P117 ─ Dimensions and Callouts: Motor Bracket */
{
  const d = dims({ callouts: N(2, 'Hole callouts (pilot and pattern)') });
  const v = d.v;
  P.push(
    project({
      slug: 'annotate-bracket',
      title: 'Dimensions and Callouts: Motor Bracket',
      module: 'engineering-drawings',
      type: 'drawing',
      independence: 'guided',
      difficulty: 6,
      minutes: 45,
      summary: 'A fully dimensioned part drawing with hole callouts and notes.',
      brief:
        'A good drawing dimensions each feature once, from the datums the part is measured from, and lets hole callouts carry the hole data. You will dimension the NEMA 17 bracket so a machinist could make it without opening the model.',
      skills: { introduces: ['drawing-annotation'], practices: ['drawing-views', 'section-detail'] },
      prerequisites: ['section-detail-shaft', 'nema17-bracket'],
      learningObjectives: ['Dimension from datums.', 'Use hole callouts.', 'Add notes and fill the title block.'],
      engineeringObjectives: ['Every feature dimensioned exactly once.'],
      onshapeConcepts: ['Dimension tools', 'Hole callout', 'Center mark / centerline', 'Note (N)'],
      requirements: ['Drawing of the P-053 bracket with overall sizes, motor pattern and slots dimensioned.', 'Hole callouts for the pilot and the 4× pattern.', 'Notes: material, finish, "break sharp edges".'],
      dimensions: d.list,
      constraints: ['No duplicate dimensions.'],
      steps: steps(
        ['Views', 'Front, top and right views.'],
        ['Dimensions', 'Overall sizes from the back and bottom faces; the motor center; the slot positions. {{skill:drawing-annotation}}'],
        ['Callouts and notes', 'Hole callouts for the pilot and the four holes; Note tool [[N]] for material and finish.'],
      ),
      hints: [
        'Dimension each feature once, in the view where it is clearest.',
        'Pick datums (the back and bottom faces) and measure everything from them.',
        'Hole callout tool on the pilot and one of the four holes (it reads 4×).',
        'Check: could someone make it from the drawing alone?',
      ],
      commonMistakes: mistakes(['Chain dimensions that stack tolerances.', 'Dimension from datums.']),
      checklist: checklist(['Datums chosen.', 'Callouts used.', 'Notes added.'], ['Callouts counted.']),
      evidence: [countEvidence('callouts', 'Hole callouts', { expected: v.callouts }, 'Count them.')],
      extensions: ['Add a revision table and make a revision after changing the pilot size.'],
      solution: 'Three views; overall and positional dimensions from the back and bottom faces; a hole callout for the pilot and one for the 4× pattern; notes for material, finish and edges.',
      checks: [],
      related: ['nema17-bracket'],
    }),
  );
}

/* P118 ─ Tolerances and GD&T: Bearing Housing */
{
  const d = dims({ frames: N(2, 'Minimum geometric tolerance frames'), datums: N(2, 'Datums') });
  const v = d.v;
  P.push(
    project({
      slug: 'tolerance-housing',
      title: 'Tolerances and GD&T: Bearing Housing',
      module: 'engineering-drawings',
      type: 'drawing',
      independence: 'guided',
      difficulty: 7,
      minutes: 50,
      summary: 'A fit on the bearing seat, datums on the functional faces, and position tolerances on the holes.',
      brief:
        'Dimensions say what size; tolerances say how exact. The bearing seat gets its fit, the mounting face becomes datum A, the seat axis datum B, and the mounting holes are positioned relative to them, exactly how the part will be inspected.',
      skills: { introduces: ['tolerancing'], practices: ['drawing-annotation', 'fits-clearances'] },
      prerequisites: ['annotate-bracket', 'fits-bearing'],
      learningObjectives: ['Add size tolerances and fits.', 'Place datums on functional features.', 'Add geometric tolerance frames.'],
      engineeringObjectives: ['Datums follow function: the base mounts, the seat locates the bearing.'],
      onshapeConcepts: ['Dimension tolerance', 'Datum', 'Geometric tolerance'],
      requirements: ['Pillow block drawing (P-115) with Ø22 H7 on the seat.', 'Datum A: base underside; datum B: seat axis.', 'Position tolerance on the two mounting holes relative to A and B; perpendicularity of the seat axis to A.'],
      dimensions: d.list,
      constraints: ['Datums on functional features only.'],
      steps: steps(
        ['Fit', 'Add H7 to the seat diameter dimension.'],
        ['Datums', '**Datum** symbols on the base underside (A) and the seat (B). {{skill:tolerancing}}'],
        ['Frames', '**Geometric tolerance**: position of the mounting holes to A|B; perpendicularity of the seat axis to A.'],
      ),
      hints: [
        'Tolerance the features that matter to function; leave the rest to a general tolerance note.',
        'Datums: what the part sits on, what it locates.',
        'Seat Ø22 H7; datum A base, B seat; position Ø0.2 for the holes to A|B.',
        'A general tolerance note (for example ISO 2768-m) covers everything else.',
      ],
      commonMistakes: mistakes(['Datum on an arbitrary edge.', 'Use functional faces.']),
      checklist: checklist(['Fit on the seat.', 'Two datums.', 'At least two frames.'], ['Counted.']),
      evidence: [countEvidence('frames', 'Geometric tolerance frames', { min: v.frames }, 'Count them.'), countEvidence('datums', 'Datums', { expected: v.datums }, 'Count them.')],
      extensions: ['Add a runout tolerance to the P-051 shaft seats relative to their common axis.'],
      solution: 'Ø22 H7 on the seat; datum A on the base underside and B on the seat; position for the mounting holes to A|B; perpendicularity of the seat to A; a general tolerance note.',
      checks: [],
      related: ['drawing-pillow-block'],
    }),
  );
}

/* P119 ─ Assembly Drawing: Bearing Block */
{
  const d = dims({ rows: N(5, 'BOM rows'), balloons: N(5, 'Balloons') });
  const v = d.v;
  P.push(
    project({
      slug: 'assembly-drawing',
      title: 'Assembly Drawing: Bearing Block',
      module: 'engineering-drawings',
      type: 'drawing',
      independence: 'guided',
      difficulty: 6,
      minutes: 40,
      summary: 'An exploded view, a bill of materials and balloons that tie them together.',
      brief:
        'An assembly drawing tells someone how the parts go together and what to order. The exploded view shows the order; the BOM lists each part and quantity; balloons connect the two.',
      skills: { introduces: ['assembly-drawings'], practices: ['drawing-views', 'standard-content'] },
      prerequisites: ['tolerance-housing', 'bearing-block-assembly'],
      learningObjectives: ['Create an exploded view.', 'Insert a BOM table.', 'Balloon every item.'],
      engineeringObjectives: ['BOM quantities match the assembly exactly.'],
      onshapeConcepts: ['Exploded views (Assembly)', 'BOM table', 'Balloon'],
      requirements: ['From the P-082 assembly: an exploded view, a drawing of it, a BOM with {{dim:rows}} rows, and a balloon for each row.'],
      dimensions: d.list,
      constraints: ['Balloon numbers match BOM item numbers.'],
      steps: steps(
        ['Explode', 'In the assembly: Exploded views → new; move the screws up, the nuts down.'],
        ['Drawing', 'Create a drawing and insert the exploded view.'],
        ['BOM and balloons', 'Insert the **BOM table**; use the **Balloon** tool on each part. {{skill:assembly-drawings}}'],
      ),
      hints: [
        'The BOM groups identical parts: two screws are one row with quantity 2.',
        'Explode in the assembly, then show that view in the drawing.',
        'BOM table, then Balloon on one instance of each row.',
        'Rows: pillow block, plate, screw ×2, washer ×4, nut ×2.',
      ],
      commonMistakes: mistakes(['Unnamed parts giving "Part 1" in the BOM.', 'Name parts in their Part Studios.']),
      checklist: checklist(['Exploded view shown.', 'Every row ballooned.'], ['Rows and balloons counted.']),
      evidence: [countEvidence('rows', 'BOM rows', { expected: v.rows }, 'Count the table rows.'), countEvidence('balloons', 'Balloons', { expected: v.balloons }, 'Count them.')],
      extensions: ['Add part numbers and materials as part properties so the BOM fills itself.'],
      solution: 'An exploded view (screws up, nuts down), a drawing of it with a BOM of five rows (pillow block, plate, screw ×2, washer ×4, nut ×2) and five balloons matching the item numbers.',
      checks: [],
      related: ['bearing-block-assembly'],
    }),
  );
}

/* P120 ─ Challenge: Complete Drawing Package */
{
  const d = dims({ sheets: N(4, 'Minimum drawing sheets') });
  const v = d.v;
  P.push(
    project({
      slug: 'drawing-package',
      title: 'Challenge: Complete Drawing Package',
      module: 'engineering-drawings',
      type: 'drawing',
      independence: 'challenge',
      difficulty: 7,
      minutes: 150,
      summary: 'Every part and the assembly of a small product, documented so someone else could build it.',
      brief:
        'Pick one of your assemblies (the linear carriage, the lamp arm or the vise). Produce a drawing package: one sheet per manufactured part, an assembly sheet with BOM and balloons, fits and tolerances where they matter, and a revision block. It is judged on one question: could a stranger build it?',
      skills: { applies: ['drawing-views', 'section-detail', 'drawing-annotation', 'tolerancing', 'assembly-drawings'] },
      prerequisites: ['assembly-drawing'],
      learningObjectives: ['Plan a drawing set.', 'Apply consistent standards across sheets.'],
      engineeringObjectives: ['Complete, unambiguous documentation.'],
      onshapeConcepts: ['Drawings', 'BOM', 'Revisions / versions'],
      requirements: ['One sheet per manufactured part; standard parts only in the BOM.', 'Assembly sheet with exploded view, BOM and balloons.', 'Fits on interfaces; a general tolerance note; a released Version.'],
      dimensions: d.list,
      constraints: ['Consistent units, scales and title blocks.'],
      steps: [],
      hints: [
        'List the sheets before drawing any of them.',
        'Standard parts get no drawing; they are in the BOM.',
        'Reuse one template for every sheet.',
        'Create a Version when done so the package is frozen.',
      ],
      commonMistakes: mistakes(['Drawing standard screws.', 'The BOM covers them.']),
      checklist: checklist(['Every manufactured part drawn.', 'Assembly sheet complete.'], ['Version created.', 'Onshape link submitted.']),
      evidence: [countEvidence('sheets', 'Drawing sheets', { min: v.sheets }, 'Count them.'), urlEvidence('document', 'Onshape document link', 'Paste your document link.')],
      extensions: ['Export the package as PDF and ask someone to find anything missing.'],
      solution: 'A set of part sheets (views, dimensions from datums, callouts, fits and a general tolerance note), an assembly sheet with an exploded view, BOM and balloons, and a Version marking the release.',
      checks: [],
      related: ['assembly-drawing'],
    }),
  );
}

export const level4b = P;
