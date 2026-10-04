/* LEVEL 1 · Modules 1.3 Solid Features, 1.4 Patterns and References, 1.5 Foundations Review */
import { A, L, N, R, angleEvidence, check, checklist, countEvidence, dims, lengthEvidence, massEvidence, mistakes, project, steps, volumeEvidence } from '../define';
import { PI, arcPts, circleArea, cornerLoss, cosd, mirrorX, offsetPolygon, polyArea, range, revolvedVolume, sind, slotArea, tand } from '../geometry';
import type { DrawingItem, ProjectSource } from '../types';

const P: ProjectSource[] = [];

/* P13 ─ Pencil Cup */
{
  const d = dims({ dia: L(80, 'Outside diameter'), h: L(100, 'Height'), wall: L(2.5, 'Wall thickness'), fr: L(5, 'Bottom outside fillet') });
  const v = d.v;
  const r = v.dia / 2;
  P.push(
    project({
      slug: 'pencil-cup',
      title: 'Pencil Cup',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 25,
      summary: 'Shelling a solid, and why fillet-then-shell beats shell-then-fillet.',
      brief:
        'A cup with {{dim:wall}} walls and a rounded bottom edge. You will build it twice in one feature list, first in the right order and then the wrong one, and see how feature order changes the inside geometry.',
      skills: { introduces: ['shell'], practices: ['fillet', 'feature-tree', 'extrude'] },
      prerequisites: ['l-bracket'],
      learningObjectives: ['Hollow a part with Shell by removing a face.', 'Reorder features and observe the effect.', 'Suppress a feature to measure an intermediate state.'],
      engineeringObjectives: ['Produce uniform wall thickness, including inside corners, for printing and molding.'],
      onshapeConcepts: ['Extrude', 'Fillet', 'Shell', 'Reorder features', 'Suppress', 'Mass properties'],
      requirements: ['Ø{{dim:dia}} × {{dim:h}} cup, open at the top.', 'Walls and floor {{dim:wall}} thick.', 'R{{dim:fr}} outside fillet on the bottom edge, with a matching inside round.'],
      dimensions: d.list,
      steps: steps(
        ['Body', 'Circle Ø{{dim:dia}} on Top at the origin, Extrude {{dim:h}}.'],
        ['Fillet first', 'Fillet the bottom outer edge R{{dim:fr}}.'],
        ['Shell', 'Alt+C → **Shell**. Select the top face (it is removed), thickness **{{dim:wall}}**, inward. {{skill:shell}}'],
        ['Look inside', 'Section view ([[Shift+X]]) on the Front plane: the inside bottom has an R2.5 round because the fillet came before the shell.'],
        ['Swap the order', 'Drag Fillet 1 below Shell 1 in the feature list. The inside corner is now sharp. Drag it back above.'],
        ['Measure the shell alone', 'Right-click Fillet 1 → **Suppress**, read the volume, then Unsuppress it.'],
      ),
      hints: [
        'Shell offsets every remaining face inward, including rounded ones, so whatever is rounded outside gets rounded inside too.',
        'Make the outside shape completely, then hollow it.',
        'Shell removes the faces you select and keeps the rest at the given thickness. Suppress temporarily disables a feature without deleting it.',
        'Order: Extrude → Fillet R{{dim:fr}} → Shell {{dim:wall}} (top face removed). The fillet radius must exceed the wall for the inside round to exist.',
      ],
      commonMistakes: mistakes(
        ['Shell before fillet, so the inside corner is sharp and the wall thins at the bend.', 'Reorder so the fillet comes first.'],
        ['Selecting the bottom face in Shell, which opens the wrong end.', 'Edit the shell and pick the top face.'],
      ),
      checklist: checklist(['Fillet precedes Shell in the feature list.', 'Inside bottom corner is rounded.', 'Volume checked with the fillet suppressed.']),
      evidence: [volumeEvidence(PI * r * r * v.h - PI * (r - v.wall) ** 2 * (v.h - v.wall), { help: 'With Fillet 1 suppressed and the shell active, enter the volume in mm³.' })],
      extensions: ['Make a hexagonal cup (76 mm across flats) with a 4 mm floor: shell, then add material back inside with an Extrude.'],
      solution:
        'Extrude a Ø{{dim:dia}} cylinder {{dim:h}}, fillet the bottom edge R{{dim:fr}}, then shell {{dim:wall}} removing the top face. Shell offsets the filleted face too, producing a concentric inside round of R{{dim:fr}} − {{dim:wall}}.',
      drawing: {
        views: [
          {
            name: 'FRONT (FULL SECTION)',
            items: [
              [
                'hatch',
                [
                  -r, v.h,
                  ...arcPts(-r + v.fr, v.fr, v.fr, 180, 270, 16),
                  ...arcPts(r - v.fr, v.fr, v.fr, 270, 360, 16),
                  r, v.h,
                  r - v.wall, v.h,
                  ...arcPts(r - v.fr, v.fr, v.fr - v.wall, 360, 270, 16),
                  ...arcPts(-r + v.fr, v.fr, v.fr - v.wall, 270, 180, 16),
                  -r + v.wall, v.h,
                ],
              ],
              ['cl', 0, -5, 0, v.h + 5],
              ['dh', -r, 0, r, 0, -10, 'Ø{dia}'],
              ['dv', r, 0, r, v.h, r + 10, '{h}'],
              ['dr', -r + v.fr, v.fr, v.fr, 225, 'R{fr}'],
              ['dh', -r, v.h, -r + v.wall, v.h, v.h + 7, '{wall}'],
            ],
          },
        ],
      },
      checks: [check(v.fr > v.wall, 'Fillet must exceed wall thickness for an inside round to exist.')],
      related: ['drawer-knob'],
    }),
  );
}

/* P14 ─ Drawer Knob */
{
  const d = dims({
    stem: L(14, 'Stem diameter'),
    sh: L(10, 'Stem height'),
    fh: L(15, 'Top of flare'),
    head: L(32, 'Head diameter'),
    rh: L(20, 'Rim height'),
    dr: L(20, 'Dome radius'),
    screw: L(3.3, 'Screw hole diameter', 'Tap drill for M4'),
    sd: L(10, 'Screw hole depth'),
    top: L(28, 'Overall height', 'Reference: set by the dome'),
  });
  const v = d.v;
  const cy = v.rh - Math.sqrt(v.dr ** 2 - (v.head / 2) ** 2);
  const a0 = (Math.atan2(v.rh - cy, v.head / 2) * 180) / PI;
  const knob = [0, 0, v.stem / 2, 0, v.stem / 2, v.sh, v.head / 2, v.fh, v.head / 2, v.rh, ...arcPts(0, cy, v.dr, a0, 90, 200)];
  P.push(
    project({
      slug: 'drawer-knob',
      title: 'Drawer Knob',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 30,
      summary: 'Revolve a half profile; center the dome on the axis so the top is smooth.',
      brief:
        'A mushroom knob with an M4 screw hole. Round parts are drawn as half a cross-section and revolved. The dome\'s arc center sits on the axis, which is what makes the top smooth instead of pointed.',
      skills: { introduces: ['revolve'], practices: ['circles-arcs', 'coincident', 'construction-geometry', 'extrude-remove'] },
      prerequisites: ['l-bracket', 'm10-flat-washer'],
      learningObjectives: ['Sketch a closed half profile against an axis.', 'Constrain an arc center to the axis.', 'Revolve a profile 360°.'],
      engineeringObjectives: ['Size a screw hole as a tap drill so the part can be threaded or fitted with an insert.'],
      onshapeConcepts: ['Line', '3-point arc', 'Coincident', 'Revolve', 'Extrude (Remove)'],
      requirements: [
        'Stem Ø{{dim:stem}} × {{dim:sh}}, flaring to Ø{{dim:head}} at {{dim:fh}}, straight rim to {{dim:rh}}.',
        'Dome R{{dim:dr}} with its center on the axis (overall height {{dim:top}} follows).',
        'Ø{{dim:screw}} × {{dim:sd}} deep screw hole in the base.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Half profile', 'Sketch on **Front**. Lines from the origin: out to the stem radius, up {{dim:sh}}, diagonally out to the head radius at {{dim:fh}}, up to {{dim:rh}}.'],
        ['Dome', '**3-point arc** [[A]]: from the rim point to a point on the axis above it, bulging up. Close the profile with a line down the axis to the origin.'],
        ['Center on the axis', 'Select the arc center and the axis line, press [[I]]. Dimension the arc R{{dim:dr}}. The top height is now set by geometry.'],
        ['Revolve', '[[Shift+W]]: select the region, Axis = the axis line, Full. {{skill:revolve}}'],
        ['Screw hole', 'Sketch on the bottom face: circle Ø{{dim:screw}} concentric with the stem, Extrude Remove {{dim:sd}} blind. Verify the volume.'],
      ),
      hints: [
        'Anything round about an axis is a revolve of half its cross-section.',
        'Draw the right half only, with one edge lying on the axis, then revolve around that edge.',
        'Revolve needs a closed region and an axis line. Coincident puts the arc center on the axis.',
        'If the top of the knob has a point, the dome arc center is not on the axis: select center + axis and press I.',
      ],
      commonMistakes: mistakes(
        ['Drawing the full cross-section, so the profile crosses the axis and Revolve fails.', 'Delete the left half; revolve the right half about the axis line.'],
        ['Dimensioning the top height as well as the dome radius, which over-defines the sketch.', 'Keep R{{dim:dr}}; the height {{dim:top}} is a reference.'],
      ),
      checklist: checklist(['Profile is a half section closed on the axis.', 'Dome center coincident with the axis.', 'Screw hole is a tap-drill size.']),
      evidence: [volumeEvidence(revolvedVolume(knob) - circleArea(v.screw) * v.sd)],
      extensions: ['Add 24 grip grooves around the head rim: one Ø2 cut, then a circular pattern (after P-022).'],
      solution:
        'Half profile on Front: stem radius, stem height {{dim:sh}}, flare to the head radius at {{dim:fh}}, rim to {{dim:rh}}, and an R{{dim:dr}} arc whose center is coincident with the axis, closed along the axis. Revolve 360°. A Ø{{dim:screw}} blind hole {{dim:sd}} deep in the base.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [...knob, ...mirrorX(knob)], true],
              ['l', -v.stem / 2, v.sh, v.stem / 2, v.sh],
              ['l', -v.head / 2, v.fh, v.head / 2, v.fh],
              ['l', -v.head / 2, v.rh, v.head / 2, v.rh],
              ['l', -v.screw / 2, 0, -v.screw / 2, v.sd, 'h'],
              ['l', v.screw / 2, 0, v.screw / 2, v.sd, 'h'],
              ['l', -v.screw / 2, v.sd, v.screw / 2, v.sd, 'h'],
              ['cl', 0, -4, 0, v.top + 4],
              ['dh', -v.stem / 2, 0, v.stem / 2, 0, -8, 'Ø{stem}'],
              ['dh', -v.head / 2, v.rh, v.head / 2, v.rh, v.top + 8, 'Ø{head}'],
              ['dv', v.stem / 2, 0, v.stem / 2, v.sh, v.head / 2 + 7, '{sh}'],
              ['dv', v.stem / 2, 0, v.head / 2, v.fh, v.head / 2 + 13, '{fh}'],
              ['dv', v.stem / 2, 0, v.head / 2, v.rh, v.head / 2 + 19, '{rh}'],
              ['dv', v.stem / 2, 0, 0, v.top, v.head / 2 + 25, '({top})'],
              ['dr', 0, cy, v.dr, 118, 'R{dr}'],
              ['ld', v.screw / 2, v.sd / 2, -v.head / 2 - 2, 4, 'Ø{screw} X {sd} DEEP'],
            ],
          },
        ],
      },
      checks: [
        check(Math.abs(cy + v.dr - v.top) < 1e-9, 'Overall height reference must equal dome center + radius.'),
        check(v.dr >= v.head / 2, 'Dome radius must reach the rim.'),
        check(v.sd < v.fh, 'Screw hole must stay below the flare.'),
      ],
      related: ['v-belt-pulley', 'chess-pawn'],
    }),
  );
}

/* P15 ─ V-Belt Pulley */
{
  const d = dims({
    od: L(60, 'Outside diameter'),
    w: L(20, 'Width'),
    bore: L(10, 'Bore diameter'),
    gt: L(12, 'Groove width at the rim'),
    gd: L(9, 'Groove depth'),
    ga: A(38, 'Groove included angle'),
    gb: L(12 - 2 * 9 * tand(19), 'Groove bottom width', 'Reference: follows from width, depth and angle'),
    kw: L(3, 'Keyway width', 'DIN 6885 for a 10 mm shaft'),
    kt: L(11.4, 'Bore plus keyway depth (d + t2)', 'DIN 6885 for a 10 mm shaft'),
  });
  const v = d.v;
  const R = v.od / 2;
  const pul = [v.bore / 2, -v.w / 2, R, -v.w / 2, R, -v.gt / 2, R - v.gd, -v.gb / 2, R - v.gd, v.gb / 2, R, v.gt / 2, R, v.w / 2, v.bore / 2, v.w / 2];
  const fx = R - v.gt / 2 / tand(v.ga / 2);
  const rb = v.bore / 2;
  const keyArea = v.kw * (v.kt - rb) - 2 * ((v.kw / 4) * Math.sqrt(rb * rb - (v.kw / 2) ** 2) + ((rb * rb) / 2) * Math.asin(v.kw / 2 / rb));
  const ky = Math.sqrt(rb * rb - (v.kw / 2) ** 2);
  const kAng = (Math.atan2(ky, v.kw / 2) * 180) / PI;
  P.push(
    project({
      slug: 'v-belt-pulley',
      title: 'V-Belt Pulley',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'A revolved pulley with an angled groove and a standard keyway.',
      brief:
        'A Ø{{dim:od}} pulley with a {{dim:ga}} V-groove and a keyed bore. The groove is defined the way belt standards define it: rim width, depth and included angle. The bottom width then follows.',
      skills: { practices: ['revolve', 'sketch-dimensions', 'construction-geometry', 'symmetric', 'extrude-remove'] },
      prerequisites: ['drawer-knob'],
      learningObjectives: ['Revolve about a construction centerline.', 'Use angle dimensions and symmetry in a profile.', 'Cut a keyway specified as "d + t2".'],
      engineeringObjectives: ['Read a keyway specification (DIN 6885) and translate it into a sketch dimension.'],
      onshapeConcepts: ['Construction line', 'Line', 'Angle dimension', 'Symmetric', 'Revolve', 'Extrude (Remove, Through all)', 'Chamfer'],
      requirements: [
        'Ø{{dim:od}} × {{dim:w}} pulley with a Ø{{dim:bore}} bore.',
        'Groove {{dim:gt}} wide at the rim, {{dim:gd}} deep, {{dim:ga}} included angle, centered on the width.',
        'Keyway {{dim:kw}} wide, {{dim:kt}} from the far side of the bore to the keyway bottom (d + t2).',
      ],
      dimensions: d.list,
      steps: steps(
        ['Axes', 'Sketch on **Front**: a vertical construction line (pulley axis) and a horizontal one (groove centerline) through the origin.'],
        ['Half section', 'Lines around the closed half section: bore radius → outside radius → groove flanks → back out → bore. The profile starts at the bore, so it never touches the axis.'],
        ['Angle and symmetry', 'Dimension the angle between the flanks {{dim:ga}}; make the flanks symmetric about the horizontal centerline ([[Shift+Q]]). Add rim width {{dim:gt}}, depth {{dim:gd}}, width {{dim:w}}, radii.'],
        ['Revolve', 'Revolve Full about the vertical construction line. Construction lines work as axes.'],
        ['Keyway', 'Sketch on an end face: rectangle {{dim:kw}} wide, centered on the vertical, from inside the bore to {{dim:kt}} measured from the far side of the bore. Extrude Remove → Through all. Verify the volume, then chamfer outer edges 0.5.'],
      ),
      hints: [
        'Belt grooves are specified by width, depth and angle, not by bottom width.',
        'Build the section around two centerlines: the axis and the groove center.',
        'Clicking two non-parallel lines with Dimension gives an angle; Symmetric about a construction line keeps the groove centered.',
        '"d + t2" means: dimension from the bore edge on the opposite side to the keyway bottom, {{dim:kt}}.',
      ],
      commonMistakes: mistakes(
        ['Dimensioning the groove bottom width as well as the angle, which over-defines the sketch.', 'The bottom width ({{dim:gb}}) is a result.'],
        ['Measuring the keyway depth from the bore center.', 'Dimension from the far side of the bore, as the standard specifies.'],
      ),
      checklist: checklist(['Groove defined by rim width, depth and angle.', 'Groove symmetric about the width.', 'Keyway dimensioned d + t2.']),
      evidence: [volumeEvidence(revolvedVolume(pul) - keyArea * v.w, { help: 'After the keyway, before chamfers. Enter the volume in mm³.' })],
      extensions: ['Make a two-groove pulley by patterning the groove cut 16 mm along the axis and widening the hub.'],
      solution:
        'A closed half section starting at the bore radius, with symmetric flanks at {{dim:ga}}, {{dim:gt}} rim width and {{dim:gd}} depth, revolved about a vertical construction line. The keyway is a {{dim:kw}}-wide rectangle whose top sits {{dim:kt}} from the far side of the bore, cut Through all.',
      drawing: {
        views: [
          {
            name: 'SECTION A-A',
            items: [
              ['hatch', pul],
              // keyway walls, seen through the bore beyond the cutting plane
              ['l', -v.kw / 2, -v.w / 2, -v.kw / 2, v.w / 2],
              ['l', v.kw / 2, -v.w / 2, v.kw / 2, v.w / 2],
              ['hatch', pul.map((x, i) => (i % 2 ? x : -x))],
              ['cl', 0, -v.w / 2 - 4, 0, v.w / 2 + 4],
              ['cl', -R - 4, 0, R + 4, 0],
              ['dh', -R, v.w / 2, R, v.w / 2, v.w / 2 + 7, 'Ø{od}'],
              ['dh', -rb, -v.w / 2, rb, -v.w / 2, -v.w / 2 - 6, 'Ø{bore} H7'],
              ['dv', R, -v.w / 2, R, v.w / 2, R + 12, '{w}'],
              ['dv', R, -v.gt / 2, R, v.gt / 2, R + 6, '{gt}'],
              ['dh', R - v.gd, v.gb / 2, R, v.gt / 2, v.w / 2 + 2, '{gd}'],
              ['da', fx, 0, 13, -v.ga / 2, v.ga / 2, '{ga}'],
            ],
          },
          {
            name: 'TOP',
            items: [
              ['c', 0, 0, R],
              ['cp', -R - 6, 0, R + 6, 0, 'A', 90],
              ['p', [-v.kw / 2, ky, -v.kw / 2, v.kt - rb, v.kw / 2, v.kt - rb, v.kw / 2, ky], false],
              ['a', 0, 0, rb, 180 - kAng, 360 + kAng],
              ['cl', -R - 3, 0, R + 3, 0],
              ['cl', 0, -R - 3, 0, R + 3],
              ['dh', -v.kw / 2, v.kt - rb, v.kw / 2, v.kt - rb, v.kt - rb + 7, '{kw}'],
              ['dv', 0, -rb, v.kw / 2, v.kt - rb, R + 16, '{kt}'],
            ],
          },
        ],
      },
      checks: [
        check(v.gb > 2, 'Groove bottom must be wider than 2 mm.'),
        check(v.gd < R - rb - 5, 'Groove must leave at least 5 mm of hub.'),
        check(v.kt - rb < R - v.gd - 3, 'Keyway must stay clear of the groove bottom.'),
      ],
      related: ['mounting-plate'],
    }),
  );
}

/* P16 ─ Counterbored Mounting Plate */
{
  const d = dims({
    len: L(120, 'Plate length'),
    wid: L(80, 'Plate width'),
    t: L(6, 'Thickness'),
    cr: L(8, 'Corner radius'),
    bore: L(22, 'Center bore diameter'),
    px: L(96, 'Hole spacing, length direction'),
    py: L(56, 'Hole spacing, width direction'),
    cb: L(10, 'Assumed counterbore diameter for layout checks', 'Onshape fills the real value from the ISO M5 standard'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'mounting-plate',
      title: 'Counterbored Mounting Plate',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 30,
      summary: 'ISO counterbored holes from the Hole feature, mirrored across the default planes.',
      brief:
        'A plate with four counterbored M5 holes and a center bore. Model one hole with proper fastener data, then mirror it twice. This works only because the plate is centered on the origin.',
      skills: { introduces: ['mirror'], practices: ['hole', 'sketch-editing', 'lines-rectangles', 'extrude'] },
      prerequisites: ['wall-hook'],
      learningObjectives: ['Create a standards-based counterbored hole.', 'Mirror features across default planes.', 'Understand why centering on the origin enables mirroring.'],
      engineeringObjectives: ['Choose counterbores so socket head cap screws sit below the surface.'],
      onshapeConcepts: ['Center point rectangle', 'Sketch fillet', 'Sketch point', 'Hole (Counterbore, ISO)', 'Mirror'],
      requirements: [
        'Plate {{dim:len}} × {{dim:wid}} × {{dim:t}}, R{{dim:cr}} corners, centered on the origin.',
        'Ø{{dim:bore}} through bore at the center.',
        'Four ISO M5 counterbored holes on a {{dim:px}} × {{dim:py}} rectangle, symmetric about the center.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Plate', 'Center point rectangle {{dim:len}} × {{dim:wid}} on Top, sketch fillets R{{dim:cr}} (made Equal), circle Ø{{dim:bore}} at the origin. Extrude {{dim:t}}.'],
        ['One point', 'Sketch on the top face: one sketch point {{dim:px}}/2 right and {{dim:py}}/2 up from the origin.'],
        ['Standard hole', '**Hole** → Counterbore, Standard **ISO**, socket head cap screw, size **M5**, Through; select the point. Onshape fills the clearance and counterbore sizes.'],
        ['Mirror twice', '**Mirror** → Feature: select the hole, mirror plane **Right**. Then mirror both holes across **Front**. {{skill:mirror}}'],
        ['Verify', 'Check the volume with the holes suppressed (or before adding them).'],
      ),
      hints: [
        'When a part is symmetric about the default planes, one feature plus mirrors gives the full pattern.',
        'Build the plate centered on the origin, make one hole, then mirror.',
        'The Hole feature needs a sketch point; Mirror → Feature pattern needs a plane.',
        'Point at ({{dim:px}}/2, {{dim:py}}/2); Hole ISO M5 counterbore Through; Mirror across Right, then Front.',
      ],
      commonMistakes: mistakes(
        ['Plate drawn from a corner, so the default planes are not symmetry planes.', 'Rebuild with a center point rectangle.'],
        ['Counterbore on the wrong face.', 'Flip the hole direction or sketch the point on the other face.'],
      ),
      checklist: checklist(['Holes created with the Hole feature (ISO M5).', 'Three of the four holes come from Mirror.', 'Plate symmetric about Front and Right.']),
      evidence: [volumeEvidence((v.len * v.wid - 4 * cornerLoss(v.cr) - circleArea(v.bore)) * v.t, { help: 'Before (or with suppressed) counterbored holes. Enter the volume in mm³.' })],
      extensions: ['Change the plate to 150 × 100 with holes always 12 mm from each edge, then decide whether mirroring still captures the intent.'],
      solution:
        'A centered plate lets the Front and Right planes act as mirror planes. One ISO M5 counterbored Hole at ({{dim:px}}/2, {{dim:py}}/2) and two Mirror features produce the pattern, so a later size change is one edit.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', -v.len / 2, -v.wid / 2, v.len, v.wid, v.cr],
              ['c', 0, 0, v.bore / 2],
              ...([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).flatMap(([sx, sy]) => [['c', (sx * v.px) / 2, (sy * v.py) / 2, 2.75], ['c', (sx * v.px) / 2, (sy * v.py) / 2, v.cb / 2]] as ['c', number, number, number][]),
              ['cl', -v.len / 2 - 4, 0, v.len / 2 + 4, 0],
              ['cl', 0, -v.wid / 2 - 4, 0, v.wid / 2 + 4],
              ['dh', -v.len / 2, -v.wid / 2, v.len / 2, -v.wid / 2, -v.wid / 2 - 10, '{len}'],
              ['dv', v.len / 2, -v.wid / 2, v.len / 2, v.wid / 2, v.len / 2 + 10, '{wid}'],
              ['dh', -v.px / 2, v.py / 2, v.px / 2, v.py / 2, v.wid / 2 + 10, '{px}'],
              ['dv', -v.px / 2, -v.py / 2, -v.px / 2, v.py / 2, -v.len / 2 - 10, '{py}'],
              ['dd', 0, 0, v.bore / 2, 45, 'Ø{bore} THRU'],
              ['ld', v.px / 2 + 3.5, -v.py / 2 - 3.5, v.len / 2 + 14, -v.wid / 2 - 12, '4X M5 CBORE (ISO)'],
              ['dr', v.len / 2 - v.cr, v.wid / 2 - v.cr, v.cr, 45, '4X R{cr}'],
            ],
          },
          { name: 'FRONT', items: [['r', -v.len / 2, 0, v.len, v.t], ['l', -v.bore / 2, 0, -v.bore / 2, v.t, 'h'], ['l', v.bore / 2, 0, v.bore / 2, v.t, 'h'], ['dv', v.len / 2, 0, v.len / 2, v.t, v.len / 2 + 6, '{t}']] },
        ],
      },
      checks: [
        check(v.px / 2 + v.cb / 2 <= v.len / 2 - 3, 'Counterbores must stay 3 mm from the ends.'),
        check(v.py / 2 + v.cb / 2 <= v.wid / 2 - 3, 'Counterbores must stay 3 mm from the sides.'),
        check(v.bore / 2 + v.cb / 2 < Math.hypot(v.px / 2, v.py / 2), 'Holes must clear the center bore.'),
      ],
      related: ['picture-frame', 'switch-plate'],
    }),
  );
}

/* P17 ─ Picture Frame */
{
  const d = dims({
    ww: L(90, 'Window width'),
    wh: L(140, 'Window height'),
    border: L(20, 'Border width'),
    ow: L(130, 'Outside width', 'Reference: window + 2 × border'),
    oh: L(180, 'Outside height', 'Reference: window + 2 × border'),
    depth: L(12, 'Frame depth'),
    rw: L(102, 'Rabbet width'),
    rh: L(152, 'Rabbet height'),
    rd: L(4, 'Rabbet depth'),
    rs: L(6, 'Rabbet step', 'Reference: (rabbet − window) / 2'),
    ch: L(3, 'Front bevel chamfer'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'picture-frame',
      title: 'Picture Frame',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 25,
      summary: 'Linked offsets and features on the back face.',
      brief:
        'A frame for a 10 × 15 cm photo. The window is the design driver; the border is an offset of it, so resizing the window resizes the frame. A rabbet on the back holds the photo and glass.',
      skills: { practices: ['sketch-editing', 'chamfer', 'extrude', 'extrude-remove', 'lines-rectangles'] },
      prerequisites: ['l-bracket'],
      learningObjectives: ['Offset a closed loop and keep it linked.', 'Add a stepped pocket from the back face.', 'Chamfer inside edges.'],
      engineeringObjectives: ['Size an opening with overlap so the photo edge is hidden and supported.'],
      onshapeConcepts: ['Center point rectangle', 'Offset', 'Extrude', 'Extrude (Remove)', 'Chamfer'],
      requirements: [
        'Window {{dim:ww}} × {{dim:wh}}; border {{dim:border}} (outside {{dim:ow}} × {{dim:oh}}); depth {{dim:depth}}.',
        'Rabbet {{dim:rw}} × {{dim:rh}}, {{dim:rd}} deep, on the back.',
        '{{dim:ch}} chamfer on the four inside front edges.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Window', 'Sketch on **Front**: center point rectangle {{dim:ww}} × {{dim:wh}}.'],
        ['Offset', 'Offset [[O]] the four lines {{dim:border}} outward (flip the arrow if needed).'],
        ['Frame', 'Extrude the ring region {{dim:depth}}.'],
        ['Rabbet', 'Sketch on the back face: center rectangle {{dim:rw}} × {{dim:rh}}. Extrude Remove {{dim:rd}}.'],
        ['Bevel', 'Check the volume, then chamfer the four inner front edges {{dim:ch}}.'],
      ),
      hints: [
        'A border is "the window plus a constant margin". That is an offset.',
        'Drive everything from the window size.',
        'Offset (O) keeps a link to the source curves; Extrude Remove from the back face makes the rabbet.',
        'Window {{dim:ww}} × {{dim:wh}} → offset {{dim:border}} → extrude {{dim:depth}} → back pocket {{dim:rw}} × {{dim:rh}} × {{dim:rd}} → chamfer {{dim:ch}}.',
      ],
      commonMistakes: mistakes(['Drawing the outer rectangle separately, so changing the window no longer resizes the frame.', 'Use Offset from the window.']),
      checklist: checklist(['Outer outline is an offset of the window.', 'Rabbet cut from the back face.', 'Chamfer on the front inside edges.']),
      evidence: [volumeEvidence((v.ow * v.oh - v.ww * v.wh) * v.depth - (v.rw * v.rh - v.ww * v.wh) * v.rd, { help: 'Before the chamfer. Enter the volume in mm³.' })],
      extensions: ['Add a keyhole slot on the back for hanging: a Ø8 circle joined to a 4 mm wide slot, 4 mm deep.'],
      solution:
        'Window rectangle, offset {{dim:border}} outward, ring extruded {{dim:depth}}; a {{dim:rw}} × {{dim:rh}} × {{dim:rd}} rabbet from the back; {{dim:ch}} chamfer on the inside front edges. Changing the window size propagates to the frame through the offset.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.ow / 2, -v.oh / 2, v.ow, v.oh],
              ['r', -v.ww / 2, -v.wh / 2, v.ww, v.wh],
              ['r', -v.ww / 2 - v.ch, -v.wh / 2 - v.ch, v.ww + 2 * v.ch, v.wh + 2 * v.ch],
              ['r', -v.rw / 2, -v.rh / 2, v.rw, v.rh, 'h'],
              ['dh', -v.ow / 2, -v.oh / 2, v.ow / 2, -v.oh / 2, -v.oh / 2 - 10, '({ow})'],
              ['dv', v.ow / 2, -v.oh / 2, v.ow / 2, v.oh / 2, v.ow / 2 + 10, '({oh})'],
              // above the cutting-plane letter A
              ['dh', -v.ww / 2, v.wh / 2, v.ww / 2, v.wh / 2, v.oh / 2 + 18, '{ww}'],
              ['dv', -v.ww / 2, -v.wh / 2, -v.ww / 2, v.wh / 2, -v.ow / 2 - 10, '{wh}'],
              ['ld', -v.rw / 2, -40, -v.ow / 2 - 20, -30, 'RABBET {rw} X {rh}, {rd} DEEP (BACK)'],
              ['ld', v.ww / 2 + v.ch / 2, v.wh / 2 + v.ch / 2, v.ow / 2 + 16, v.oh / 2 + 14, '{ch} X 45°'],
              ['cp', 0, v.wh / 2 - 6, 0, v.oh / 2 + 6, 'A', 0],
            ],
          },
          {
            name: 'SECTION A-A',
            items: [
              ['hatch', [0, v.rh / 2, 0, v.oh / 2, v.depth, v.oh / 2, v.depth, v.wh / 2 + v.ch, v.depth - v.ch, v.wh / 2, v.rd, v.wh / 2, v.rd, v.rh / 2]],
              ['dh', 0, v.oh / 2, v.depth, v.oh / 2, v.oh / 2 + 6, '{depth}'],
              ['dv', v.depth, v.wh / 2, v.depth, v.oh / 2, v.depth + 9, '{border}'],
              ['dv', v.rd, v.wh / 2, 0, v.rh / 2, -6, '{rs}'],
              ['dh', 0, v.rh / 2, v.rd, v.wh / 2, v.wh / 2 - 6, '{rd}'],
            ],
          },
        ],
      },
      checks: [
        check(Math.abs(v.ow - (v.ww + 2 * v.border)) < 1e-9 && Math.abs(v.oh - (v.wh + 2 * v.border)) < 1e-9, 'Outside size references must match window + border.'),
        check(Math.abs(v.rs - (v.rw - v.ww) / 2) < 1e-9, 'Rabbet step reference must match.'),
        check(v.rw < v.ow - 2 * 6 && v.rh < v.oh - 2 * 6, 'Rabbet must leave at least 6 mm of frame.'),
        check(v.rd < v.depth - 4, 'Rabbet must leave at least 4 mm of face.'),
      ],
      related: ['name-plate'],
    }),
  );
}

/* P18 ─ Desk Name Plate */
{
  const d = dims({
    depth: L(40, 'Base depth'),
    lip: L(8, 'Front lip height'),
    height: L(45, 'Back height'),
    topd: L(12, 'Top depth'),
    len: L(180, 'Length'),
    text: L(16, 'Text height'),
    raise: L(1.5, 'Text height above face'),
  });
  const v = d.v;
  const prof = [0, 0, v.depth, 0, v.depth, v.lip, v.topd, v.height, 0, v.height];
  P.push(
    project({
      slug: 'name-plate',
      title: 'Desk Name Plate',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 25,
      summary: 'Sketching on an angled face and raising text from it.',
      brief:
        'A wedge-shaped desk sign with your name raised on the sloped face. Text becomes regions like any other sketch geometry, and it can live on any flat face, including angled ones.',
      skills: { introduces: ['sketch-text'], practices: ['sketch-planes', 'lines-rectangles', 'extrude'] },
      prerequisites: ['phone-stand'],
      learningObjectives: ['Sketch on a sloped face and look normal to it.', 'Create and size sketch text.', 'Extrude multiple letter regions at once.'],
      engineeringObjectives: ['Keep raised text large enough to manufacture cleanly.'],
      onshapeConcepts: ['Sketch (Right plane)', 'Extrude (Symmetric)', 'Sketch on face', 'Text', 'Extrude (Add)'],
      requirements: ['End profile: depth {{dim:depth}}, lip {{dim:lip}}, back height {{dim:height}}, top depth {{dim:topd}}.', 'Length {{dim:len}}, symmetric about the Right plane.', 'Text {{dim:text}} tall, raised {{dim:raise}} from the sloped face.'],
      dimensions: d.list,
      steps: steps(
        ['End profile', 'Sketch on **Right**: lines (0,0) → ({{dim:depth}}, 0) → up {{dim:lip}} → to the top back point → (0, {{dim:height}}) → close.'],
        ['Body', 'Extrude Symmetric {{dim:len}}. Check the volume.'],
        ['Sketch on the slope', 'Start a sketch on the sloped face and press [[N]].'],
        ['Text', '**Text**: click two points for the box, type your name, pick a bold font. Dimension the box height {{dim:text}} and center it. {{skill:sketch-text}}'],
        ['Raise it', 'Extrude the letter regions {{dim:raise}} (drag a selection box around all letters). Fillet the front top edge R2.'],
      ),
      hints: [
        'Any flat face is a valid sketch plane, whatever its angle.',
        'Make the wedge first; the text sketch belongs to the sloped face.',
        'The Text tool creates regions; Extrude them like any other region.',
        'Profile on Right with four dimensions, symmetric extrude {{dim:len}}, sketch on the slope, text box {{dim:text}} tall, extrude {{dim:raise}}.',
      ],
      commonMistakes: mistakes(['Only some letters extruded.', 'Box-select all letter regions in the Extrude dialog.'], ['Text too small or thin to print.', 'Keep strokes above about 1 mm wide.']),
      checklist: checklist(['Text sketched on the sloped face.', 'All letters extruded.', 'Base volume verified before text.']),
      evidence: [volumeEvidence(polyArea(prof) * v.len, { help: 'The wedge only, before text and fillets. Enter the volume in mm³.' })],
      extensions: ['Extrude the text as a separate part (New operation, after P-045) and give it a different appearance for two-color printing.'],
      solution:
        'The end profile on the Right plane with four dimensions, extruded symmetrically {{dim:len}}. A sketch on the sloped face holds the text, extruded {{dim:raise}} as Add.',
      drawing: {
        views: [
          { name: 'LEFT', items: [['p', prof, true], ['dh', 0, 0, v.depth, 0, -8, '{depth}'], ['dv', v.depth, 0, v.depth, v.lip, v.depth + 8, '{lip}'], ['dv', 0, 0, 0, v.height, -8, '{height}'], ['dh', 0, v.height, v.topd, v.height, v.height + 7, '{topd}']] },
          { name: 'FRONT', items: [['r', -v.len / 2, 0, v.len, v.height], ['l', -v.len / 2, v.lip, v.len / 2, v.lip], ['t', 0, 20, 'YOUR NAME', 'm', 2.4], ['dh', -v.len / 2, 0, v.len / 2, 0, -8, '{len}'], ['ld', 55, 28, 95, 38, 'TEXT {text} HIGH, RAISED {raise}']] },
        ],
      },
      checks: [check(v.topd < v.depth && v.lip < v.height, 'Profile must slope down to the front.')],
      related: ['chess-pawn'],
    }),
  );
}

/* P19 ─ Chess Pawn */
{
  const d = dims({
    bd: L(30, 'Base diameter'),
    bh: L(3, 'Base height'),
    vd: L(22, 'Bevel top diameter'),
    vh: L(7, 'Bevel top height'),
    td: L(12, 'Taper top diameter'),
    th: L(26, 'Taper top height'),
    cd: L(20, 'Collar diameter'),
    cb: L(27, 'Collar bottom'),
    ct: L(29, 'Collar top'),
    nd: L(10, 'Neck diameter'),
    nb: L(30, 'Neck bottom'),
    hr: L(9, 'Head sphere radius'),
    hc: L(39, 'Head center height'),
    total: L(48, 'Overall height', 'Reference: head center + radius'),
  });
  const v = d.v;
  const neckTop = v.hc - Math.sqrt(v.hr ** 2 - (v.nd / 2) ** 2);
  const a0 = (Math.atan2(neckTop - v.hc, v.nd / 2) * 180) / PI;
  const pawn = [0, 0, v.bd / 2, 0, v.bd / 2, v.bh, v.vd / 2, v.vh, v.td / 2, v.th, v.cd / 2, v.cb, v.cd / 2, v.ct, v.nd / 2, v.nb, ...arcPts(0, v.hc, v.hr, a0, 90, 200)];
  P.push(
    project({
      slug: 'chess-pawn',
      title: 'Chess Pawn',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'A detailed revolve profile where one key point is found by constraints, not dimensions.',
      brief:
        'A {{dim:total}} pawn. The point where the Ø{{dim:nd}} neck meets the R{{dim:hr}} head is not dimensioned. It is wherever the neck line meets the sphere. Letting constraints find points like this is a sign of a well-defined sketch.',
      skills: { practices: ['revolve', 'circles-arcs', 'coincident', 'sketch-dimensions', 'fully-constrained'] },
      prerequisites: ['drawer-knob'],
      learningObjectives: ['Build a many-point revolve profile.', 'Use a center point arc for a spherical head.', 'Identify points that must not be dimensioned.'],
      engineeringObjectives: ['Separate driving dimensions from reference (derived) values.'],
      onshapeConcepts: ['Line', 'Center point arc', 'Coincident', 'Revolve'],
      requirements: [
        'Base Ø{{dim:bd}} × {{dim:bh}}, bevel to Ø{{dim:vd}} at {{dim:vh}}, taper to Ø{{dim:td}} at {{dim:th}}.',
        'Collar Ø{{dim:cd}} from {{dim:cb}} to {{dim:ct}}; neck Ø{{dim:nd}} from {{dim:nb}}.',
        'Spherical head R{{dim:hr}} centered at {{dim:hc}} on the axis (overall {{dim:total}}).',
      ],
      dimensions: d.list,
      steps: steps(
        ['Profile points', 'Sketch on **Front**. Lines through (radius, height): (0,0) → base → bevel → taper → collar → neck, as listed in the requirements.'],
        ['Head', '**Center point arc**: center on the axis at {{dim:hc}}, start on the neck line, end on the axis. Dimension R{{dim:hr}}.'],
        ['Let it find the neck top', 'Make the arc start coincident with the neck line. Do not dimension its height; the constraints place it.'],
        ['Close and revolve', 'Close along the axis to the origin, then Revolve Full. Verify the volume.'],
      ),
      hints: [
        'Some points are consequences of other decisions, and dimensioning them creates conflicts.',
        'Dimension every radius and height in the list, then add the head, and let its intersection with the neck be found.',
        'Center point arc starts from a known center; coincident puts its start on the neck line.',
        'If the sketch turns red, you probably dimensioned the neck top ({{dim:hc}} − √(R² − r²)). Delete that dimension.',
      ],
      commonMistakes: mistakes(['Dimensioning the neck-top height, which over-defines the sketch.', 'Remove it; coincidence with the neck line defines it.']),
      checklist: checklist(['Head arc centered on the axis.', 'Neck top found by constraints.', 'Profile closed along the axis.']),
      evidence: [volumeEvidence(revolvedVolume(pawn), { help: 'Before any fillets. Enter the volume in mm³.' })],
      extensions: ['Design the rook: same base, a Ø20 tower and a crown with four notches (Extrude Remove + circular pattern).'],
      solution:
        'A half profile of lines with each radius and height dimensioned from the base, plus a center point arc R{{dim:hr}} centered at {{dim:hc}} on the axis, starting on the neck line. The neck-top point is determined by the circle and line. Revolve 360°.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [...pawn, ...mirrorX(pawn)], true],
              ...([[v.bh, v.bd / 2], [v.vh, v.vd / 2], [v.th, v.td / 2], [v.cb, v.cd / 2], [v.ct, v.cd / 2], [v.nb, v.nd / 2]] as const).map(([y, x]) => ['l', -x, y, x, y, 't'] as DrawingItem),
              ['cl', 0, -4, 0, v.total + 4],
              ['dh', -v.bd / 2, 0, v.bd / 2, 0, -8, 'Ø{bd}'],
              ['dv', v.bd / 2, 0, 0, v.total, v.bd / 2 + 10, '({total})'],
              ['dr', 0, v.hc, v.hr, 135, 'SR{hr}'],
              ['dv', -v.bd / 2, 0, -v.bd / 2, v.bh, -v.bd / 2 - 6, '{bh}'],
              ['dv', -v.bd / 2, 0, -v.vd / 2, v.vh, -v.bd / 2 - 12, '{vh}'],
              ['dv', -v.bd / 2, 0, -v.td / 2, v.th, -v.bd / 2 - 18, '{th}'],
              ['dv', -v.bd / 2, 0, -v.cd / 2, v.ct, -v.bd / 2 - 24, '{ct}'],
              ['dv', -v.bd / 2, 0, 0, v.hc, -v.bd / 2 - 30, '{hc}'],
              ['ld', v.vd / 2, v.vh, v.bd / 2 + 6, v.vh + 5, 'Ø{vd}'],
              ['ld', v.td / 2, v.th - 2, v.bd / 2 + 6, v.th - 5, 'Ø{td}'],
              ['ld', v.cd / 2, v.cb + 1, v.bd / 2 + 6, v.cb + 3, 'Ø{cd}'],
              ['ld', v.nd / 2, v.nb + 0.8, v.bd / 2 + 6, v.nb + 9, 'Ø{nd} NECK'],
            ],
          },
        ],
      },
      checks: [
        check(neckTop > v.nb, 'The head must meet the neck above the neck bottom.'),
        check(Math.abs(v.hc + v.hr - v.total) < 1e-9, 'Overall height reference must equal head center + radius.'),
        check(v.cb < v.ct && v.ct < v.nb, 'Collar must sit below the neck.'),
      ],
      related: ['switch-plate'],
    }),
  );
}

/* P20 ─ Light Switch Plate */
{
  const d = dims({
    W: L(70, 'Plate width'),
    H: L(115, 'Plate height'),
    T: L(6, 'Plate depth'),
    er: L(3, 'Front edge fillet'),
    wall: L(2, 'Wall thickness'),
    tw: L(10.3, 'Toggle opening width'),
    th: L(24, 'Toggle opening height'),
    sp: L(60.3, 'Screw spacing', 'US standard 2.375 in'),
    sd: L(3.5, 'Screw hole diameter'),
    csk: L(7, 'Countersink diameter'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'switch-plate',
      title: 'Light Switch Plate',
      module: 'solid-features',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'Fillet, shell, cutouts and countersinks combined, then measured against a real standard.',
      brief:
        'A single-toggle wall plate sized for the US standard: screws 2.375 in ({{dim:sp}}) apart. You will combine features from the whole module and then measure the result the way an inspector would.',
      skills: { practices: ['fillet', 'shell', 'hole', 'verification', 'lines-rectangles', 'extrude-remove'] },
      prerequisites: ['pencil-cup', 'mounting-plate'],
      learningObjectives: ['Fillet all edges of a face at once.', 'Shell from the back.', 'Measure feature spacing with the Measure tool.'],
      engineeringObjectives: ['Match an interface standard exactly (screw spacing and toggle opening).'],
      onshapeConcepts: ['Center point rectangle', 'Fillet (face selection)', 'Shell', 'Hole (Countersink)', 'Measure'],
      requirements: [
        'Plate {{dim:W}} × {{dim:H}} × {{dim:T}} with R{{dim:er}} front edges, shelled {{dim:wall}} from the back.',
        'Toggle opening {{dim:tw}} × {{dim:th}} at the center.',
        'Two Ø{{dim:sd}} holes with Ø{{dim:csk}} × 90° countersinks, {{dim:sp}} apart on the vertical centerline.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Body', 'Center rectangle {{dim:W}} × {{dim:H}} on Top, extrude {{dim:T}}.'],
        ['Front edges', 'Fillet R{{dim:er}}: select the top (front) face to round all its edges.'],
        ['Shell', 'Shell {{dim:wall}}, removing the bottom (back) face.'],
        ['Toggle opening', 'Sketch on the front face: center rectangle {{dim:tw}} × {{dim:th}}; Extrude Remove Through all.'],
        ['Screw holes', 'Points at (0, ±{{dim:sp}}/2). Tip: type "2.375 in / 2". Hole: countersink Ø{{dim:sd}} with Ø{{dim:csk}} × 90°, Through.'],
        ['Measure', 'Measure between the two hole axes (press [[ [ ]] or select both hole faces). It must read {{dim:sp}}.'],
      ),
      hints: [
        'Interface parts are judged by their interfaces. The screw spacing must be exact.',
        'Outside shape first, then shell, then cut the openings.',
        'Selecting a face in Fillet rounds every edge of that face. Dimension fields accept "2.375 in".',
        'Points at ±{{dim:sp}}/2 on the vertical axis; measure hole-axis to hole-axis afterwards.',
      ],
      commonMistakes: mistakes(['Shelling from the front, which removes the visible face.', 'Remove the back face in Shell.'], ['Screw spacing rounded to 60.', 'Enter 2.375 in / 2 and let Onshape convert.']),
      checklist: checklist(['Front edges rounded before shelling.', 'Toggle opening centered.', 'Screw spacing measured, not assumed.']),
      evidence: [lengthEvidence('screw-spacing', 'Measured screw hole spacing', { expected: v.sp, absTol: 0.02 }, 'Measure the distance between the two hole axes (mm).')],
      extensions: ['Make a two-gang plate (two toggles 46 mm apart) with configurable width once you reach P-033.'],
      solution:
        'Extrude a {{dim:W}} × {{dim:H}} block {{dim:T}} deep, fillet the front face R{{dim:er}}, shell {{dim:wall}} removing the back, cut the {{dim:tw}} × {{dim:th}} opening Through all, and place two countersunk Hole features at ±{{dim:sp}}/2.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.W / 2, -v.H / 2, v.W, v.H],
              ['r', -v.W / 2 + v.er, -v.H / 2 + v.er, v.W - 2 * v.er, v.H - 2 * v.er, 't'],
              ['r', -v.tw / 2, -v.th / 2, v.tw, v.th],
              ['c', 0, v.sp / 2, v.sd / 2],
              ['c', 0, v.sp / 2, v.csk / 2],
              ['c', 0, -v.sp / 2, v.sd / 2],
              ['c', 0, -v.sp / 2, v.csk / 2],
              ['cl', 0, -v.H / 2 - 4, 0, v.H / 2 + 4],
              ['dh', -v.W / 2, -v.H / 2, v.W / 2, -v.H / 2, -v.H / 2 - 9, '{W}'],
              ['dv', v.W / 2, -v.H / 2, v.W / 2, v.H / 2, v.W / 2 + 9, '{H}'],
              ['dv', 0, -v.sp / 2, 0, v.sp / 2, -v.W / 2 - 9, '{sp}'],
              ['dh', -v.tw / 2, v.th / 2, v.tw / 2, v.th / 2, v.th / 2 + 7, '{tw}'],
              ['dv', v.tw / 2, -v.th / 2, v.tw / 2, v.th / 2, v.tw / 2 + 8, '{th}'],
              ['ld', v.csk / 2 * 0.7, v.sp / 2 + v.csk / 2 * 0.7, 20, v.sp / 2 + 12, '2X Ø{sd} THRU, CSK Ø{csk} X 90°'],
            ],
          },
          {
            name: 'RIGHT',
            items: [
              ['r', 0, -v.H / 2, v.T, v.H],
              ['p', [0, -v.H / 2 + v.wall, v.T - v.wall, -v.H / 2 + v.wall, v.T - v.wall, v.H / 2 - v.wall, 0, v.H / 2 - v.wall], false, 'h'],
              ['dh', 0, v.H / 2, v.T, v.H / 2, v.H / 2 + 7, '{T}'],
              ['ld', v.T - v.wall / 2, 0, v.T + 14, 0, 'WALL {wall}'],
            ],
          },
        ],
      },
      checks: [
        check(v.sp / 2 - v.csk / 2 > v.th / 2 + 2, 'Countersinks must clear the toggle opening.'),
        check(v.sp / 2 + v.csk / 2 < v.H / 2 - v.wall - 2, 'Countersinks must stay inside the shelled walls.'),
        check(v.er < v.T - v.wall, 'Edge fillet must be smaller than the plate depth minus wall.'),
      ],
      related: ['ruler'],
    }),
  );
}

/* P21 ─ 15 cm Ruler */
{
  const d = dims({
    len: L(180, 'Ruler length'),
    wid: L(30, 'Ruler width'),
    t: L(2.5, 'Thickness'),
    tw: L(1, 'Tick width'),
    tl: L(8, 'Tick length'),
    td: L(0.6, 'Tick depth'),
    tp: L(10, 'Tick pitch'),
    tc: N(16, 'Tick count', 'Includes the first tick'),
    tx: L(10, 'First tick center from left end'),
    hang: L(6, 'Hanging hole diameter'),
    hx: L(10, 'Hanging hole center from right end'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'ruler',
      title: '15 cm Ruler',
      module: 'patterns-and-references',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 25,
      summary: 'Model one tick, pattern the rest; instance counts include the original.',
      brief: 'A ruler with {{dim:tc}} centimetre ticks cut {{dim:td}} deep and a hanging hole. One tick is modelled; a linear pattern makes the rest.',
      skills: { introduces: ['linear-pattern'], practices: ['lines-rectangles', 'coincident', 'extrude-remove'] },
      prerequisites: ['standoff-spacer', 'mending-plate'],
      learningObjectives: ['Create a feature pattern along an edge.', 'Count pattern instances correctly.', 'Make a line collinear with an edge using Coincident.'],
      engineeringObjectives: ['Keep patterned features clear of other features along the part.'],
      onshapeConcepts: ['Corner rectangle', 'Center point rectangle', 'Coincident (collinear)', 'Extrude (Remove)', 'Linear pattern'],
      requirements: [
        'Blank {{dim:len}} × {{dim:wid}} × {{dim:t}} with a Ø{{dim:hang}} hole {{dim:hx}} from the right end, centered.',
        '{{dim:tc}} ticks {{dim:tw}} × {{dim:tl}}, {{dim:td}} deep, touching the top edge, first centered {{dim:tx}} from the left, pitch {{dim:tp}}.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Blank', 'Corner rectangle {{dim:len}} × {{dim:wid}} from the origin, hanging hole Ø{{dim:hang}} at {{dim:hx}} from the right end and centered. Extrude {{dim:t}}.'],
        ['One tick', 'Sketch on the top face: center rectangle {{dim:tw}} × {{dim:tl}}. Make its top edge coincident with the ruler\'s top edge; center {{dim:tx}} from the left end.'],
        ['Cut', 'Extrude Remove, blind {{dim:td}}.'],
        ['Pattern', '**Linear pattern** → Feature: select the tick cut, direction = the long bottom edge, distance {{dim:tp}}, instance count {{dim:tc}}. Flip if it runs off the ruler. {{skill:linear-pattern}}'],
        ['Verify', 'Check the volume.'],
      ),
      hints: [
        'Repeated identical features should be modelled once.',
        'Make one tick exactly right, then repeat it along the ruler.',
        'Linear pattern takes a feature, a direction (an edge works) and a spacing and count.',
        'Count {{dim:tc}} includes the original: ticks at {{dim:tx}}, {{dim:tx}} + {{dim:tp}}, … up to 160 mm.',
      ],
      commonMistakes: mistakes(['Setting the count to 15, forgetting the original.', 'Instance count includes the original: {{dim:tc}}.'], ['Pattern direction pointing off the part.', 'Flip the direction arrow.']),
      checklist: checklist(['One tick modelled, the rest patterned.', 'Last tick clears the hanging hole.', 'Volume verified.']),
      evidence: [volumeEvidence(v.len * v.wid * v.t - v.tc * v.tw * v.tl * v.td - circleArea(v.hang) * v.t)],
      extensions: ['Add 5 mm-long half-centimetre ticks with a second pattern, and numbers with Text.'],
      solution:
        'Blank with hanging hole; one {{dim:tw}} × {{dim:tl}} tick collinear with the top edge at {{dim:tx}}; Extrude Remove {{dim:td}}; Linear pattern of that feature, {{dim:tp}} pitch, {{dim:tc}} instances along the long edge.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.len, v.wid],
              ...range(v.tc, (k) => ['r', v.tx - v.tw / 2 + v.tp * k, v.wid - v.tl, v.tw, v.tl] as DrawingItem),
              ['c', v.len - v.hx, v.wid / 2, v.hang / 2],
              ['cm', v.len - v.hx, v.wid / 2, 4],
              ['dh', 0, 0, v.len, 0, -8, '{len}'],
              ['dv', v.len, 0, v.len, v.wid, v.len + 8, '{wid}'],
              ['dh', 0, v.wid, v.tx, v.wid - v.tl / 2, v.wid + 8, '{tx}'],
              ['dh', v.tx, v.wid - v.tl / 2, v.tx + v.tp, v.wid - v.tl / 2, v.wid + 8, '{tp}'],
              ['dh', v.len - v.hx, v.wid / 2, v.len, v.wid / 2, v.wid + 8, '{hx}'],
              ['ld', v.tx + 2 * v.tp + v.tw / 2, v.wid - v.tl / 2, 52, 12, '{tc}X SLOT {tw} X {tl}, {td} DEEP'],
              ['dd', v.len - v.hx, v.wid / 2, v.hang / 2, 225, 'Ø{hang} THRU'],
            ],
          },
          { name: 'FRONT', items: [['r', 0, 0, v.len, v.t], ['dv', v.len, 0, v.len, v.t, v.len + 6, '{t}']] },
        ],
      },
      checks: [
        check(v.tx + (v.tc - 1) * v.tp + v.tw / 2 <= v.len - v.hx - v.hang / 2 - 2, 'Last tick must clear the hanging hole.'),
        check(v.td < v.t / 2, 'Tick depth must be less than half the thickness.'),
      ],
      related: ['drink-coaster'],
    }),
  );
}

/* P22 ─ Drink Coaster */
{
  const d = dims({
    dia: L(95, 'Coaster diameter'),
    t: L(6, 'Thickness'),
    pd: L(85, 'Pocket diameter'),
    pdp: L(1.5, 'Pocket depth'),
    pcd: L(50, 'Hole circle diameter'),
    hd: L(10, 'Hole diameter'),
    n: N(8, 'Number of holes'),
    ang: A(45, 'Hole spacing angle', 'Reference: 360° / number of holes'),
  });
  const v = d.v;
  const R = v.dia / 2,
    Rp = v.pd / 2,
    rc = v.pcd / 2,
    rh = v.hd / 2,
    fl = v.t - v.pdp;
  P.push(
    project({
      slug: 'drink-coaster',
      title: 'Drink Coaster',
      module: 'patterns-and-references',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 25,
      summary: 'Circular patterns and construction bolt circles.',
      brief: 'A coaster with a shallow top pocket and {{dim:n}} decorative holes on a Ø{{dim:pcd}} circle. The hole circle is construction geometry, and the holes come from one circular pattern.',
      skills: { introduces: ['circular-pattern'], practices: ['construction-geometry', 'coincident', 'extrude-remove', 'fillet'] },
      prerequisites: ['ruler'],
      learningObjectives: ['Place a feature on a construction circle.', 'Pattern around a cylindrical face used as the axis.', 'Understand equal spacing over 360°.'],
      engineeringObjectives: ['Check that patterned holes leave enough material between them.'],
      onshapeConcepts: ['Construction', 'Coincident', 'Extrude (Remove)', 'Circular pattern', 'Fillet'],
      requirements: ['Ø{{dim:dia}} × {{dim:t}} disc with a Ø{{dim:pd}} × {{dim:pdp}} pocket on top.', '{{dim:n}} × Ø{{dim:hd}} through-holes equally spaced on a Ø{{dim:pcd}} circle.'],
      dimensions: d.list,
      steps: steps(
        ['Disc and pocket', 'Circle Ø{{dim:dia}} on Top, extrude {{dim:t}}. Sketch on top: Ø{{dim:pd}} concentric, Extrude Remove {{dim:pdp}}.'],
        ['One hole', 'Sketch on the pocket floor: construction circle Ø{{dim:pcd}} on the origin; a Ø{{dim:hd}} circle whose center is on the construction circle ([[I]]) and level with the origin ([[H]]). Remove Through all.'],
        ['Pattern', '**Circular pattern** → Feature: the hole cut, axis = the outer cylindrical face, 360°, {{dim:n}} instances, Equal spacing. {{skill:circular-pattern}}'],
        ['Finish', 'Check the volume, then fillet the outer top edge and the pocket edge R1.'],
      ),
      hints: [
        'Holes on a circle are a rotational pattern of one hole.',
        'Locate one hole with a construction circle, then pattern it.',
        'Circular pattern accepts a cylindrical face as its axis.',
        'Construction Ø{{dim:pcd}}, hole center coincident with it and horizontal to the origin, pattern {{dim:n}} × equal spacing.',
      ],
      commonMistakes: mistakes(['Equal spacing unticked with 360°, stacking the last hole on the first.', 'Tick Equal spacing.']),
      checklist: checklist(['Only one hole is sketched.', 'Pattern uses equal spacing.', 'Volume checked before fillets.']),
      evidence: [volumeEvidence(PI * R * R * v.t - PI * Rp * Rp * v.pdp - v.n * PI * rh * rh * fl, { help: 'Before fillets. Enter the volume in mm³.' })],
      extensions: ['Replace the holes with 12 radial slots (16 long × 4 wide) patterned around the center.'],
      solution: 'Disc, pocket, one hole on a construction circle, then a circular pattern of {{dim:n}} equally spaced instances about the disc\'s cylindrical face.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['c', 0, 0, R],
              ['c', 0, 0, Rp],
              ['c', 0, 0, rc, 'c'],
              ...range(v.n, (k) => ['c', rc * cosd((360 / v.n) * k), rc * sind((360 / v.n) * k), rh] as DrawingItem),
              ['cl', -R - 3, 0, R + 3, 0],
              ['cl', 0, -R - 3, 0, R + 3],
              ['dd', 0, 0, R, 135, 'Ø{dia}'],
              ['dd', 0, 0, Rp, 202, 'Ø{pd} POCKET'],
              ['dd', 0, 0, rc, 112.5, 'Ø{pcd}'],
              ['dd', rc, 0, rh, 330, '{n}X Ø{hd} THRU'],
              ['da', 0, 0, rc + 8, 0, v.ang, '{ang}'],
              ['cp', -R - 6, 0, R + 6, 0, 'A', 90],
            ],
          },
          {
            name: 'SECTION A-A',
            items: [
              ['hatch', [-R, 0, -rc - rh, 0, -rc - rh, fl, -Rp, fl, -Rp, v.t, -R, v.t]],
              ['hatch', [-rc + rh, 0, rc - rh, 0, rc - rh, fl, -rc + rh, fl]],
              ['hatch', [rc + rh, 0, R, 0, R, v.t, Rp, v.t, Rp, fl, rc + rh, fl]],
              ['cl', 0, -3, 0, v.t + 3],
              ['dv', R, 0, R, v.t, R + 7, '{t}'],
              ['dv', -R, v.t, -Rp, fl, -R - 7, '{pdp}'],
            ],
          },
        ],
      },
      checks: [
        check(2 * rc * sind(180 / v.n) - v.hd >= 3, 'Adjacent holes need 3 mm between them.'),
        check(rc + rh <= Rp - 2, 'Holes must stay inside the pocket.'),
        check(Math.abs(v.ang - 360 / v.n) < 1e-9, 'Spacing angle reference must equal 360° / count.'),
      ],
      related: ['star-cookie-cutter'],
    }),
  );
}

/* P23 ─ Star Cookie Cutter */
{
  const d = dims({
    tip: L(80, 'Tip circle diameter'),
    inner: L(34, 'Inner point circle diameter'),
    n: N(5, 'Number of points'),
    half: A(36, 'Half-angle between tip and inner point', 'Reference: 180° / number of points'),
    wall: L(1.2, 'Cutting wall thickness'),
    h: L(20, 'Wall height'),
    rim: L(4, 'Rim width'),
    rimT: L(1.5, 'Rim thickness'),
  });
  const v = d.v;
  const star: number[] = [];
  for (let k = 0; k < 2 * v.n; k++) {
    const r = k % 2 ? v.inner / 2 : v.tip / 2;
    const a = 90 + v.half * k;
    star.push(r * cosd(a), r * sind(a));
  }
  const inside = offsetPolygon(star, -v.wall);
  const rim = offsetPolygon(star, v.rim);
  const stX = (v.tip / 2) * cosd(18);
  const rimX = Math.max(...rim.filter((_, i) => i % 2 === 0));
  P.push(
    project({
      slug: 'star-cookie-cutter',
      title: 'Star Cookie Cutter',
      module: 'patterns-and-references',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'Sketch mirror and sketch circular patterns build a profile from one half-arm.',
      brief: 'A five-point star cutter with a {{dim:wall}} cutting wall and a {{dim:rim}} rim. You will draw half of one arm; sketch mirror and pattern tools build the rest.',
      skills: { introduces: ['sketch-mirror-pattern'], practices: ['sketch-editing', 'construction-geometry', 'coincident', 'extrude', 'verification'] },
      prerequisites: ['drink-coaster', 'picture-frame'],
      learningObjectives: ['Mirror sketch geometry across a line.', 'Circular-pattern sketch geometry.', 'Offset a profile to create thin walls.'],
      engineeringObjectives: ['Design a wall thin enough to cut dough yet printable (three 0.4 mm lines).'],
      onshapeConcepts: ['Construction', 'Line', 'Sketch mirror', 'Sketch circular pattern', 'Offset', 'Extrude'],
      requirements: [
        'Star with tips on a Ø{{dim:tip}} circle and inner points on a Ø{{dim:inner}} circle, {{dim:n}} points.',
        '{{dim:wall}} wall offset inward, {{dim:h}} tall.',
        '{{dim:rim}} rim offset outward, {{dim:rimT}} thick, at the base (print rim-down).',
      ],
      dimensions: d.list,
      steps: steps(
        ['Guides', 'Sketch on Top: construction circles Ø{{dim:tip}} and Ø{{dim:inner}}; a vertical construction line from the origin up.'],
        ['Half arm', 'Line from the tip (vertical line ∩ Ø{{dim:tip}} circle) to a point on the Ø{{dim:inner}} circle, {{dim:half}} from vertical (use a construction line from the origin and an angle).'],
        ['Mirror and pattern', 'Sketch **Mirror** the line across the vertical construction line, then **Circular pattern** both lines about the origin, {{dim:n}} instances. Add Coincident where neighbouring ends do not join. {{skill:sketch-mirror-pattern}}'],
        ['Walls', 'Offset all ten lines {{dim:wall}} inward and again {{dim:rim}} outward.'],
        ['Extrude', 'Extrude the wall region {{dim:h}}; extrude the rim region together with the wall region {{dim:rimT}}. Measure the wall.'],
      ),
      hints: [
        'A regular star is one half-arm repeated by symmetry.',
        'Constrain the smallest unique piece, then let mirror and pattern replicate it.',
        'Sketch mirror needs its line picked first; sketch circular pattern needs a center point and count.',
        'Tips on Ø{{dim:tip}}, inner points on Ø{{dim:inner}} at {{dim:half}} from each tip, {{dim:n}} instances, offsets {{dim:wall}} and {{dim:rim}}.',
      ],
      commonMistakes: mistakes(['Patterned lines overlapping without coincidence, so no region forms.', 'Add coincident constraints between touching ends.']),
      checklist: checklist(['Only one half-arm drawn by hand.', 'Wall measured at the specified thickness.', 'Rim at the base for printing.']),
      evidence: [lengthEvidence('wall', 'Measured wall thickness', { expected: v.wall, absTol: 0.02 }, 'Measure between two parallel wall faces (mm).')],
      extensions: ['Make a heart cutter from two tangent arcs and a mirror, with a 1 mm fillet on the rim.'],
      solution: 'Construction circles set tip and inner radii; one line from a tip to an inner point at {{dim:half}}, mirrored and patterned {{dim:n}} times; offsets create the wall and rim regions, extruded {{dim:h}} and {{dim:rimT}}.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['p', rim, true],
              ['p', star, true],
              ['p', inside, true, 't'],
              ['c', 0, 0, v.tip / 2, 'c'],
              ['c', 0, 0, v.inner / 2, 'c'],
              ['cl', 0, -v.tip / 2 - 4, 0, v.tip / 2 + 10],
              ['dd', 0, 0, v.tip / 2, 60, 'Ø{tip}'],
              ['dd', 0, 0, v.inner / 2, 200, 'Ø{inner}'],
              ['ld', (v.tip / 2) * cosd(18) - 1, (v.tip / 2) * sind(18), 52, 30, 'WALL {wall}'],
              ['ld', rim[14]!, rim[15]!, 30, -52, 'RIM {rim}'],
            ],
          },
          { name: 'FRONT', items: [['r', -stX, 0, 2 * stX, v.h], ['r', -rimX, 0, 2 * rimX, v.rimT], ['dv', stX, 0, stX, v.h, rimX + 8, '{h}'], ['dv', -rimX, 0, -rimX, v.rimT, -rimX - 8, '{rimT}']] },
        ],
      },
      checks: [check(Math.abs(v.half - 180 / v.n) < 1e-9, 'Half-angle must equal 180° / points.'), check(v.wall >= 1.2, 'Wall must be at least 1.2 mm to print reliably.')],
      related: ['angled-pen-holder'],
    }),
  );
}

/* P24 ─ Angled Pen Holder */
{
  const d = dims({
    L: L(100, 'Block length'),
    D: L(45, 'Block depth'),
    H: L(35, 'Block height'),
    hd: L(12, 'Pen hole diameter'),
    hdep: L(30, 'Hole depth along its axis'),
    tilt: A(15, 'Hole tilt from vertical'),
    pitch: L(30, 'Hole spacing'),
    n: N(3, 'Number of holes'),
  });
  const v = d.v;
  const dz = [sind(v.tilt), -cosd(v.tilt)] as const;
  const pp = [cosd(v.tilt), sind(v.tilt)] as const;
  const topHit = (o: number) => o * pp[0] - ((o * pp[1]) / dz[1]) * dz[0];
  const E = [v.hdep * dz[0], v.H + v.hdep * dz[1]] as const;
  const floorDepth = v.hdep * cosd(v.tilt) + (v.hd / 2) * sind(v.tilt);
  P.push(
    project({
      slug: 'angled-pen-holder',
      title: 'Angled Pen Holder',
      module: 'patterns-and-references',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 30,
      summary: 'A custom plane when the default planes are not enough.',
      brief: 'A block with {{dim:n}} pen holes tilted {{dim:tilt}} back. A tilted hole needs a tilted sketch plane, created with the Plane feature.',
      skills: { introduces: ['planes'], practices: ['extrude-remove', 'equal', 'symmetric', 'extrude'] },
      prerequisites: ['ruler'],
      learningObjectives: ['Create a Line angle plane.', 'Sketch on a custom plane.', 'Cut symmetric about a plane so a hole opens cleanly.'],
      engineeringObjectives: ['Check that a tilted blind hole leaves a floor under it.'],
      onshapeConcepts: ['Plane (Line angle)', 'Sketch on plane', 'Extrude (Remove, Symmetric)', 'Section view'],
      requirements: ['Block {{dim:L}} × {{dim:D}} × {{dim:H}}.', '{{dim:n}} × Ø{{dim:hd}} holes, {{dim:pitch}} apart, centered on the top, tilted {{dim:tilt}} back from vertical.', 'Each hole {{dim:hdep}} deep along its axis.'],
      dimensions: d.list,
      steps: steps(
        ['Block', 'Center rectangle {{dim:L}} × {{dim:D}} on Top, extrude {{dim:H}}.'],
        ['Hinge line', 'Sketch on the top face: one line along the length through the center, edge to edge.'],
        ['Tilted plane', '**Plane** → Line angle: select the line, angle {{dim:tilt}}. You want the plane tilted only slightly from the top face. If it looks nearly vertical, use the complementary angle or flip it. {{skill:planes}}'],
        ['Holes', 'Sketch on the new plane: {{dim:n}} equal circles Ø{{dim:hd}} centered on the hinge line, {{dim:pitch}} apart, symmetric about the center.'],
        ['Cut', 'Extrude Remove, **Symmetric** {{dim:hdep}} × 2, so the holes are {{dim:hdep}} deep along their axis and open cleanly at the top. Check with a section view on the Right plane.'],
      ),
      hints: [
        'A hole is perpendicular to its sketch plane. To tilt a hole, tilt the plane.',
        'Create a plane that rotates about a line lying in the top face.',
        'Plane → Line angle needs a line and an angle; the angle may be measured from a different reference than you expect, so check the preview.',
        'Hinge line along the top center; Line angle {{dim:tilt}}; circles on that plane; symmetric remove so {{dim:hdep}} goes into the block.',
      ],
      commonMistakes: mistakes(['Plane at 75° instead of 15° because the angle reference differs.', 'Use the complementary angle or flip the plane.'], ['Blind cut from the plane that leaves a lip at the top.', 'Use a symmetric cut so the hole opens fully.']),
      checklist: checklist(['Plane references a line on the part, not free space.', 'Holes are {{dim:hdep}} deep along their axes.', 'Section view shows a floor under every hole.']),
      evidence: [angleEvidence('tilt', 'Measured hole axis angle from vertical', { expected: v.tilt, absTol: 0.1 }, 'Measure the angle between a hole\'s cylindrical face axis and a vertical edge of the block (degrees).')],
      extensions: ['Add a second row of three Ø8 holes tilted 25°, and a 60 × 20 × 15 tray pocket at the front.'],
      solution: 'A sketch line on the top face acts as the hinge for a Line angle plane at {{dim:tilt}}. Circles sketched on that plane are cut symmetric, so each hole goes {{dim:hdep}} into the block along its tilted axis and fully opens at the top.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', -v.L / 2, -v.D / 2, v.L, v.D],
              ...range(v.n, (k) => ['el', (k - (v.n - 1) / 2) * v.pitch, 0, v.hd / 2, v.hd / 2 / cosd(v.tilt)] as DrawingItem),
              ['cl', -v.L / 2 - 4, 0, v.L / 2 + 4, 0],
              ['dh', -v.L / 2, -v.D / 2, v.L / 2, -v.D / 2, -v.D / 2 - 8, '{L}'],
              ['dv', v.L / 2, -v.D / 2, v.L / 2, v.D / 2, v.L / 2 + 8, '{D}'],
              ['dh', -v.pitch, 0, 0, 0, v.D / 2 + 8, '{pitch}'],
              ['dh', 0, 0, v.pitch, 0, v.D / 2 + 8, '{pitch}'],
              // the tilted holes show as ellipses, so the leader ends on the ellipse itself, with its note
              // in the clear band below the holes
              ['ld', v.pitch + (v.hd / 2) * cosd(-120), (v.hd / 2 / cosd(v.tilt)) * sind(-120), v.pitch - 12, -v.D / 2 + 8, '{n}X Ø{hd}'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', -v.L / 2, 0, v.L, v.H],
              // each hole leans back in the RIGHT view, so here its sides are vertical hidden lines
              ...range(v.n, (k) => {
                const x = (k - (v.n - 1) / 2) * v.pitch;
                return [
                  ['l', x - v.hd / 2, v.H, x - v.hd / 2, E[1], 'h'],
                  ['l', x + v.hd / 2, v.H, x + v.hd / 2, E[1], 'h'],
                  ['el', x, E[1], v.hd / 2, (v.hd / 2) * sind(v.tilt), 'h'],
                  ['cl', x, v.H + 3, x, E[1] - 3],
                ] as DrawingItem[];
              }).flat(),
            ],
          },
          {
            name: 'RIGHT',
            items: [
              ['r', -v.D / 2, 0, v.D, v.H],
              ['l', topHit(v.hd / 2), v.H, E[0] + (v.hd / 2) * pp[0], E[1] + (v.hd / 2) * pp[1], 'h'],
              ['l', topHit(-v.hd / 2), v.H, E[0] - (v.hd / 2) * pp[0], E[1] - (v.hd / 2) * pp[1], 'h'],
              ['l', E[0] + (v.hd / 2) * pp[0], E[1] + (v.hd / 2) * pp[1], E[0] - (v.hd / 2) * pp[0], E[1] - (v.hd / 2) * pp[1], 'h'],
              ['cl', -4 * dz[0], v.H - 4 * dz[1], E[0] + 3 * dz[0], E[1] + 3 * dz[1]],
              ['l', 0, v.H, 0, v.H - 17, 'c'],
              ['dv', v.D / 2, 0, v.D / 2, v.H, v.D / 2 + 8, '{H}'],
              ['da', 0, v.H, 14, -90, -90 + v.tilt, '{tilt}'],
              ['ld', E[0], E[1] + 4, -v.D / 2 - 6, 10, '{hdep} DEEP ALONG AXIS'],
            ],
          },
        ],
      },
      checks: [
        check(floorDepth <= v.H - 3, 'Tilted holes must leave at least a 3 mm floor.'),
        check((v.n - 1) * v.pitch + v.hd / cosd(v.tilt) <= v.L - 10, 'Holes must fit the block length with 5 mm ends.'),
        check(v.pitch - v.hd >= 6, 'Holes need 6 mm of material between them.'),
      ],
      related: ['tool-tray'],
    }),
  );
}

/* P25 ─ Tool Tray */
{
  const d = dims({
    L: L(220, 'Tray length'),
    W: L(140, 'Tray width'),
    H: L(45, 'Tray height'),
    cr: L(10, 'Vertical corner radius'),
    wall: L(2.5, 'Wall and floor thickness'),
    dt: L(2.5, 'Divider thickness'),
    dh: L(35, 'Divider height above the floor'),
    cx: L(35, 'Cross divider offset from center'),
  });
  const v = d.v;
  const outer = (v.L * v.W - 4 * cornerLoss(v.cr)) * v.H;
  const inner = ((v.L - 2 * v.wall) * (v.W - 2 * v.wall) - 4 * cornerLoss(v.cr - v.wall)) * (v.H - v.wall);
  const longDiv = (v.L - 2 * v.wall) * v.dt * v.dh;
  const crossLen = v.W / 2 - v.wall - v.dt / 2;
  const cross = 2 * crossLen * v.dt * v.dh;
  P.push(
    project({
      slug: 'tool-tray',
      title: 'Tool Tray',
      module: 'patterns-and-references',
      type: 'part',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'Up to face and Up to next: dividers that always reach the walls.',
      brief: 'A shelled tray with one long divider and two cross dividers. Their lengths are never typed. They extrude "up to" the faces they must meet, so they still fit after the tray is resized.',
      skills: { practices: ['shell', 'fillet', 'extrude-remove', 'concentric-midpoint', 'extrude', 'design-intent'] },
      prerequisites: ['pencil-cup', 'centered-slot-plate'],
      learningObjectives: ['Use Up to face and Up to next end conditions.', 'Sketch on inner faces of a shelled part.', 'Test intent by resizing.'],
      engineeringObjectives: ['Make internal features follow the enclosure size automatically.'],
      onshapeConcepts: ['Fillet', 'Shell', 'Sketch on face', 'Extrude (Up to face)', 'Extrude (Up to next)', 'Midpoint'],
      requirements: [
        'Tray {{dim:L}} × {{dim:W}} × {{dim:H}}, R{{dim:cr}} vertical corners, shelled {{dim:wall}} (top open).',
        'Long divider {{dim:dt}} thick, {{dim:dh}} tall, centered, spanning the inside length.',
        'Two cross dividers from the front wall to the long divider at ±{{dim:cx}} from center.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Shelled box', 'Center rectangle {{dim:L}} × {{dim:W}}, extrude {{dim:H}}, fillet the vertical edges R{{dim:cr}}, shell {{dim:wall}} removing the top.'],
        ['Long divider', 'Sketch on the inside face of the left short wall: rectangle {{dim:dt}} wide, centered (midpoint), from the floor, {{dim:dh}} tall. Extrude **Up to face** → the inside face of the right short wall.'],
        ['Cross dividers', 'Sketch on the inside face of the front wall: two rectangles {{dim:dt}} × {{dim:dh}} centered at ±{{dim:cx}}. Extrude **Up to next**. They stop at the long divider.'],
        ['Flex it', 'Change the base sketch to 260 × 140. Dividers still fit. Change it back and verify the volume.'],
      ),
      hints: [
        'Internal walls that "go from wall to wall" should say so in the model.',
        'Let the end condition decide the divider length.',
        'Extrude end types include Up to face (pick a face) and Up to next (stop at the next face hit).',
        'Long divider: Up to face (opposite inner wall). Cross dividers: Up to next (they meet the long divider).',
      ],
      commonMistakes: mistakes(['Typing divider lengths, which break when the tray changes.', 'Use Up to face / Up to next.'], ['Sketching the long divider on the floor with a typed length.', 'Sketch its cross-section on an end wall instead.']),
      checklist: checklist(['No divider has a typed length.', 'Resize test passed.', 'Volume verified.']),
      evidence: [volumeEvidence(outer - inner + longDiv + cross)],
      extensions: ['Add handle slots (60 × 20) through both short walls, 8 mm below the rim, from one sketch and Through all.'],
      solution: 'Shelled rounded box; long divider sketched on one inner end wall and extruded Up to face of the opposite wall; cross dividers sketched on the front inner wall and extruded Up to next, stopping at the long divider.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', -v.L / 2, -v.W / 2, v.L, v.W, v.cr],
              ['rr', -v.L / 2 + v.wall, -v.W / 2 + v.wall, v.L - 2 * v.wall, v.W - 2 * v.wall, v.cr - v.wall],
              ['r', -v.L / 2 + v.wall, -v.dt / 2, v.L - 2 * v.wall, v.dt],
              ['r', -v.cx - v.dt / 2, -v.W / 2 + v.wall, v.dt, crossLen],
              ['r', v.cx - v.dt / 2, -v.W / 2 + v.wall, v.dt, crossLen],
              ['dh', -v.L / 2, -v.W / 2, v.L / 2, -v.W / 2, -v.W / 2 - 20, '{L}'],
              ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 12, '{W}'],
              ['dh', 0, -v.W / 2 + v.wall, v.cx, -v.W / 2 + v.wall, -v.W / 2 - 8, '{cx}'],
              ['dr', v.L / 2 - v.cr, v.W / 2 - v.cr, v.cr, 45, '4X R{cr}'],
              ['ld', 0, v.dt / 2, 40, 30, 'DIVIDERS {dt} THK, {dh} HIGH'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', -v.L / 2, 0, v.L, v.H],
              ['p', [-v.L / 2 + v.wall, v.H, -v.L / 2 + v.wall, v.wall, v.L / 2 - v.wall, v.wall, v.L / 2 - v.wall, v.H], false, 'h'],
              ['r', -v.cx - v.dt / 2, v.wall, v.dt, v.dh, 'h'],
              ['r', v.cx - v.dt / 2, v.wall, v.dt, v.dh, 'h'],
              ['dv', v.L / 2, 0, v.L / 2, v.H, v.L / 2 + 10, '{H}'],
              ['dv', v.cx + v.dt / 2, v.wall, v.cx + v.dt / 2, v.wall + v.dh, v.cx + 16, '{dh}'],
              ['ld', -v.L / 2 + v.wall / 2, 30, -v.L / 2 - 18, 50, 'WALL {wall}'],
            ],
          },
        ],
      },
      checks: [check(v.dh < v.H - v.wall, 'Dividers must be lower than the rim.'), check(v.cr > v.wall, 'Corner radius must exceed the wall.'), check(v.cx + v.dt / 2 < v.L / 2 - v.wall - 20, 'Cross dividers must leave usable compartments.')],
      related: ['aluminum-123-block'],
    }),
  );
}

/* P26 ─ Aluminum 1-2-3 Block */
{
  const inch = 25.4;
  const d = dims({
    a: L(inch, 'Thickness (1 in)'),
    b: L(2 * inch, 'Width (2 in)'),
    c: L(3 * inch, 'Length (3 in)'),
    hd: L(10, 'Hole diameter'),
    pitch: L(inch, 'Hole pitch (1 in)'),
    edge: L(inch / 2, 'First hole from edges (0.5 in)'),
    rows: N(2, 'Rows'),
    cols: N(3, 'Columns'),
    rho: R(2.7, 'Density of 6061 aluminum, g/cm³'),
  });
  const v = d.v;
  const vol = v.a * v.b * v.c - v.rows * v.cols * circleArea(v.hd) * v.a;
  P.push(
    project({
      slug: 'aluminum-123-block',
      title: 'Aluminum 1-2-3 Block',
      module: 'patterns-and-references',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 25,
      summary: 'Inch input in a millimetre document, two-direction patterns, materials and mass.',
      brief: 'A training version of the machinist\'s 1-2-3 block in aluminum, with a {{dim:rows}} × {{dim:cols}} grid of Ø{{dim:hd}} holes. You will estimate its mass before Onshape tells you.',
      skills: { practices: ['linear-pattern', 'verification', 'extrude-remove', 'sketch-dimensions'] },
      prerequisites: ['ruler'],
      learningObjectives: ['Enter inch values in a millimetre document.', 'Pattern in two directions.', 'Assign a material and read mass.'],
      engineeringObjectives: ['Estimate mass from volume and density before checking it in CAD.'],
      onshapeConcepts: ['Dimension (unit entry)', 'Linear pattern (two directions)', 'Assign material', 'Mass properties'],
      requirements: ['Block {{dim:a}} × {{dim:b}} × {{dim:c}} (1 × 2 × 3 in).', '{{dim:rows}} × {{dim:cols}} Ø{{dim:hd}} through-holes on a {{dim:pitch}} grid, first hole {{dim:edge}} from both edges.', 'Material: 6061 aluminum.'],
      dimensions: d.list,
      steps: steps(
        ['Block in inches', 'Corner rectangle from the origin: type **3 in** and **2 in**; Onshape shows 76.2 and 50.8. Extrude **1 in**.'],
        ['One hole', 'Circle Ø{{dim:hd}} at 0.5 in from both edges at the origin corner. Extrude Remove Through all.'],
        ['Two-direction pattern', 'Linear pattern: direction 1 = long edge, {{dim:pitch}}, {{dim:cols}} instances; tick **Second direction**: short edge, {{dim:pitch}}, {{dim:rows}} instances.'],
        ['Predict, then check', 'Write down volume × 2.7 g/cm³. Then right-click the part → **Assign material** → an aluminum 6061 entry, and open Mass properties.'],
      ),
      hints: [
        'Mass = volume × density. Do the arithmetic before you trust the software.',
        'Dimension fields accept units: 1 in, 0.5 in. The document stays in millimetres.',
        'Linear pattern has a Second direction option for grids.',
        'Volume ≈ {{dim:c}} × {{dim:b}} × {{dim:a}} minus six holes; mass ≈ volume (cm³) × 2.7 g.',
      ],
      commonMistakes: mistakes(['Reading mass without assigning a material.', 'Assign 6061 aluminum first.'], ['Counting instances without the original.', 'Direction 1 has {{dim:cols}}, direction 2 has {{dim:rows}}.']),
      checklist: checklist(['Dimensions entered in inches.', 'Holes created by one two-direction pattern.', 'Mass predicted before checking.']),
      evidence: [volumeEvidence(vol), massEvidence((vol / 1000) * v.rho, { help: 'After assigning 6061 aluminum, enter the mass in grams. Library densities differ slightly, so ±2 % is accepted.', relTol: 0.02 })],
      extensions: ['Add tapped M8 holes on the other faces with the Hole feature (Tapped type).'],
      solution: 'Block entered as 3 × 2 × 1 in. One Ø{{dim:hd}} hole at 0.5 in from two edges, then a two-direction Linear pattern ({{dim:cols}} × {{dim:rows}} at {{dim:pitch}}). Assign 6061 aluminum; mass ≈ volume × 2.7 g/cm³.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.c, v.b],
              ...range(v.cols, (i) => range(v.rows, (j) => ['c', v.edge + v.pitch * i, v.edge + v.pitch * j, v.hd / 2] as DrawingItem)).flat(),
              ['dh', 0, 0, v.c, 0, -10, '{c}'],
              ['dv', v.c, 0, v.c, v.b, v.c + 10, '{b}'],
              ['dh', 0, v.b, v.edge, v.edge + v.pitch, v.b + 9, '{edge}'],
              ['dh', v.edge, v.edge + v.pitch, v.edge + v.pitch, v.edge + v.pitch, v.b + 9, '{pitch}'],
              ['dv', 0, 0, v.edge, v.edge, -8, '{edge}'],
              ['dv', v.edge, v.edge, v.edge, v.edge + v.pitch, -16, '{pitch}'],
              ['dd', v.edge + 2 * v.pitch, v.edge, v.hd / 2, 320, `${v.rows * v.cols}X Ø{hd} THRU`],
            ],
          },
          { name: 'FRONT', items: [['r', 0, 0, v.c, v.a], ...range(v.cols, (i) => [['l', v.edge + v.pitch * i - v.hd / 2, 0, v.edge + v.pitch * i - v.hd / 2, v.a, 'h'], ['l', v.edge + v.pitch * i + v.hd / 2, 0, v.edge + v.pitch * i + v.hd / 2, v.a, 'h']] as DrawingItem[]).flat(), ['dv', v.c, 0, v.c, v.a, v.c + 8, '{a}']] },
        ],
      },
      checks: [check(v.edge * 2 + v.pitch * (v.cols - 1) <= v.c + 1e-9, 'Hole grid must fit the length.'), check(v.pitch - v.hd >= 5, 'Holes need 5 mm between them.')],
      related: ['rounded-die'],
    }),
  );
}

/* P27 ─ Rounded Die */
{
  const d = dims({ side: L(16, 'Cube size'), sd: L(25, 'Sphere diameter'), pip: L(3, 'Pip diameter'), pd: L(1, 'Pip depth'), po: L(4, 'Pip grid offset from face center') });
  const v = d.v;
  const R = v.sd / 2,
    h = v.side / 2;
  const fr = Math.sqrt(R * R - h * h);
  const fa = (Math.atan2(h, Math.sqrt(fr * fr - h * h)) * 180) / PI;
  P.push(
    project({
      slug: 'rounded-die',
      title: 'Rounded Die',
      module: 'foundations-review',
      type: 'part',
      independence: 'partial',
      difficulty: 4,
      minutes: 35,
      summary: 'Keep only the overlap: a cube intersected with a sphere.',
      brief: 'A {{dim:side}} die whose corners are rounded by intersecting the cube with a Ø{{dim:sd}} sphere, then pips on all six faces (opposite faces add to 7). You get less guidance from here on.',
      skills: { introduces: ['boolean'], practices: ['revolve', 'circles-arcs', 'navigation', 'extrude-remove', 'equal'] },
      prerequisites: ['drawer-knob', 'mending-plate'],
      learningObjectives: ['Use the Intersect operation to keep only overlapping volume.', 'Sketch efficiently on six faces using standard views.'],
      engineeringObjectives: ['Choose a sphere size that rounds corners while leaving flat faces for the pips.'],
      onshapeConcepts: ['Extrude (Symmetric)', 'Revolve (Intersect)', 'Standard views (Shift+1…6)', 'Extrude (Remove)'],
      requirements: ['{{dim:side}} cube centered on the origin, intersected with a Ø{{dim:sd}} sphere at its center.', 'Pips Ø{{dim:pip}} × {{dim:pd}} deep on a ±{{dim:po}} grid; faces numbered so opposite faces add to 7.'],
      dimensions: d.list,
      steps: steps(
        ['Cube and sphere', 'Make the cube centered on the origin (symmetric extrudes). Revolve a half circle of R{{dim:sd}}/2 about a vertical axis through the origin with the **Intersect** operation.'],
        ['Pips', 'Use [[Shift+1]]…[[Shift+6]] to face each side; sketch equal Ø{{dim:pip}} circles on the ±{{dim:po}} grid and cut {{dim:pd}} deep. Top 1, Bottom 6, Front 2, Back 5, Right 3, Left 4.'],
      ),
      hints: [
        'Intersect keeps only the volume two shapes share.',
        'A cube and a sphere centered at the same point intersect into a rounded cube.',
        'Revolve has the same New/Add/Remove/Intersect operations as Extrude.',
        'Half circle R{{dim:sd}}/2 revolved with Intersect; pips at (0,0) and (±{{dim:po}}, ±{{dim:po}}) as needed per face.',
      ],
      commonMistakes: mistakes(['Using New for the sphere, then trying to cut with it.', 'Choose Intersect in the Revolve dialog.'], ['Pips on the curved region near corners.', 'Keep pips within the flat face circle.']),
      checklist: checklist(['Single body after the intersect.', 'Opposite faces sum to 7.', 'All pips equal size.']),
      evidence: [countEvidence('pips', 'Total number of pips', { expected: 21 }, '1 + 2 + 3 + 4 + 5 + 6.')],
      extensions: ['Replace flat-bottom pips with hemispherical dimples made by revolving a small half circle with Remove, then copy with patterns and mirrors.'],
      solution: 'Symmetric extrudes make a centered cube; a revolved half circle with the Intersect operation keeps the cube–sphere overlap. Pips are cut face by face on a ±{{dim:po}} grid.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -h, -h, v.side, v.side],
              ...[0, 90, 180, 270].map((r) => ['a', 0, 0, fr, fa + r, 90 - fa + r] as DrawingItem),
              ...([[0, 0], [v.po, v.po], [-v.po, v.po], [v.po, -v.po], [-v.po, -v.po]] as const).map(([x, y]) => ['c', x, y, v.pip / 2] as DrawingItem),
              ['dh', -h, -h, h, -h, -h - 6, '{side}'],
              ['dv', h, -h, h, h, h + 6, '{side}'],
              ['dh', 0, 0, v.po, v.po, h + 3, '{po}'],
              ['dd', v.po, -v.po, v.pip / 2, 315, '5X Ø{pip}'],
              ['ld', -v.po - (v.pip / 2) * 0.7, -v.po - (v.pip / 2) * 0.7, -h - 4, -h - 6, '{pd} DEEP'],
            ],
          },
          { name: 'CONSTRUCTION SKETCH', items: [['r', -h, -h, v.side, v.side], ['c', 0, 0, R, 'c'], ['dd', 0, 0, R, 35, 'SØ{sd}']] },
        ],
      },
      checks: [
        check(R > h * Math.SQRT2 && R < h * Math.sqrt(3), 'Sphere must round the corners but keep straight edges.'),
        check(Math.SQRT2 * v.po + v.pip / 2 <= fr, 'Corner pips must sit on the flat part of each face.'),
      ],
      related: ['plant-pot'],
    }),
  );
}

/* P28 ─ Plant Pot for Printing */
{
  const d = dims({
    bd: L(70, 'Base diameter'),
    td: L(100, 'Diameter at rim start'),
    rs: L(85, 'Rim start height'),
    rd: L(106, 'Rim diameter'),
    h: L(90, 'Overall height'),
    wall: L(2.4, 'Wall thickness', 'Six 0.4 mm extrusion lines'),
    dd: L(8, 'Center drain diameter'),
    hd: L(6, 'Drain hole diameter'),
    n: N(5, 'Drain holes on the circle'),
    pcd: L(40, 'Drain hole circle diameter'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'plant-pot',
      title: 'Plant Pot for Printing',
      module: 'foundations-review',
      type: 'part',
      independence: 'partial',
      difficulty: 4,
      minutes: 35,
      summary: 'Revolve, shell and pattern, then export for printing and save a version.',
      brief: 'A tapered pot with a rim, {{dim:wall}} walls and drainage. Then it leaves Onshape: an STL or 3MF export in the right units, and a named version so you can find this state again.',
      skills: { practices: ['revolve', 'shell', 'circular-pattern', 'onshape-workspace', 'verification'] },
      prerequisites: ['drink-coaster', 'pencil-cup', 'drawer-knob'],
      learningObjectives: ['Export a part for 3D printing with correct units.', 'Create a named version.', 'Use a hole face as a pattern axis.'],
      engineeringObjectives: ['Size walls as whole multiples of the printer line width.'],
      onshapeConcepts: ['Revolve', 'Shell', 'Circular pattern', 'Export (STL / 3MF)', 'Versions', 'Section view'],
      requirements: [
        'Revolved pot: Ø{{dim:bd}} base, Ø{{dim:td}} at {{dim:rs}}, rim Ø{{dim:rd}} to {{dim:h}}.',
        'Shelled {{dim:wall}}, open top.',
        'Ø{{dim:dd}} center drain plus {{dim:n}} × Ø{{dim:hd}} on a Ø{{dim:pcd}} circle.',
        'Exported in millimetres; a version named "V1 – first print".',
      ],
      dimensions: d.list,
      steps: steps(
        ['Shape', 'Revolve the half profile, shell {{dim:wall}} removing the top, cut the drains and pattern them.'],
        ['Release', 'Check the wall in a section view, export STL/3MF in millimetres, and create a version.'],
      ),
      hints: [
        'A part is not finished until it exists outside CAD in the right units.',
        'Revolve → Shell → holes → pattern → section check → export → version.',
        'Any cylindrical face can be a circular-pattern axis, including the center drain hole.',
        'Export: right-click the part → Export → STL (or 3MF), units Millimeter. Versions: the clock icon → Create version.',
      ],
      commonMistakes: mistakes(['Exporting in inches, so the print is 25.4× too small.', 'Set export units to millimetres.'], ['Drain holes cut Through all into the rim.', 'Use Up to next from the bottom.']),
      checklist: checklist(['Wall measured in a section view.', 'Exported in millimetres.'], ['Version "V1 – first print" created.']),
      evidence: [lengthEvidence('wall', 'Measured wall thickness', { expected: v.wall, absTol: 0.02 }, 'Measure the wall in a section view (mm).')],
      extensions: ['Design a matching saucer as a second part with 2 mm clearance under the pot.'],
      solution: 'Half profile (0,0) → base → taper to Ø{{dim:td}} at {{dim:rs}} → rim → top, revolved. Shell {{dim:wall}} with the top removed. Center drain plus one Ø{{dim:hd}} hole patterned {{dim:n}} times about the drain\'s axis. Export in mm and create a version.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [-v.bd / 2, 0, v.bd / 2, 0, v.td / 2, v.rs, v.rd / 2, v.rs, v.rd / 2, v.h, -v.rd / 2, v.h, -v.rd / 2, v.rs, -v.td / 2, v.rs], true],
              ['cl', 0, -4, 0, v.h + 4],
              ['dh', -v.bd / 2, 0, v.bd / 2, 0, -8, 'Ø{bd}'],
              ['dh', -v.rd / 2, v.h, v.rd / 2, v.h, v.h + 8, 'Ø{rd}'],
              ['dv', v.bd / 2, 0, v.rd / 2, v.h, v.rd / 2 + 16, '{h}'],
              ['dv', v.rd / 2, 0, v.rd / 2, v.rs, v.rd / 2 + 6, '{rs}'],
              ['ld', v.td / 2, v.rs, v.rd / 2 + 16, v.rs - 14, 'Ø{td} AT RIM START'],
              ['ld', -v.bd / 2 - 3, 40, -v.rd / 2 - 10, 40, 'WALL {wall}'],
            ],
          },
          {
            name: 'BOTTOM',
            items: [
              ['c', 0, 0, v.rd / 2],
              ['c', 0, 0, v.td / 2],
              ['c', 0, 0, v.bd / 2],
              ['c', 0, 0, v.dd / 2],
              ['c', 0, 0, v.pcd / 2, 'c'],
              ...range(v.n, (k) => ['c', (v.pcd / 2) * cosd(90 + (360 / v.n) * k), (v.pcd / 2) * sind(90 + (360 / v.n) * k), v.hd / 2] as DrawingItem),
              ['dd', 0, 0, v.dd / 2, 330, 'Ø{dd}'],
              ['dd', 0, v.pcd / 2, v.hd / 2, 60, '{n}X Ø{hd} THRU EQ SP'],
              ['dd', 0, 0, v.pcd / 2, 200, 'Ø{pcd}'],
            ],
          },
        ],
      },
      checks: [check(v.rd > v.td, 'Rim must stand proud of the body.'), check(v.pcd / 2 + v.hd / 2 < v.bd / 2 - v.wall - 3, 'Drain holes must stay inside the floor.')],
      related: ['repair-motor-plate-sketch'],
    }),
  );
}

/* P29 ─ Repair Job: Motor Plate Sketch */
{
  const d = dims({
    W: L(80, 'Plate width'),
    H: L(50, 'Plate height'),
    t: L(4, 'Thickness'),
    hole: L(5.5, 'Hole diameter'),
    hpx: L(60, 'Hole spacing X'),
    hpy: L(30, 'Hole spacing Y'),
    sl: L(30, 'Slot overall length'),
    sw: L(10, 'Slot width'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'repair-motor-plate-sketch',
      title: 'Repair Job: Motor Plate Sketch',
      module: 'foundations-review',
      type: 'debugging',
      independence: 'guided',
      difficulty: 4,
      minutes: 35,
      summary: 'Build a deliberately broken sketch, then diagnose and repair it.',
      brief:
        'Real CAD work means fixing sketches someone else (or past you) left in a mess. You will first reproduce a broken sketch: a gap, a conflicting dimension, floating holes and a redundant constraint. Then you repair it into a fully defined, intent-driven sketch.',
      skills: { introduces: ['debug-sketch'], practices: ['fully-constrained', 'symmetric', 'equal', 'slots-polygons'] },
      prerequisites: ['centered-slot-plate'],
      learningObjectives: ['Recognize a profile gap, an over-defined dimension and under-defined geometry.', 'Repair a sketch without deleting and redrawing it.'],
      engineeringObjectives: ['Replace position-by-eye with rules that express the plate\'s intent (symmetric hole pattern).'],
      onshapeConcepts: ['Sketch colours (blue / black / red)', 'Coincident', 'Equal', 'Symmetric', 'Dimension', 'Extrude'],
      requirements: [
        'Repaired plate {{dim:W}} × {{dim:H}} × {{dim:t}}, centered on the origin.',
        'Four Ø{{dim:hole}} holes on a {{dim:hpx}} × {{dim:hpy}} rectangle, symmetric about both axes.',
        'Central slot {{dim:sl}} long overall, {{dim:sw}} wide, horizontal.',
        'Fully defined with no Fix constraints.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Break it: gap', 'Sketch on Top. Draw the plate outline with four **lines** (not a rectangle), ending the last line about 0.5 mm short of the start point. Try to extrude it, and notice no region forms.'],
        ['Break it: conflict', 'Dimension the width {{dim:W}}, then also add two partial dimensions from the origin to each side (40 and 40). One turns red.'],
        ['Break it: floating holes', 'Draw four circles by eye, make them Equal, and also give two of them their own diameter dimensions. Draw the slot without positioning it.'],
        ['Diagnose', 'List every problem: where is the gap, which dimension conflicts with which, what can still move (drag the blue geometry), which constraint is redundant? {{skill:debug-sketch}}'],
        ['Repair', 'Close the gap with Coincident; delete the redundant dimensions; keep one hole diameter; make holes symmetric about construction axes with spacings {{dim:hpx}} × {{dim:hpy}}; center the slot and dimension it {{dim:sl}} × {{dim:sw}}. Extrude {{dim:t}}.'],
      ),
      hints: [
        'Sketch problems come in three kinds: can move (blue), conflicts (red), and does not close (no region).',
        'Fix gaps first (regions), then conflicts (red), then freedom (blue).',
        'Drag blue geometry to see its freedom; hover a red dimension to see what it conflicts with; zoom in on corners to find gaps.',
        'Coincident the open endpoints, delete one of the three width dimensions, remove the extra hole diameters, then add symmetry and spacing.',
      ],
      commonMistakes: mistakes(['Deleting the whole sketch and redrawing it.', 'The skill is repair: keep the geometry and fix the rules.'], ['Using Fix to silence blue geometry.', 'Add the missing symmetry and dimensions instead.']),
      checklist: checklist(['All four faults reproduced before repair.', 'Every fault identified in writing.', 'Repaired sketch fully defined without Fix.']),
      evidence: [volumeEvidence((v.W * v.H - 4 * circleArea(v.hole) - slotArea(v.sl - v.sw, v.sw)) * v.t, { help: 'Volume of the repaired, extruded plate (mm³).' })],
      extensions: ['Swap sketches with a friend (or open an old project of yours) and diagnose theirs using the same checklist.'],
      solution:
        'The gap is closed with a Coincident. The width is over-defined by three dimensions; keep the overall {{dim:W}}. Four equal holes need one diameter, not three. Symmetric constraints about construction axes plus the two spacings define the holes; the slot is centered with its length and width. The result is black with no Fix constraints.',
      drawing: {
        views: [
          {
            name: 'SKETCH (REPAIRED)',
            items: [
              ['r', -v.W / 2, -v.H / 2, v.W, v.H],
              ...([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sy]) => ['c', (sx * v.hpx) / 2, (sy * v.hpy) / 2, v.hole / 2] as DrawingItem),
              ['sl', -(v.sl - v.sw) / 2, 0, (v.sl - v.sw) / 2, 0, v.sw / 2],
              ['cl', -v.W / 2 - 4, 0, v.W / 2 + 4, 0],
              ['cl', 0, -v.H / 2 - 4, 0, v.H / 2 + 4],
              ['dh', -v.W / 2, -v.H / 2, v.W / 2, -v.H / 2, -v.H / 2 - 8, '{W}'],
              ['dv', v.W / 2, -v.H / 2, v.W / 2, v.H / 2, v.W / 2 + 8, '{H}'],
              ['dh', -v.hpx / 2, v.hpy / 2, v.hpx / 2, v.hpy / 2, v.H / 2 + 7, '{hpx}'],
              ['dv', -v.hpx / 2, -v.hpy / 2, -v.hpx / 2, v.hpy / 2, -v.W / 2 - 8, '{hpy}'],
              ['dh', -v.sl / 2, 0, v.sl / 2, 0, -12, '{sl}'],
              ['dd', v.hpx / 2, v.hpy / 2, v.hole / 2, 45, '4X Ø{hole}'],
              ['ld', 0, -v.sw / 2, 18, -v.H / 2 + 3, 'SLOT {sw} WIDE'],
            ],
          },
        ],
      },
      checks: [
        check(v.hpx / 2 + v.hole / 2 <= v.W / 2 - 3 && v.hpy / 2 + v.hole / 2 <= v.H / 2 - 3, 'Holes must stay 3 mm from edges.'),
        check(v.sl / 2 < v.hpx / 2 - v.hole / 2 - 3, 'Slot must clear the holes.'),
      ],
      related: ['desk-organizer'],
    }),
  );
}

/* P30 ─ Checkpoint: Desk Organizer (first independent project) */
{
  const d = dims({
    L: L(200, 'Length'),
    D: L(100, 'Depth'),
    H: L(80, 'Height'),
    cr: L(8, 'Vertical corner radius'),
    pen: L(22, 'Pen hole diameter'),
    penDepth: L(70, 'Pen hole depth'),
    penX0: L(15, 'First pen column from left edge'),
    penPX: L(25, 'Pen column pitch'),
    penY0: L(20, 'First pen row from front edge'),
    penPY: L(30, 'Pen row pitch'),
    pocket: L(78, 'Note pocket size (square)'),
    pocketDepth: L(40, 'Note pocket depth'),
    pocketX: L(56, 'Note pocket from left edge'),
    pocketY: L(11, 'Note pocket from front edge'),
    phoneW: L(14, 'Phone slot width'),
    phoneL: L(80, 'Phone slot length'),
    phoneDepth: L(50, 'Phone slot depth'),
    phoneX: L(148, 'Phone slot from left edge'),
    phoneY: L(10, 'Phone slot from front edge'),
    cardW: L(4, 'Card slot width'),
    cardL: L(70, 'Card slot length'),
    cardDepth: L(25, 'Card slot depth'),
    cardX: L(178, 'Card slot from left edge'),
    cardY: L(15, 'Card slot from front edge'),
    topR: L(2, 'Top edge fillet'),
  });
  const v = d.v;
  const penHoles = 6;
  const vol = (v.L * v.D - 4 * cornerLoss(v.cr)) * v.H - penHoles * circleArea(v.pen) * v.penDepth - v.pocket * v.pocket * v.pocketDepth - v.phoneW * v.phoneL * v.phoneDepth - v.cardW * v.cardL * v.cardDepth;
  const penCenters: [number, number][] = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) penCenters.push([v.penX0 + i * v.penPX, v.penY0 + j * v.penPY]);
  P.push(
    project({
      slug: 'desk-organizer',
      title: 'Checkpoint: Desk Organizer',
      module: 'foundations-review',
      type: 'part',
      independence: 'independent',
      difficulty: 5,
      minutes: 75,
      summary: 'Your first independent part: requirements in, a clean model out, no steps.',
      brief:
        'A desk organizer with pen holes, a sticky-note pocket, a phone slot and a card slot. There are no steps. Plan the feature order yourself, name your features, and verify the result.',
      skills: { applies: ['extrude-remove', 'linear-pattern', 'fillet', 'lines-rectangles', 'sketch-dimensions'], practices: ['design-intent', 'feature-tree', 'verification'] },
      prerequisites: ['tool-tray', 'aluminum-123-block', 'repair-motor-plate-sketch'],
      learningObjectives: ['Plan a feature order before modelling.', 'Choose between patterning and separate features.', 'Name features so the tree is readable.'],
      engineeringObjectives: ['Keep minimum wall thickness between pockets (at least 3 mm) and a solid floor under every cut.'],
      onshapeConcepts: ['Extrude', 'Extrude (Remove)', 'Linear pattern (two directions)', 'Fillet', 'Rename features', 'Mass properties'],
      requirements: [
        'Body {{dim:L}} × {{dim:D}} × {{dim:H}} with R{{dim:cr}} vertical corners.',
        'Six Ø{{dim:pen}} × {{dim:penDepth}} pen holes: 2 columns at {{dim:penX0}} + {{dim:penPX}} from the left, 3 rows at {{dim:penY0}} + {{dim:penPY}} from the front.',
        'Note pocket {{dim:pocket}} × {{dim:pocket}} × {{dim:pocketDepth}}, {{dim:pocketX}} from the left and {{dim:pocketY}} from the front.',
        'Phone slot {{dim:phoneW}} × {{dim:phoneL}} × {{dim:phoneDepth}} at ({{dim:phoneX}}, {{dim:phoneY}}); card slot {{dim:cardW}} × {{dim:cardL}} × {{dim:cardDepth}} at ({{dim:cardX}}, {{dim:cardY}}).',
        'R{{dim:topR}} fillet on the top outside edges, added last. Every feature renamed.',
      ],
      dimensions: d.list,
      constraints: ['No blind depth may break through the floor.', 'Walls between cuts at least 3 mm.'],
      steps: [],
      hints: [
        'Before touching Onshape, write the feature list you intend to build, in order.',
        'Body → corner rounds → pen holes (one hole + pattern) → pocket → slots → top fillets → verify.',
        'One two-direction Linear pattern covers all six pen holes; each other cut is its own named Extrude Remove.',
        'Positions are measured from the left and front edges; sketch all rectangles from the corner of the body so they reference the same datums.',
      ],
      commonMistakes: mistakes(['Filleting the top edges before cutting the pockets, then fighting failing fillets.', 'Top fillets go last.'], ['Pen holes cut Through all.', 'Blind {{dim:penDepth}} leaves a 10 mm floor.']),
      checklist: checklist(['Feature plan written before modelling.', 'Every feature renamed.', 'Walls between cuts ≥ 3 mm.'], ['Volume verified before the top fillets.']),
      evidence: [volumeEvidence(vol, { required: true, help: 'After all cuts and the R8 corners, before the R2 top fillets. Enter the volume in mm³.' })],
      extensions: ['Shell the organizer from the bottom (3 mm walls) to save most of the material while keeping every pocket closed at the bottom.'],
      solution:
        'A rounded {{dim:L}} × {{dim:D}} block extruded {{dim:H}}; one pen hole patterned 2 × 3; three rectangular Extrude Remove features for the pocket and slots, each dimensioned from the left and front edges; top fillets last. Walls: pen-to-pen 3 mm, pen-to-pocket 5 mm, pocket-to-phone 14 mm, phone-to-card 16 mm, card-to-end 18 mm.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', 0, 0, v.L, v.D, v.cr],
              ...penCenters.map(([x, y]) => ['c', x, y, v.pen / 2] as DrawingItem),
              ['r', v.pocketX, v.pocketY, v.pocket, v.pocket],
              ['r', v.phoneX, v.phoneY, v.phoneW, v.phoneL],
              ['r', v.cardX, v.cardY, v.cardW, v.cardL],
              ['dh', 0, 0, v.L, 0, -10, '{L}'],
              ['dv', v.L, 0, v.L, v.D, v.L + 10, '{D}'],
              ['dh', 0, v.D, v.penX0, v.penY0 + 2 * v.penPY, v.D + 8, '{penX0}'],
              ['dh', v.penX0, v.penY0 + 2 * v.penPY, v.penX0 + v.penPX, v.penY0 + 2 * v.penPY, v.D + 8, '{penPX}'],
              ['dv', 0, 0, v.penX0, v.penY0, -8, '{penY0}'],
              ['dv', v.penX0, v.penY0, v.penX0, v.penY0 + v.penPY, -16, '{penPY}'],
              ['dh', 0, v.D, v.pocketX, v.pocketY + v.pocket, v.D + 16, '{pocketX}'],
              ['dh', v.pocketX, v.pocketY + v.pocket / 2, v.pocketX + v.pocket, v.pocketY + v.pocket / 2, v.pocketY + v.pocket / 2, '{pocket}'],
              ['dh', 0, v.D, v.phoneX, v.phoneY + v.phoneL, v.D + 24, '{phoneX}'],
              ['dh', v.phoneX, v.phoneY + v.phoneL, v.phoneX + v.phoneW, v.phoneY + v.phoneL, v.D + 8, '{phoneW}'],
              ['dd', v.penX0, v.penY0 + 2 * v.penPY, v.pen / 2, 135, '6X Ø{pen}', 6],
              ['ld', v.cardX + v.cardW, v.cardY + v.cardL / 2, v.L + 18, v.D - 8, 'SLOT {cardW} X {cardL}, {cardDepth} DEEP'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', 0, 0, v.L, v.H],
              ['r', v.penX0 - v.pen / 2, v.H - v.penDepth, v.pen, v.penDepth, 'h'],
              ['r', v.penX0 + v.penPX - v.pen / 2, v.H - v.penDepth, v.pen, v.penDepth, 'h'],
              ['r', v.pocketX, v.H - v.pocketDepth, v.pocket, v.pocketDepth, 'h'],
              ['r', v.phoneX, v.H - v.phoneDepth, v.phoneW, v.phoneDepth, 'h'],
              ['r', v.cardX, v.H - v.cardDepth, v.cardW, v.cardDepth, 'h'],
              ['dv', v.L, 0, v.L, v.H, v.L + 10, '{H}'],
              ['dv', v.pocketX, v.H - v.pocketDepth, v.pocketX, v.H, v.pocketX - 6, '{pocketDepth}'],
              ['dv', v.penX0 - v.pen / 2, v.H - v.penDepth, v.penX0 - v.pen / 2, v.H, -8, '{penDepth}'],
            ],
          },
        ],
      },
      checks: [
        check(v.penPX - v.pen >= 3, 'Pen holes need 3 mm between columns.'),
        check(v.penPY - v.pen >= 3, 'Pen holes need 3 mm between rows.'),
        check(v.penX0 - v.pen / 2 >= 3, 'Pen holes need 3 mm to the left wall.'),
        check(v.pocketX - (v.penX0 + v.penPX + v.pen / 2) >= 3, 'Pocket needs 3 mm to the pen holes.'),
        check(v.phoneX - (v.pocketX + v.pocket) >= 3, 'Phone slot needs 3 mm to the pocket.'),
        check(v.cardX - (v.phoneX + v.phoneW) >= 3, 'Card slot needs 3 mm to the phone slot.'),
        check(v.L - (v.cardX + v.cardW) >= 3, 'Card slot needs 3 mm to the right wall.'),
        check(v.pocketY + v.pocket <= v.D - 3 && v.phoneY + v.phoneL <= v.D - 3 && v.cardY + v.cardL <= v.D - 3, 'Cuts need 3 mm to the back wall.'),
        check(Math.max(v.penDepth, v.pocketDepth, v.phoneDepth, v.cardDepth) <= v.H - 3, 'Every cut must leave a 3 mm floor.'),
      ],
      related: ['parametric-box'],
    }),
  );
}

export const level1b = P;
