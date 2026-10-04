/* LEVEL 1 · Modules 1.1 First Sketches and 1.2 Constraints and Intent */
import { A, L, check, checklist, dims, mistakes, project, steps, volumeEvidence } from '../define';
import { PI, circleArea, cornerLoss, cosd, deg, hexArea, polyArea, sind, slotArea, arcPts } from '../geometry';
import type { DrawingItem, ProjectSource } from '../types';

const P: ProjectSource[] = [];

/* P1 ─ Keychain Tag */
{
  const d = dims({
    len: L(50, 'Tag length'),
    wid: L(20, 'Tag width'),
    thk: L(3, 'Thickness'),
    hole: L(5, 'Ring hole diameter'),
    hx: L(6, 'Hole center from left end'),
    hy: L(10, 'Hole center from bottom edge'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'keychain-tag',
      title: 'Keychain Tag',
      module: 'first-sketches',
      type: 'part',
      independence: 'tutorial',
      difficulty: 1,
      minutes: 20,
      summary: 'Your first complete part: sketch, dimension, extrude, verify.',
      brief:
        'A flat tag with a hole for a key ring. The shape is trivial on purpose: the point is the loop you will repeat in every project, sketch → constrain → dimension → feature → verify.',
      skills: { introduces: ['onshape-workspace', 'navigation', 'sketch-planes', 'lines-rectangles', 'circles-arcs', 'sketch-dimensions', 'extrude', 'verification'] },
      prerequisites: [],
      learningObjectives: [
        'Create a document, set millimetre units and start a sketch on a default plane.',
        'Fully define a rectangle and a circle with dimensions.',
        'Extrude a region and leave a hole by not selecting the circle region.',
        'Verify a part with Mass properties.',
      ],
      engineeringObjectives: ['Locate a feature (the hole) from the part edges it relates to.'],
      onshapeConcepts: ['Document', 'Workspace units', 'Part Studio', 'Sketch', 'Corner rectangle', 'Center point circle', 'Dimension', 'Extrude', 'Mass properties'],
      requirements: [
        'Plate {{dim:len}} × {{dim:wid}}, {{dim:thk}} thick.',
        'One Ø{{dim:hole}} through-hole, {{dim:hx}} from the left end and centered on the width ({{dim:hy}} from the bottom edge).',
        'The sketch must be fully defined (all geometry black).',
      ],
      dimensions: d.list,
      constraints: ['Sketch anchored to the origin.', 'No Fix constraints.'],
      steps: steps(
        ['Create the document', 'Create a new document named "P-001 Keychain Tag". Open the Document menu (☰, top left) → **Workspace units** → Length: **Millimeter** → Save. {{skill:onshape-workspace}}'],
        ['Start a sketch', 'Click **Sketch** [[Shift+S]] and select the **Top** plane in the feature list. Press [[N]] to look straight at it. Right-drag rotates, scroll zooms, [[F]] fits. {{skill:navigation}}'],
        ['Draw the plate', 'Choose **Corner rectangle** [[G]]. Click exactly on the origin, then click up and to the right. Starting on the origin locks that corner. {{skill:lines-rectangles}}'],
        ['Dimension it', 'Choose **Dimension** [[D]]. Click the bottom edge, place the dimension, type **{{dim:len}}**. Click the right edge and type **{{dim:wid}}**. The lines turn black: fully defined. {{skill:sketch-dimensions}}'],
        ['Add the hole', 'Choose **Center point circle** [[C]] and draw a circle near the left end. Dimension it Ø**{{dim:hole}}** by clicking the circle.'],
        ['Locate the hole', 'With [[D]], click the circle center then the left edge → **{{dim:hx}}**. Click the center then the bottom edge → **{{dim:hy}}**. Everything is black. Click the green check.'],
        ['Extrude', 'Press [[Shift+E]] (Extrude). Click the area between the rectangle and the circle. Leave the circle region unselected so it becomes a hole. Depth **{{dim:thk}}**, then Enter. {{skill:extrude}}'],
        ['Verify', 'Rename the part "Keychain Tag" (right-click in the Parts list). Open **Mass properties** (bottom-right of the graphics area), select the part and enter the volume below. {{skill:verification}}'],
      ),
      hints: [
        'Every part in this course starts the same way: a sketch on a plane, made exact with dimensions, then turned into a solid by a feature.',
        'Draw the outline first, then the hole, then dimension everything relative to the origin and the plate edges.',
        'Extrude acts on regions. The circle inside the rectangle splits the sketch into two regions, and you only want the ring-shaped one.',
        'If the hole filled in, edit the Extrude and remove the circle region from "Faces and sketch regions". If lines are blue, the hole position is missing a dimension.',
      ],
      commonMistakes: mistakes(
        ['The circle region was selected, so the tag has no hole.', 'Edit the extrude and deselect the circle region.'],
        ['The rectangle does not start on the origin and stays blue.', 'Add a Coincident constraint (I) between the corner and the origin.'],
        ['Units left in inches, so the tag is 25.4× too big.', 'Document menu → Workspace units → Millimeter, then re-enter dimensions.'],
      ),
      checklist: checklist([
        'Document units are millimetres.',
        'Sketch is fully defined (all black).',
        'Hole goes all the way through.',
        'Part renamed "Keychain Tag".',
      ]),
      evidence: [volumeEvidence(v.len * v.wid * v.thk - circleArea(v.hole) * v.thk)],
      extensions: [
        'Add a second Ø{{dim:hole}} hole {{dim:hx}} from the right end, then change the thickness by double-clicking the Extrude in the feature list.',
      ],
      solution:
        'One sketch on Top: a corner rectangle from the origin ({{dim:len}} × {{dim:wid}}) and a Ø{{dim:hole}} circle located {{dim:hx}} from the left edge and {{dim:hy}} from the bottom. One Extrude of {{dim:thk}} selecting only the region between the two, so the circle region stays empty. The origin anchor plus two size dimensions fully define the rectangle; one diameter and two position dimensions define the circle.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.len, v.wid],
              ['c', v.hx, v.hy, v.hole / 2],
              ['cm', v.hx, v.hy, 4],
              ['dh', 0, 0, v.len, 0, -8, '{len}'],
              ['dv', v.len, 0, v.len, v.wid, v.len + 8, '{wid}'],
              ['dh', 0, v.wid, v.hx, v.hy, v.wid + 7, '{hx}'],
              ['dv', 0, 0, v.hx, v.hy, -8, '{hy}'],
              ['dd', v.hx, v.hy, v.hole / 2, 40, 'Ø{hole} THRU'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', 0, 0, v.len, v.thk],
              ['l', v.hx - v.hole / 2, 0, v.hx - v.hole / 2, v.thk, 'h'],
              ['l', v.hx + v.hole / 2, 0, v.hx + v.hole / 2, v.thk, 'h'],
              ['cl', v.hx, -2, v.hx, v.thk + 2],
              ['dv', v.len, 0, v.len, v.thk, v.len + 6, '{thk}'],
            ],
          },
        ],
      },
      checks: [
        check(v.hx - v.hole / 2 >= 2, 'Hole must leave at least 2 mm of material to the left end.'),
        check(Math.abs(v.hy - v.wid / 2) < 1e-9, 'Hole is specified as centered on the width.'),
      ],
      related: ['luggage-tag'],
    }),
  );
}

/* P2 ─ Luggage Tag */
{
  const d = dims({
    len: L(70, 'Tag length'),
    wid: L(40, 'Tag width'),
    thk: L(2.5, 'Thickness'),
    cr: L(6, 'Corner radius'),
    sw: L(5, 'Slot width'),
    sc: L(18, 'Slot length, center to center'),
    sx: L(9, 'Slot centerline from left end'),
    sy: L(11, 'Lower slot center from bottom edge'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'luggage-tag',
      title: 'Luggage Tag',
      module: 'first-sketches',
      type: 'part',
      independence: 'tutorial',
      difficulty: 1,
      minutes: 25,
      summary: 'Rounded corners in a sketch and a properly specified strap slot.',
      brief:
        'A thin tag with rounded corners and a slot for a strap. Slots are specified the way a machinist reads them: width plus center-to-center length. You will dimension it exactly that way.',
      skills: { introduces: ['slots-polygons', 'sketch-editing', 'equal'], practices: ['lines-rectangles', 'sketch-dimensions', 'extrude'] },
      prerequisites: ['keychain-tag'],
      learningObjectives: [
        'Round sketch corners with the sketch fillet.',
        'Use the Slot tool and constrain its orientation.',
        'Replace repeated dimensions with an Equal constraint.',
      ],
      engineeringObjectives: ['Dimension a slot by width and center-to-center length, as drawings specify it.'],
      onshapeConcepts: ['Corner rectangle', 'Sketch fillet', 'Slot', 'Equal', 'Vertical', 'Extrude'],
      requirements: [
        'Plate {{dim:len}} × {{dim:wid}} × {{dim:thk}} with R{{dim:cr}} corners.',
        'Vertical slot {{dim:sw}} wide, {{dim:sc}} center to center, centerline {{dim:sx}} from the left end, lower center {{dim:sy}} from the bottom.',
        'One radius dimension drives all four corners.',
      ],
      dimensions: d.list,
      constraints: ['Fully defined sketch.'],
      steps: steps(
        ['Outline', 'Sketch on **Top**. **Corner rectangle** [[G]] from the origin, dimension **{{dim:len}}** × **{{dim:wid}}**.'],
        ['Round the corners', 'Press [[Shift+F]] (inside a sketch this is the sketch fillet). Click each corner and type **{{dim:cr}}**. {{skill:sketch-editing}}'],
        ['One radius, four corners', 'If Onshape created four radius dimensions, delete three, select all four arcs and press [[E]] (Equal). One number now controls every corner. {{skill:equal}}'],
        ['Draw the slot', 'Pick **Slot** in the sketch toolbar. Click a first center, a second center straight above it, then move sideways and click to set the width. {{skill:slots-polygons}}'],
        ['Constrain the slot', 'Select the slot\'s dashed centerline and press [[V]]. Dimension the width **{{dim:sw}}** (click both long sides) and the center-to-center length **{{dim:sc}}** (click the two arc centers).'],
        ['Locate the slot', 'Dimension the centerline **{{dim:sx}}** from the left edge and the lower arc center **{{dim:sy}}** from the bottom edge. Close the sketch when all geometry is black.'],
        ['Extrude and verify', 'Extrude the outer region **{{dim:thk}}**. Check the volume with Mass properties.'],
      ),
      hints: [
        'Rounded corners and slots are both "lines plus tangent arcs". Onshape has tools that build them already constrained.',
        'Build the plate outline first, then the slot, then add the constraints that remove each remaining freedom.',
        'The sketch fillet lives in the sketch toolbar (Shift+F while sketching). The slot tool draws a dashed centerline you can make vertical.',
        'If the slot is still blue after its width and length are set, it still needs a vertical constraint on its centerline and two position dimensions.',
      ],
      commonMistakes: mistakes(
        ['Dimensioning the slot\'s overall length instead of center-to-center.', 'Delete that dimension and dimension between the two arc centers.'],
        ['Four separate corner radius dimensions.', 'Use one dimension plus Equal constraints.'],
      ),
      checklist: checklist(['Corners share one radius dimension.', 'Slot is vertical and dimensioned by width and center distance.', 'Sketch fully defined.']),
      evidence: [volumeEvidence((v.len * v.wid - 4 * cornerLoss(v.cr) - slotArea(v.sc, v.sw)) * v.thk)],
      extensions: ['Add a recessed label area 44 × 26 mm, 1 mm deep, 4 mm from the right end, using a sketch on the top face and Extrude Remove.'],
      solution:
        'A corner rectangle from the origin with four sketch fillets tied together by Equal gives the outline with three dimensions. The slot tool creates a constrained slot; a vertical constraint on its centerline, width, center distance and two position dimensions fully define it. One extrude of {{dim:thk}} on the outer region completes the part.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['rr', 0, 0, v.len, v.wid, v.cr],
              ['sl', v.sx, v.sy, v.sx, v.sy + v.sc, v.sw / 2],
              ['cl', v.sx, v.sy - 5, v.sx, v.sy + v.sc + 5],
              ['dh', 0, 0, v.len, 0, -8, '{len}'],
              ['dv', v.len, 0, v.len, v.wid, v.len + 8, '{wid}'],
              ['dr', v.len - v.cr, v.wid - v.cr, v.cr, 45, '4X R{cr}'],
              ['dv', v.sx, v.sy, v.sx, v.sy + v.sc, -12, '{sc}'],
              ['dv', 0, 0, v.sx, v.sy, -5, '{sy}'],
              ['dh', 0, v.wid, v.sx, v.sy + v.sc, v.wid + 8, '{sx}'],
              ['ld', v.sx + v.sw / 2, v.sy + v.sc / 2, 26, v.sy + v.sc / 2, 'SLOT {sw} WIDE'],
            ],
          },
          { name: 'FRONT', items: [['r', 0, 0, v.len, v.thk], ['dv', v.len, 0, v.len, v.thk, v.len + 6, '{thk}']] },
        ],
      },
      checks: [
        check(v.sy - v.sw / 2 >= 2, 'Slot must leave material below it.'),
        check(v.sy + v.sc + v.sw / 2 <= v.wid - 2, 'Slot must leave material above it.'),
        check(v.sx - v.sw / 2 >= 2, 'Slot must leave material to the left.'),
        check(2 * v.cr < v.wid, 'Corner radius must fit the plate.'),
      ],
      related: ['m10-flat-washer'],
    }),
  );
}

/* P3 ─ M10 Flat Washer (ISO 7089) */
{
  const d = dims({
    d1: L(10.5, 'Inner diameter d1', 'ISO 7089, M10'),
    d2: L(20, 'Outer diameter d2', 'ISO 7089, M10'),
    h: L(2, 'Thickness h', 'ISO 7089, M10'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'm10-flat-washer',
      title: 'M10 Flat Washer',
      module: 'first-sketches',
      type: 'part',
      independence: 'tutorial',
      difficulty: 1,
      minutes: 15,
      summary: 'Constraints move geometry into place; standards supply the numbers.',
      brief:
        'An ISO 7089 washer for an M10 bolt. You will draw one circle in the wrong place on purpose and let constraints fix it. That is the difference between drawing and constraining.',
      skills: { introduces: ['coincident', 'concentric-midpoint', 'fully-constrained'], practices: ['circles-arcs', 'sketch-dimensions', 'extrude'] },
      prerequisites: ['keychain-tag'],
      learningObjectives: [
        'Use Concentric and Coincident constraints to position geometry.',
        'Read sketch state from colour: blue, black and red.',
        'Take dimensions from a published standard.',
      ],
      engineeringObjectives: ['Use a standard (ISO 7089) as the source of truth for a purchased-style part.'],
      onshapeConcepts: ['Center point circle', 'Concentric', 'Coincident', 'Dimension', 'Extrude'],
      requirements: ['Inner Ø{{dim:d1}}, outer Ø{{dim:d2}}, thickness {{dim:h}}.', 'Both circles share one center on the origin.', 'Sketch fully defined.'],
      dimensions: d.list,
      steps: steps(
        ['Outer circle', 'Sketch on **Top**. **Circle** [[C]]: click the origin, click again to size it. Dimension **Ø{{dim:d2}}**.'],
        ['Inner circle in the wrong place', 'Draw a second, smaller circle somewhere away from the origin. It stays blue because it can move. {{skill:fully-constrained}}'],
        ['Concentric', 'Select both circles and press [[Shift+O]]. The small circle jumps to the shared center. Dimension it **Ø{{dim:d1}}**. {{skill:concentric-midpoint}}'],
        ['Coincident', 'Practice the other constraint: draw a throwaway circle anywhere, select its center and the origin, press [[I]]. Delete it afterwards. {{skill:coincident}}'],
        ['Extrude', 'Extrude the ring region **{{dim:h}}**. Rename the part "Washer M10 ISO 7089" and verify the volume.'],
      ),
      hints: [
        'Constraints are rules about relationships. "These circles share a center" is a rule, not a position.',
        'Size the outer circle first, then relate the inner circle to it instead of dimensioning its position.',
        'Concentric (Shift+O) needs two circles or a circle and a point selected together.',
        'If the inner circle is black but in the wrong place, you dimensioned its position instead of making it concentric. Delete those dimensions and add the constraint.',
      ],
      commonMistakes: mistakes(
        ['Positioning the inner circle with dimensions instead of a concentric constraint.', 'Delete the position dimensions; select both circles; Shift+O.'],
        ['Extruding the inner disc region too, so there is no hole.', 'Select only the ring region.'],
      ),
      checklist: checklist(['Circles concentric by constraint, not by dimensions.', 'All geometry black.', 'Part named after the standard it follows.']),
      evidence: [volumeEvidence((PI / 4) * (v.d2 ** 2 - v.d1 ** 2) * v.h)],
      extensions: ['Add an M6 washer (ISO 7089: 6.4 / 12 / 1.6) as a second part in the same Part Studio using the New operation.'],
      solution:
        'Two circles on Top: the outer one centered on the origin (coincident), the inner one made concentric with it, then two diameters. Three rules (coincident, concentric) and two dimensions fully define the sketch. Extrude the ring {{dim:h}}.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['c', 0, 0, v.d2 / 2],
              ['c', 0, 0, v.d1 / 2],
              ['cl', -v.d2 / 2 - 3, 0, v.d2 / 2 + 3, 0],
              ['cl', 0, -v.d2 / 2 - 3, 0, v.d2 / 2 + 3],
              ['dd', 0, 0, v.d2 / 2, 40, 'Ø{d2}'],
              ['dd', 0, 0, v.d1 / 2, 215, 'Ø{d1}'],
              ['cp', -v.d2 / 2 - 6, 0, v.d2 / 2 + 6, 0, 'A', 90],
            ],
          },
          {
            name: 'SECTION A-A',
            items: [
              ['hatch', [-v.d2 / 2, 0, -v.d1 / 2, 0, -v.d1 / 2, v.h, -v.d2 / 2, v.h]],
              ['hatch', [v.d1 / 2, 0, v.d2 / 2, 0, v.d2 / 2, v.h, v.d1 / 2, v.h]],
              ['l', -v.d1 / 2, 0, v.d1 / 2, 0],
              ['l', -v.d1 / 2, v.h, v.d1 / 2, v.h],
              ['cl', 0, -3, 0, v.h + 3],
              ['dv', v.d2 / 2, 0, v.d2 / 2, v.h, v.d2 / 2 + 6, '{h}'],
            ],
          },
        ],
      },
      checks: [check(v.d1 < v.d2, 'Inner diameter must be smaller than outer.'), check(v.d1 > 10, 'Clearance for an M10 bolt requires d1 > 10 mm.')],
      related: ['standoff-spacer', 'mending-plate'],
    }),
  );
}

/* P4 ─ Standoff Spacer */
{
  const d = dims({ od: L(10, 'Outer diameter'), id: L(5.3, 'Bore diameter', 'M5 clearance, ISO 273 medium'), len: L(25, 'Length') });
  const v = d.v;
  P.push(
    project({
      slug: 'standoff-spacer',
      title: 'Standoff Spacer',
      module: 'first-sketches',
      type: 'part',
      independence: 'tutorial',
      difficulty: 2,
      minutes: 20,
      summary: 'Sketching on faces, cutting with Extrude Remove, and choosing an end condition that survives edits.',
      brief:
        'A round spacer for M5 screws. The real lesson is the end condition: a hole made "Through all" still goes through after you make the spacer longer. A hole made with a typed depth does not.',
      skills: { introduces: ['extrude-remove', 'feature-tree'], practices: ['sketch-planes', 'concentric-midpoint', 'extrude'] },
      prerequisites: ['m10-flat-washer'],
      learningObjectives: [
        'Start a sketch on a face of an existing part.',
        'Cut material with the Remove operation and Through all.',
        'Edit an earlier feature and use the rollback bar.',
      ],
      engineeringObjectives: ['Pick the ISO clearance hole for a given screw size (M5 → 5.3 mm).'],
      onshapeConcepts: ['Sketch on face', 'Extrude (Remove)', 'Through all', 'Feature list', 'Rollback bar'],
      requirements: ['Cylinder Ø{{dim:od}} × {{dim:len}}.', 'Concentric Ø{{dim:id}} bore all the way through.', 'The bore must still go through if the length changes.'],
      dimensions: d.list,
      steps: steps(
        ['Body', 'Sketch on **Top**: circle **Ø{{dim:od}}** on the origin. Extrude **{{dim:len}}**.'],
        ['Sketch on the face', 'Start a sketch by clicking the **top face** of the cylinder itself. Press [[N]]. Any flat face can be a sketch plane.'],
        ['Bore', 'Draw a circle, dimension **Ø{{dim:id}}**, then select it and the outer circular edge and press [[Shift+O]].'],
        ['Cut through', 'Extrude with operation **Remove** and end type **Through all**. Check the preview goes into the part. {{skill:extrude-remove}}'],
        ['Test the intent', 'Double-click **Extrude 1** in the feature list and change {{dim:len}} → 40. The bore still goes through. Change it back. {{skill:feature-tree}}'],
        ['Roll back', 'Drag the rollback bar above the cut. The hole disappears. Drag it back to the bottom and verify the volume.'],
      ),
      hints: [
        'Features can build on the faces of earlier features. That is how most parts grow.',
        'Make the solid, then cut the bore from its end face, and think about what should happen if the solid gets longer.',
        'Extrude has a Remove operation and several end types. One of them means "all the way, whatever the size".',
        'Remove + Through all from a Ø{{dim:id}} circle concentric with the outer edge.',
      ],
      commonMistakes: mistakes(
        ['Using Blind depth for the bore, which breaks when the length changes.', 'Edit the cut and set the end type to Through all.'],
        ['Cut direction pointing away from the part, so nothing is removed.', 'Flip the direction arrow in the Extrude dialog.'],
      ),
      checklist: checklist(['Bore made with Remove + Through all.', 'Length edited to 40 mm and back without breaking the bore.', 'Bore is concentric by constraint.']),
      evidence: [volumeEvidence((PI / 4) * (v.od ** 2 - v.id ** 2) * v.len)],
      extensions: ['Make a 20 mm standoff for M3 screws (clearance Ø3.4) with a hexagonal body 6 mm across flats. Revisit it after P-008.'],
      solution:
        'Extrude a Ø{{dim:od}} circle {{dim:len}}, sketch on the end face, make a Ø{{dim:id}} circle concentric with the edge, and Extrude Remove with Through all. Through all captures the intent "hole through the whole part", so edits to the length never break it.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['r', -v.od / 2, 0, v.od, v.len],
              ['l', -v.id / 2, 0, -v.id / 2, v.len, 'h'],
              ['l', v.id / 2, 0, v.id / 2, v.len, 'h'],
              ['cl', 0, -3, 0, v.len + 3],
              ['dv', v.od / 2, 0, v.od / 2, v.len, v.od / 2 + 6, '{len}'],
              ['dh', -v.od / 2, v.len, v.od / 2, v.len, v.len + 6, 'Ø{od}'],
            ],
          },
          {
            name: 'TOP',
            items: [
              ['c', 0, 0, v.od / 2],
              ['c', 0, 0, v.id / 2],
              ['cl', -v.od / 2 - 2, 0, v.od / 2 + 2, 0],
              ['cl', 0, -v.od / 2 - 2, 0, v.od / 2 + 2],
              ['dd', 0, 0, v.id / 2, 225, 'Ø{id} THRU'],
            ],
          },
        ],
      },
      checks: [check((v.od - v.id) / 2 >= 1.5, 'Wall around the bore must be at least 1.5 mm.')],
      related: ['mending-plate'],
    }),
  );
}

/* P5 ─ Mending Plate */
{
  const d = dims({
    len: L(90, 'Plate length'),
    wid: L(20, 'Plate width'),
    thk: L(2, 'Thickness'),
    hole: L(4.5, 'Hole diameter'),
    pin: L(30, 'Inner hole spacing'),
    pout: L(70, 'Outer hole spacing'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'mending-plate',
      title: 'Mending Plate',
      module: 'first-sketches',
      type: 'part',
      independence: 'tutorial',
      difficulty: 2,
      minutes: 25,
      summary: 'Four identical, symmetric holes driven by three numbers.',
      brief:
        'A flat repair plate with four screw holes. Instead of positioning each hole, you will state the rules: the holes are equal, level with the centerline, and mirror each other. Then only three numbers remain.',
      skills: { introduces: ['construction-geometry', 'horizontal-vertical', 'symmetric'], practices: ['equal', 'fully-constrained', 'lines-rectangles'] },
      prerequisites: ['m10-flat-washer'],
      learningObjectives: [
        'Draw a center point rectangle on the origin.',
        'Use a construction line as a symmetry axis.',
        'Combine Equal, Horizontal and Symmetric to minimize dimensions.',
      ],
      engineeringObjectives: ['Express symmetry and equality as rules so the pattern survives resizing.'],
      onshapeConcepts: ['Center point rectangle', 'Construction', 'Equal', 'Horizontal', 'Symmetric', 'Extrude'],
      requirements: [
        'Plate {{dim:len}} × {{dim:wid}} × {{dim:thk}}, centered on the origin.',
        'Four Ø{{dim:hole}} holes on the long centerline: inner pair {{dim:pin}} apart, outer pair {{dim:pout}} apart, symmetric about the center.',
        'Exactly one diameter dimension for the four holes.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Centered plate', 'Sketch on **Top**. **Center point rectangle** [[R]]: click the origin, then a corner. Dimension **{{dim:len}}** × **{{dim:wid}}**.'],
        ['Symmetry axis', 'Press [[Q]] (construction), draw a vertical line through the origin from edge to edge, press [[Q]] again. {{skill:construction-geometry}}'],
        ['Holes', 'Draw four circles roughly along the middle. Select all four and press [[E]]. Dimension one **Ø{{dim:hole}}**.'],
        ['Level them', 'Select a circle center and the origin and press [[H]]. Repeat for each circle. {{skill:horizontal-vertical}}'],
        ['Mirror them', 'Select the two inner centers, then the construction line, press [[Shift+Q]]. Do the same for the outer pair. {{skill:symmetric}}'],
        ['Space them', 'Dimension the inner centers **{{dim:pin}}** apart and the outer centers **{{dim:pout}}** apart. All black? Extrude **{{dim:thk}}** and verify.'],
      ),
      hints: [
        'The holes are identical, level, and mirror images. Those are three rules, not twelve coordinates.',
        'Centering the plate on the origin gives you free symmetry references.',
        'Equal (E), Horizontal (H) and Symmetric (Shift+Q) need a construction line to be symmetric about.',
        'Four equal circles + H to the origin + two symmetric pairs about a vertical construction line + two spacing dimensions + one diameter = fully defined.',
      ],
      commonMistakes: mistakes(
        ['Dimensioning each hole from the plate edge.', 'Delete those dimensions and use symmetry plus spacing.'],
        ['Symmetric selected in the wrong order, with the line not last.', 'Select the two points first, then the line.'],
      ),
      checklist: checklist(['One diameter dimension controls all four holes.', 'Holes are symmetric about a construction line.', 'Change Ø4.5 → Ø5.5 and all four update.']),
      evidence: [volumeEvidence((v.len * v.wid - 4 * circleArea(v.hole)) * v.thk)],
      extensions: ['Make a T-shaped version with a third arm down from the center using the same constraint strategy.'],
      solution:
        'A center point rectangle on the origin, a vertical construction line, four equal circles leveled to the origin with Horizontal, and two symmetric pairs about the construction line. Dimensions: plate size, one diameter, and the two spacings. Extrude {{dim:thk}}.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', -v.len / 2, -v.wid / 2, v.len, v.wid],
              ...[-v.pout / 2, -v.pin / 2, v.pin / 2, v.pout / 2].map((x) => ['c', x, 0, v.hole / 2] as ['c', number, number, number]),
              ['cl', -v.len / 2 - 4, 0, v.len / 2 + 4, 0],
              ['cl', 0, -v.wid / 2 - 4, 0, v.wid / 2 + 4],
              ['dh', -v.len / 2, -v.wid / 2, v.len / 2, -v.wid / 2, -v.wid / 2 - 10, '{len}'],
              ['dv', v.len / 2, -v.wid / 2, v.len / 2, v.wid / 2, v.len / 2 + 8, '{wid}'],
              ['dh', -v.pin / 2, 0, v.pin / 2, 0, v.wid / 2 + 6, '{pin}'],
              ['dh', -v.pout / 2, 0, v.pout / 2, 0, v.wid / 2 + 13, '{pout}'],
              ['dd', v.pout / 2, 0, v.hole / 2, 330, '4X Ø{hole} THRU'],
            ],
          },
          { name: 'FRONT', items: [['r', -v.len / 2, 0, v.len, v.thk], ['dv', v.len / 2, 0, v.len / 2, v.thk, v.len / 2 + 6, '{thk}']] },
        ],
      },
      checks: [
        check(v.pout / 2 + v.hole / 2 + 2 <= v.len / 2, 'Outer holes must leave 2 mm to the plate ends.'),
        check((v.pout - v.pin) / 2 - v.hole >= 3, 'Adjacent holes need at least 3 mm between them.'),
        check(v.hole < v.wid - 6, 'Holes must leave material either side on the width.'),
      ],
      related: ['door-wedge'],
    }),
  );
}

/* P6 ─ Door Wedge */
{
  const len = 120,
    tall = 25,
    tip = 3;
  const d = dims({
    len: L(len, 'Length'),
    tall: L(tall, 'Back height'),
    tip: L(tip, 'Tip height'),
    wid: L(40, 'Width'),
    ch: L(3, 'Back edge chamfer'),
    slope: A(deg(Math.atan((tall - tip) / len)), 'Top face angle', 'Reference: follows from length and heights. Do not dimension it.'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'door-wedge',
      title: 'Door Wedge',
      module: 'first-sketches',
      type: 'part',
      independence: 'tutorial',
      difficulty: 2,
      minutes: 20,
      summary: 'Profile sketches on the Front plane, symmetric extrudes, and what "over-defined" really means.',
      brief:
        'A tapered door stop. You will deliberately add a dimension the sketch does not need, see it turn red, and learn why every dimension must add new information.',
      skills: { introduces: ['chamfer'], practices: ['lines-rectangles', 'fully-constrained', 'sketch-planes', 'extrude'] },
      prerequisites: ['standoff-spacer', 'mending-plate'],
      learningObjectives: [
        'Sketch a side profile on the Front plane.',
        'Recognize an over-defined sketch and remove the redundant dimension.',
        'Add chamfers to edges.',
      ],
      engineeringObjectives: ['Distinguish driving dimensions from reference values that geometry already determines.'],
      onshapeConcepts: ['Line', 'Dimension', 'Over-defined sketch', 'Extrude (Symmetric)', 'Chamfer', 'Search tools (Alt+C)'],
      requirements: [
        'Profile: length {{dim:len}}, back height {{dim:tall}}, tip height {{dim:tip}}.',
        'Width {{dim:wid}}, centered on the Front plane.',
        '{{dim:ch}} × 45° chamfers on the two vertical back edges.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Profile', 'Sketch on **Front**. **Line** [[L]]: origin → ({{dim:len}}, 0) → up to the back height → back to the tip → close at the origin.'],
        ['Dimension', 'Dimension **{{dim:len}}**, **{{dim:tall}}** and **{{dim:tip}}**. Everything turns black.'],
        ['Over-define it on purpose', 'Add an angle dimension between the top and bottom lines. It turns **red**: the angle is already decided by the other three numbers. Undo with Ctrl+Z. {{skill:fully-constrained}}'],
        ['Extrude symmetric', 'Extrude with end type **Symmetric**, **{{dim:wid}}**. The part is now centered on the Front plane.'],
        ['Chamfer', 'Press **Alt+C**, type "Chamfer", Enter. Select the two vertical edges of the tall back face, equal distance **{{dim:ch}}**. {{skill:chamfer}}'],
        ['Verify', 'Check the volume.'],
      ),
      hints: [
        'A triangle-like profile has only so many independent sizes. Every extra number must agree with the rest, or it conflicts.',
        'Sketch the side view on the plane that faces you from the front, then give it width.',
        'Symmetric extrude grows equally both sides of the sketch plane. Chamfer has no default shortcut, so use Alt+C to find it.',
        'Length {{dim:len}}, heights {{dim:tall}} and {{dim:tip}}. The top angle ({{dim:slope}}) is a result, not an input.',
      ],
      commonMistakes: mistakes(
        ['Keeping a red (over-defined) dimension and deleting a real one instead.', 'Delete the redundant angle; keep the three driving sizes.'],
        ['Sketching the profile on Top, so the wedge lies on its side.', 'Recreate the sketch on the Front plane.'],
      ),
      checklist: checklist(['Profile sketch has exactly three driving dimensions.', 'Extrude is symmetric about Front.', 'Both back vertical edges chamfered.']),
      evidence: [volumeEvidence(((v.len * (v.tall + v.tip)) / 2) * v.wid - 2 * ((v.ch * v.ch) / 2) * v.tall)],
      extensions: ['Add anti-slip grooves: one 2 × 1 mm groove across the underside, then a linear pattern of 10 (after P-021).'],
      solution:
        'Four lines on Front with three dimensions fully define the wedge; the top angle ({{dim:slope}}) is determined and must not be dimensioned. Extrude symmetric {{dim:wid}}, then chamfer the two vertical back edges {{dim:ch}} (equal distance).',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [0, 0, v.len, 0, v.len, v.tall, 0, v.tip], true],
              ['l', 0, v.tip, 45, v.tip, 'c'],
              ['dh', 0, 0, v.len, 0, -8, '{len}'],
              ['dv', v.len, 0, v.len, v.tall, v.len + 8, '{tall}'],
              ['dv', 0, 0, 0, v.tip, -8, '{tip}'],
              ['da', 0, v.tip, 40, 0, v.slope, '({slope})'],
            ],
          },
          {
            name: 'TOP',
            items: [
              ['p', [0, -v.wid / 2, v.len - v.ch, -v.wid / 2, v.len, -v.wid / 2 + v.ch, v.len, v.wid / 2 - v.ch, v.len - v.ch, v.wid / 2, 0, v.wid / 2], true],
              ['dv', 0, -v.wid / 2, 0, v.wid / 2, -8, '{wid}'],
              ['ld', v.len - v.ch / 2, v.wid / 2 - v.ch / 2, v.len + 10, v.wid / 2 + 8, '2X {ch} X 45°'],
            ],
          },
        ],
      },
      checks: [check(v.ch < v.wid / 2, 'Chamfers must fit the width.'), check(v.tip > 0 && v.tip < v.tall, 'Tip must be lower than the back.')],
      related: ['l-bracket'],
    }),
  );
}

/* P7 ─ L-Bracket */
{
  const d = dims({
    base: L(50, 'Horizontal leg length'),
    height: L(40, 'Vertical leg height'),
    t: L(4, 'Material thickness'),
    w: L(30, 'Bracket width'),
    fr: L(4, 'Inside fillet radius'),
    hole: L(5.5, 'Hole diameter', 'M5 clearance'),
    h1x: L(32, 'Hole in horizontal leg, from back face'),
    h2y: L(26, 'Hole in vertical leg, from bottom'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'l-bracket',
      title: 'L-Bracket',
      module: 'constraints-and-intent',
      type: 'part',
      independence: 'tutorial',
      difficulty: 2,
      minutes: 30,
      summary: 'Line-tool profiles, symmetric extrudes and your first 3D fillet.',
      brief:
        'A bent-plate bracket with one hole in each leg. Sketch the side profile once, extrude it symmetrically so the part is centered, then round the inside corner with a real Fillet feature.',
      skills: { introduces: ['fillet'], practices: ['lines-rectangles', 'horizontal-vertical', 'equal', 'extrude', 'extrude-remove', 'sketch-planes'] },
      prerequisites: ['door-wedge'],
      learningObjectives: [
        'Draw a multi-segment profile with the Line tool using H/V inference.',
        'Use one Equal constraint for both leg thicknesses.',
        'Add a 3D Fillet feature and holes on two different faces.',
      ],
      engineeringObjectives: ['Keep a bracket symmetric about a default plane so it is mirror-ready.'],
      onshapeConcepts: ['Line', 'Horizontal', 'Vertical', 'Equal', 'Extrude (Symmetric)', 'Fillet', 'Extrude (Remove, Through all)'],
      requirements: [
        'Legs {{dim:base}} and {{dim:height}} long, {{dim:t}} thick, {{dim:w}} wide, centered on the Front plane.',
        'R{{dim:fr}} fillet on the inside corner.',
        'Ø{{dim:hole}} hole in each leg, centered on the width: {{dim:h1x}} from the back face and {{dim:h2y}} from the bottom.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Profile', 'Sketch on **Front**. **Line** [[L]] from the origin: right {{dim:base}}, up {{dim:t}}, left to the inside corner, up to {{dim:height}}, left {{dim:t}}, down to the origin. Watch for the H and V icons.'],
        ['Constrain', 'Fix any line that is not black-straight with [[H]] or [[V]]. Select the two thickness lines and press [[E]]. Dimension {{dim:base}}, {{dim:height}} and one thickness {{dim:t}}.'],
        ['Extrude', 'Extrude **Symmetric** **{{dim:w}}**.'],
        ['Fillet', 'Press [[Shift+F]] (outside a sketch this is the 3D Fillet), click the inside corner edge, radius **{{dim:fr}}**. {{skill:fillet}}'],
        ['Hole 1', 'Sketch on the top face of the horizontal leg: circle Ø**{{dim:hole}}**, **{{dim:h1x}}** from the outer back face, centered on the width. Extrude **Remove → Through all**.'],
        ['Hole 2', 'Sketch on the outer face of the vertical leg: circle Ø**{{dim:hole}}**, **{{dim:h2y}}** from the bottom, centered. Remove → Through all. Verify the volume.'],
      ),
      hints: [
        'Sheet-like parts with a constant cross-section are one profile sketch and one extrude.',
        'Draw the side view, not the top view. Put the width into the extrude.',
        'Symmetric end type centers the extrude on the sketch plane; the Fillet feature needs only an edge and a radius.',
        'Profile on Front, Equal on the two thickness lines, Symmetric extrude {{dim:w}}, Fillet R{{dim:fr}}, then two sketch-on-face holes with Through all.',
      ],
      commonMistakes: mistakes(
        ['Dimensioning each leg thickness separately.', 'Make them Equal and dimension one.'],
        ['Rounding the corner in the sketch instead of with a Fillet feature.', 'Use the Fillet feature after the extrude. It is easier to change and keeps the sketch simple.'],
      ),
      checklist: checklist(['Part is centered on the Front plane.', 'Fillet is a separate feature.', 'Both holes go through.']),
      evidence: [volumeEvidence((v.base * v.t + (v.height - v.t) * v.t + cornerLoss(v.fr)) * v.w - 2 * circleArea(v.hole) * v.t)],
      extensions: ['Add a triangular gusset between the legs (12 mm legs, 4 mm thick, centered). You will learn the Rib feature for this in P-037.'],
      solution:
        'One Line-tool profile on Front with Equal thicknesses and three dimensions; a symmetric extrude of {{dim:w}}; a Fillet feature of R{{dim:fr}} on the inside edge; two holes sketched on the leg faces and cut Through all.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', [v.t + v.fr, v.t, v.base, v.t, v.base, 0, 0, 0, 0, v.height, v.t, v.height, v.t, v.t + v.fr], false],
              ['a', v.t + v.fr, v.t + v.fr, v.fr, 180, 270],
              ['dh', 0, 0, v.base, 0, -8, '{base}'],
              ['dv', 0, 0, 0, v.height, -8, '{height}'],
              ['dv', v.base, 0, v.base, v.t, v.base + 6, '{t}'],
              // leader from inside the L, so the label sits in the open corner clear of the 40 and 50 dimensions
              ['ld', v.t + v.fr - v.fr * Math.SQRT1_2, v.t + v.fr - v.fr * Math.SQRT1_2, v.t + v.fr + 9, v.t + v.fr + 9, 'R{fr}'],
              ['l', v.h1x - v.hole / 2, 0, v.h1x - v.hole / 2, v.t, 'h'],
              ['l', v.h1x + v.hole / 2, 0, v.h1x + v.hole / 2, v.t, 'h'],
              ['cl', v.h1x, -2, v.h1x, v.t + 2],
              ['l', 0, v.h2y - v.hole / 2, v.t, v.h2y - v.hole / 2, 'h'],
              ['l', 0, v.h2y + v.hole / 2, v.t, v.h2y + v.hole / 2, 'h'],
              ['cl', -2, v.h2y, v.t + 2, v.h2y],
            ],
          },
          {
            name: 'TOP',
            items: [
              ['r', 0, 0, v.base, v.w],
              ['l', v.t, 0, v.t, v.w],
              ['c', v.h1x, v.w / 2, v.hole / 2],
              ['cm', v.h1x, v.w / 2, 4],
              ['dh', 0, 0, v.h1x, v.w / 2, -8, '{h1x}'],
              ['dv', v.base, 0, v.base, v.w, v.base + 6, '{w}'],
              ['dd', v.h1x, v.w / 2, v.hole / 2, 120, 'Ø{hole} THRU', 16],
            ],
          },
          {
            name: 'LEFT',
            items: [
              ['r', 0, 0, v.w, v.height],
              ['c', v.w / 2, v.h2y, v.hole / 2],
              ['cm', v.w / 2, v.h2y, 4],
              ['dv', 0, 0, v.w / 2, v.h2y, -8, '{h2y}'],
              ['dd', v.w / 2, v.h2y, v.hole / 2, 40, 'Ø{hole} THRU', 12],
            ],
          },
        ],
      },
      checks: [
        check(v.h1x + v.hole / 2 <= v.base - 3, 'Hole 1 must leave 3 mm to the leg end.'),
        check(v.h1x - v.hole / 2 >= v.t + v.fr + 1, 'Hole 1 must clear the inside fillet.'),
        check(v.h2y - v.hole / 2 >= v.t + v.fr + 1, 'Hole 2 must clear the inside fillet.'),
        check(v.h2y + v.hole / 2 <= v.height - 3, 'Hole 2 must leave 3 mm to the top.'),
      ],
      related: ['hex-nut-blank', 'wall-hook'],
    }),
  );
}

/* P8 ─ M10 Hex Nut Blank */
{
  const af = 16;
  const d = dims({
    af: L(af, 'Across flats', 'ISO 4032 M10'),
    ac: L(af / cosd(30), 'Across corners', 'Reference: across flats ÷ cos 30°'),
    m: L(8.4, 'Thickness', 'ISO 4032 M10 maximum'),
    bore: L(8.5, 'Tap drill diameter', 'For M10 × 1.5'),
    ch: L(1, 'Bore chamfer'),
  });
  const v = d.v;
  const R = v.ac / 2;
  P.push(
    project({
      slug: 'hex-nut-blank',
      title: 'M10 Hex Nut Blank',
      module: 'constraints-and-intent',
      type: 'part',
      independence: 'tutorial',
      difficulty: 2,
      minutes: 20,
      summary: 'Polygons, across-flats versus across-corners, and tap drill sizes.',
      brief:
        'The blank of an ISO 4032 M10 nut before threading. Standards give across-flats, so you will build the hexagon around a construction circle equal to that size. The thread itself comes in P-041.',
      skills: { practices: ['slots-polygons', 'chamfer', 'construction-geometry', 'horizontal-vertical', 'extrude'] },
      prerequisites: ['door-wedge'],
      learningObjectives: ['Create a circumscribed polygon and lock its rotation.', 'Tell driving dimensions from reference dimensions.', 'Chamfer hole edges.'],
      engineeringObjectives: ['Use the tap drill diameter (not the nominal size) for a hole that will be threaded.'],
      onshapeConcepts: ['Circumscribed polygon', 'Horizontal', 'Extrude', 'Chamfer'],
      requirements: ['Hexagon {{dim:af}} across flats, {{dim:m}} thick.', 'Ø{{dim:bore}} bore through the center.', '{{dim:ch}} chamfer on both bore edges.'],
      dimensions: d.list,
      steps: steps(
        ['Hexagon', 'Sketch on **Top**. From the polygon drop-down choose **Circumscribed polygon**. Click the origin, drag, click. Set 6 sides if it is not already.'],
        ['Size and lock it', 'Dimension the dashed circle **Ø{{dim:af}}**. Because the flats touch the circle, that is the across-flats size. Select one flat edge and press [[H]].'],
        ['Bore', 'Circle **Ø{{dim:bore}}** on the origin.'],
        ['Extrude', 'Extrude **{{dim:m}}**. Check the volume now.'],
        ['Chamfer', 'Chamfer both bore edges **{{dim:ch}}**, equal distance.'],
      ),
      hints: [
        'Nuts are specified across the flats because that is what the wrench fits.',
        'A polygon built around a circle is easiest to size with the circle.',
        'Circumscribed means the flats touch the construction circle, so the circle diameter equals across flats.',
        'Ø{{dim:af}} construction circle, one flat horizontal, Ø{{dim:bore}} bore, extrude {{dim:m}}. Across corners ({{dim:ac}}) is a result, not a dimension.',
      ],
      commonMistakes: mistakes(
        ['Using an inscribed polygon, which makes the circle the across-corners size.', 'Switch to circumscribed, or re-dimension.'],
        ['Hexagon free to rotate (blue).', 'Constrain one flat horizontal.'],
        ['Bore at nominal Ø10.', 'A threaded hole starts from the tap drill, Ø8.5 for M10 × 1.5.'],
      ),
      checklist: checklist(['Across flats is the driving dimension.', 'Hexagon rotation locked.', 'Both bore edges chamfered.']),
      evidence: [volumeEvidence((hexArea(v.af) - circleArea(v.bore)) * v.m, { help: 'Check right after the Extrude, before chamfers. Enter the volume in mm³.' })],
      extensions: ['Real nuts have a 30° chamfer on the outer corners. After P-014, add it with a Revolve Remove of a small triangle.'],
      solution:
        'Circumscribed hexagon on a Ø{{dim:af}} construction circle, rotation locked by a horizontal flat, Ø{{dim:bore}} bore, extrude {{dim:m}}, then {{dim:ch}} chamfers on both bore edges. Across corners ({{dim:ac}}) is never dimensioned; it follows from across flats.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['ng', 6, 0, 0, R, 0],
              ['c', 0, 0, v.bore / 2],
              ['cm', 0, 0, 12],
              ['dv', -R / 2, -v.af / 2, -R / 2, v.af / 2, -R - 6, '{af} A/F'],
              ['dh', -R, 0, R, 0, -v.af / 2 - 7, '({ac})'],
              ['dd', 0, 0, v.bore / 2, 45, 'Ø{bore} THRU'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', -R, 0, 2 * R, v.m],
              ['l', -R / 2, 0, -R / 2, v.m],
              ['l', R / 2, 0, R / 2, v.m],
              ['l', -v.bore / 2, 0, -v.bore / 2, v.m, 'h'],
              ['l', v.bore / 2, 0, v.bore / 2, v.m, 'h'],
              ['cl', 0, -2, 0, v.m + 2],
              ['dv', R, 0, R, v.m, R + 6, '{m}'],
            ],
          },
        ],
      },
      checks: [check((v.af - v.bore) / 2 > 3, 'Wall between bore and flats must exceed 3 mm.'), check(v.ch < (v.af - v.bore) / 2, 'Chamfer must fit the wall.')],
      related: ['bottle-opener'],
    }),
  );
}

/* P9 ─ Flat Bottle Opener */
{
  const d = dims({
    hr: L(20, 'Head radius'),
    tr: L(9, 'Tail radius'),
    ctr: L(100, 'Head to tail center distance'),
    thk: L(4, 'Thickness'),
    eh: L(30, 'Opening height (ellipse)'),
    ew: L(22, 'Opening width (ellipse)'),
    eo: L(2, 'Opening offset from head center'),
    hang: L(6, 'Hanging hole diameter'),
  });
  const v = d.v;
  const al = Math.asin((v.hr - v.tr) / v.ctr);
  const ad = deg(al);
  const Lt = Math.sqrt(v.ctr ** 2 - (v.hr - v.tr) ** 2);
  const T1 = [v.hr * Math.sin(al), v.hr * Math.cos(al)] as const;
  const T2 = [v.ctr + v.tr * Math.sin(al), v.tr * Math.cos(al)] as const;
  const hull = 0.5 * v.hr ** 2 * (PI + 2 * al) + 0.5 * v.tr ** 2 * (PI - 2 * al) + (v.hr + v.tr) * Lt;
  const topWall = Math.sqrt(v.hr ** 2 - v.eo ** 2) - v.eh / 2;
  P.push(
    project({
      slug: 'bottle-opener',
      title: 'Flat Bottle Opener',
      module: 'constraints-and-intent',
      type: 'part',
      independence: 'tutorial',
      difficulty: 3,
      minutes: 30,
      summary: 'Lines tangent to two circles, trimming, and ellipses.',
      brief:
        'A flat opener: a round head joined to a smaller tail by two tangent lines. Tangent lines between circles are one of the most common outlines in mechanical design (wrenches, levers, links), so learn them here.',
      skills: { introduces: ['tangent'], practices: ['sketch-editing', 'circles-arcs', 'slots-polygons', 'horizontal-vertical', 'extrude'] },
      prerequisites: ['mending-plate'],
      learningObjectives: ['Constrain lines tangent to circles.', 'Trim internal arcs into a single outline.', 'Draw and constrain an ellipse.'],
      engineeringObjectives: ['Keep minimum wall thickness around openings in a flat part.'],
      onshapeConcepts: ['Circle', 'Line', 'Tangent', 'Trim', 'Extend', 'Ellipse', 'Extrude'],
      requirements: [
        'Head R{{dim:hr}} and tail R{{dim:tr}}, {{dim:ctr}} apart on a horizontal line, joined by tangent lines.',
        'Elliptical opening {{dim:ew}} wide × {{dim:eh}} tall, centered {{dim:eo}} toward the outside of the head.',
        'Ø{{dim:hang}} hanging hole concentric with the tail. Thickness {{dim:thk}}.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Two circles', 'Sketch on **Top**: circle R**{{dim:hr}}** on the origin, circle R**{{dim:tr}}** level with it ([[H]] between centers), **{{dim:ctr}}** apart.'],
        ['Two lines', '**Line** [[L]]: one line above and one below, from circle to circle, roughly tangent.'],
        ['Tangent', 'Select a line and the big circle, press [[T]]; then the line and the small circle, [[T]]. Repeat for the second line. {{skill:tangent}}'],
        ['Trim', 'Press [[M]] and drag across the inner arcs of both circles so one smooth outline remains. Trimmed too much? **Extend** [[X]] it back.'],
        ['Opening', '**Ellipse**: center {{dim:eo}} left of the origin (level with it), radii {{dim:eh}}/2 vertical and {{dim:ew}}/2. Select one ellipse axis and press [[V]].'],
        ['Hang hole and extrude', 'Circle Ø**{{dim:hang}}** concentric with the tail arc. Extrude **{{dim:thk}}** and verify before any edge rounding.'],
      ),
      hints: [
        'The outline is two circles and two lines that touch them smoothly, then trimmed.',
        'Draw full circles first, add the lines, constrain tangency, and only then trim.',
        'Tangent (T) needs the line and one circle selected; do it four times. Trim (M) removes the arc portions between tangent points.',
        'If tangency flips the line across a circle, undo, drag the line near the correct side, and apply T again.',
      ],
      commonMistakes: mistakes(
        ['Trimming before constraining tangency, which leaves no circles to be tangent to.', 'Constrain first, trim last.'],
        ['Ellipse left free to rotate.', 'Constrain one axis vertical.'],
      ),
      checklist: checklist(['Outline is one closed loop with no kinks.', 'Ellipse axes constrained.', `Minimum wall around the opening ≥ 4 mm.`]),
      evidence: [volumeEvidence((hull - PI * (v.ew / 2) * (v.eh / 2) - circleArea(v.hang)) * v.thk, { help: 'Check before adding any edge fillets. Enter the volume in mm³.' })],
      extensions: ['Replace one straight edge with a Spline for a finger curve, keeping both ends tangent to the circles.'],
      solution:
        'Two circles on a horizontal line {{dim:ctr}} apart, two lines tangent to both, trimmed to one outline. An ellipse offset {{dim:eo}} from the head center with a vertical axis, and a Ø{{dim:hang}} hole concentric with the tail. Extrude {{dim:thk}}.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['a', 0, 0, v.hr, 90 - ad, 270 + ad],
              ['a', v.ctr, 0, v.tr, -90 + ad, 90 - ad],
              ['l', T1[0], T1[1], T2[0], T2[1]],
              ['l', T1[0], -T1[1], T2[0], -T2[1]],
              ['el', -v.eo, 0, v.ew / 2, v.eh / 2],
              ['c', v.ctr, 0, v.hang / 2],
              ['cl', -v.hr - 4, 0, v.ctr + v.tr + 4, 0],
              ['cl', v.ctr, -v.tr - 3, v.ctr, v.tr + 3],
              ['cl', 0, -v.hr - 3, 0, v.hr + 3],
              ['dh', 0, 0, v.ctr, 0, -v.hr - 8, '{ctr}'],
              ['dr', 0, 0, v.hr, 135, 'R{hr}'],
              ['dr', v.ctr, 0, v.tr, 60, 'R{tr}'],
              ['dd', v.ctr, 0, v.hang / 2, 225, 'Ø{hang}'],
              ['dv', -v.eo, -v.eh / 2, -v.eo, v.eh / 2, -v.hr - 10, '{eh}'],
              // offset inside, width outside: the width's label then sits clear of the offset's extension lines
              ['dh', -v.eo, v.eh / 2, 0, 0, v.hr + 6, '{eo}'],
              ['dh', -v.eo - v.ew / 2, 0, -v.eo + v.ew / 2, 0, v.hr + 14, '{ew}'],
            ],
          },
          { name: 'FRONT', items: [['r', -v.hr, 0, v.ctr + v.hr + v.tr, v.thk], ['dv', v.ctr + v.tr, 0, v.ctr + v.tr, v.thk, v.ctr + v.tr + 6, '{thk}']] },
        ],
      },
      checks: [
        check(topWall >= 4, 'Wall above the opening must be at least 4 mm.'),
        check(v.hr - (v.eo + v.ew / 2) >= 4, 'Wall beside the opening must be at least 4 mm.'),
        check(v.tr - v.hang / 2 >= 3, 'Wall around the hanging hole must be at least 3 mm.'),
      ],
      related: ['phone-stand'],
    }),
  );
}

/* P10 ─ Phone Stand */
{
  const d = dims({
    bl: L(100, 'Base length'),
    bt: L(6, 'Base thickness'),
    lw: L(6, 'Lip thickness'),
    lh: L(20, 'Lip height'),
    rx: L(36, 'Backrest start from front'),
    ra: A(70, 'Backrest angle'),
    rl: L(80, 'Backrest length'),
    rt: L(6, 'Backrest thickness'),
    w: L(70, 'Width'),
  });
  const v = d.v;
  const dir = [cosd(v.ra), sind(v.ra)] as const;
  const nrm = [sind(v.ra), -cosd(v.ra)] as const;
  const p1 = [v.rx, v.bt] as const;
  const p2 = [p1[0] + v.rl * dir[0], p1[1] + v.rl * dir[1]] as const;
  const p3 = [p2[0] + v.rt * nrm[0], p2[1] + v.rt * nrm[1]] as const;
  const tt = (p3[1] - v.bt) / dir[1];
  const p4 = [p3[0] - tt * dir[0], v.bt] as const;
  const profile = [0, 0, v.bl, 0, v.bl, v.bt, p4[0], v.bt, p3[0], p3[1], p2[0], p2[1], p1[0], p1[1], v.lw, v.bt, v.lw, v.lh, 0, v.lh];
  P.push(
    project({
      slug: 'phone-stand',
      title: 'Phone Stand',
      module: 'constraints-and-intent',
      type: 'part',
      independence: 'tutorial',
      difficulty: 3,
      minutes: 35,
      summary: 'Angled geometry with parallel and perpendicular constraints, trimmed into one clean outline.',
      brief:
        'A stand that holds a phone at {{dim:ra}}. The backrest is tilted, so horizontal and vertical constraints no longer help. Its faces are parallel to each other and its end is square to them.',
      skills: { introduces: ['parallel-perpendicular'], practices: ['sketch-editing', 'lines-rectangles', 'sketch-dimensions', 'fillet', 'extrude'] },
      prerequisites: ['bottle-opener', 'l-bracket'],
      learningObjectives: ['Constrain angled geometry with Parallel and Perpendicular.', 'Dimension an angle between two lines.', 'Trim overlapping shapes into one outline.'],
      engineeringObjectives: ['Leave a slot wide enough for the product it holds (phone thickness plus case).'],
      onshapeConcepts: ['Corner rectangle', 'Line', 'Parallel', 'Perpendicular', 'Angle dimension', 'Trim', 'Extrude (Symmetric)', 'Fillet'],
      requirements: [
        'Base {{dim:bl}} × {{dim:bt}}; front lip {{dim:lw}} thick and {{dim:lh}} tall.',
        'Backrest {{dim:rl}} long, {{dim:rt}} thick, at {{dim:ra}} to the base, its front face starting {{dim:rx}} from the front.',
        'Width {{dim:w}}, centered on the Front plane.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Base and lip', 'Sketch on **Front**. **Corner rectangle** from the origin: **{{dim:bl}}** × **{{dim:bt}}**. A second rectangle from the base\'s top-left corner for the lip: **{{dim:lw}}** wide, top at **{{dim:lh}}**.'],
        ['Backrest', '**Line**: the front face starting on the base top about {{dim:rx}} from the front, going up at roughly {{dim:ra}}; then the top; then the back face down to the base.'],
        ['Angled constraints', 'Make the back face parallel to the front face ([[B]]) and the top perpendicular to it ([[Shift+L]]). Dimension thickness **{{dim:rt}}**, length **{{dim:rl}}**, angle **{{dim:ra}}** (front face to base bottom) and position **{{dim:rx}}**. {{skill:parallel-perpendicular}}'],
        ['Trim', 'Press [[M]] and drag across the pieces of the base top edge inside the backrest and the lip, until one continuous outline remains.'],
        ['Extrude', 'Extrude **Symmetric {{dim:w}}**. Verify the volume.'],
        ['Round it', 'Fillets: R3 on the lip and backrest tops, R5 where backrest meets base.'],
      ),
      hints: [
        'A tilted bar is still a rectangle, just not aligned with the sketch axes.',
        'Build it from simple overlapping shapes, relate the angled lines to each other, then clean up.',
        'Parallel (B) and Perpendicular (Shift+L) work at any angle. Click two lines with Dimension to get an angle.',
        'Constrain: back face ∥ front face, top ⟂ front face, thickness {{dim:rt}}, length {{dim:rl}}, angle {{dim:ra}}, start {{dim:rx}}. Then trim the internal segments.',
      ],
      commonMistakes: mistakes(
        ['Using horizontal/vertical on tilted lines, which forces them flat.', 'Delete those constraints; use parallel, perpendicular and an angle.'],
        ['Leaving internal lines, so multiple regions form.', 'Trim until a single region remains.'],
      ),
      checklist: checklist(['Backrest faces parallel by constraint.', 'Single closed outline.', 'Fillets added after the extrude.']),
      evidence: [volumeEvidence(polyArea(profile) * v.w, { help: 'Check before adding fillets. Enter the volume in mm³.' })],
      extensions: ['Cut a 12 × 20 mm cable slot through the backrest near its base so a charger can plug in.'],
      solution:
        'Profile on Front from two rectangles and a four-line backrest. Backrest faces parallel, top perpendicular, angle {{dim:ra}} to the base, thickness {{dim:rt}}, length {{dim:rl}}, position {{dim:rx}}. Trim to one loop and extrude symmetric {{dim:w}}. Fillets last.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', profile, true],
              ['dh', 0, 0, v.bl, 0, -8, '{bl}'],
              ['dv', v.bl, 0, v.bl, v.bt, v.bl + 8, '{bt}'],
              ['dv', 0, 0, 0, v.lh, -8, '{lh}'],
              ['dh', 0, v.lh, v.lw, v.lh, v.lh + 7, '{lw}'],
              ['dh', 0, 0, v.rx, v.bt, -16, '{rx}'],
              ['da', v.rx, v.bt, 22, 0, v.ra, '{ra}'],
              ['ld', (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, 12, 62, 'LENGTH {rl}'],
              ['ld', (p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2, 92, 92, 'THK {rt}'],
            ],
          },
          {
            name: 'TOP',
            items: [
              ['r', 0, -v.w / 2, v.bl, v.w],
              ['l', v.lw, -v.w / 2, v.lw, v.w / 2],
              ['l', v.rx, -v.w / 2, v.rx, v.w / 2],
              ['l', p2[0], -v.w / 2, p2[0], v.w / 2],
              ['l', p3[0], -v.w / 2, p3[0], v.w / 2],
              ['dv', v.bl, -v.w / 2, v.bl, v.w / 2, v.bl + 8, '{w}'],
            ],
          },
        ],
      },
      checks: [
        check(v.rx - v.lw >= 14, 'Phone slot between lip and backrest must be at least 14 mm.'),
        check(p4[0] < v.bl && p3[0] < v.bl, 'Backrest must stay within the base length.'),
      ],
      related: ['wall-hook'],
    }),
  );
}

/* P11 ─ J Wall Hook */
{
  const d = dims({
    ph: L(70, 'Top of back plate'),
    t: L(6, 'Section thickness'),
    or: L(20, 'Outer bend radius'),
    ir: L(14, 'Inner bend radius', 'Outer radius minus thickness'),
    cy: L(15, 'Bend center height'),
    tip: L(15, 'Tip height above bend center'),
    w: L(20, 'Width'),
    h1: L(35, 'Lower screw hole height'),
    h2: L(58, 'Upper screw hole height'),
    hole: L(4.5, 'Screw clearance diameter'),
    csk: L(9, 'Countersink diameter'),
    cska: A(90, 'Countersink angle'),
    oh: L(75, 'Overall height', 'Reference: plate top minus lowest point of the bend'),
  });
  const v = d.v;
  const hook =[0, v.ph, 0, v.cy, ...arcPts(v.or, v.cy, v.or, 180, 360, 48), 2 * v.or, v.cy + v.tip, 2 * v.or - v.t, v.cy + v.tip, 2 * v.or - v.t, v.cy, ...arcPts(v.or, v.cy, v.ir, 360, 180, 48), v.t, v.cy, v.t, v.ph];
  P.push(
    project({
      slug: 'wall-hook',
      title: 'J Wall Hook',
      module: 'constraints-and-intent',
      type: 'part',
      independence: 'guided',
      difficulty: 3,
      minutes: 35,
      summary: 'Tangent arcs for a constant-thickness J, and countersunk holes with the Hole feature.',
      brief:
        'A screw-on J hook. Its profile is a constant {{dim:t}} section: lines and concentric tangent arcs. The mounting holes use the Hole feature, which is how real fastener holes should be made.',
      skills: { introduces: ['hole'], practices: ['circles-arcs', 'concentric-midpoint', 'tangent', 'extrude', 'fillet'] },
      prerequisites: ['l-bracket', 'bottle-opener'],
      learningObjectives: ['Switch between line and tangent arc while sketching.', 'Place sketch points and create countersunk holes with the Hole feature.'],
      engineeringObjectives: ['Size a countersink for flat-head screws so the head sits flush without cutting through the plate.'],
      onshapeConcepts: ['Line', 'Tangent arc (Shift+A)', 'Concentric', 'Sketch point', 'Hole (Countersink)', 'Fillet'],
      requirements: [
        'Constant {{dim:t}} J section: back plate to height {{dim:ph}}, bend R{{dim:or}} outside / R{{dim:ir}} inside centered {{dim:cy}} up, tip {{dim:tip}} tall.',
        'Width {{dim:w}}, centered on the Front plane.',
        'Two Ø{{dim:hole}} holes with Ø{{dim:csk}} × {{dim:cska}} countersinks at heights {{dim:h1}} and {{dim:h2}}, centered on the width.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Plate and outer bend', 'Sketch on **Front**: **Line** from (0, {{dim:ph}}) down to the bend start, then press [[Shift+A]] to switch to a tangent arc and sweep a half circle.'],
        ['Tip and inner bend', 'Lines up the tip and back down, a tangent arc back around, a line up the inner plate face, and close.'],
        ['Constrain', 'Make the two arcs concentric ([[Shift+O]]). Dimension R**{{dim:or}}**, thickness **{{dim:t}}** (so the inner radius becomes R{{dim:ir}}), bend center **{{dim:cy}}** up, tip **{{dim:tip}}**, plate top **{{dim:ph}}**.'],
        ['Extrude', 'Extrude **Symmetric {{dim:w}}** and verify the volume.'],
        ['Hole locations', 'Sketch on the inner face of the plate (the face the hook curves toward, away from the wall): two **Sketch points** [[Shift+S]] lined up vertically with the origin, at **{{dim:h1}}** and **{{dim:h2}}**.'],
        ['Countersunk holes', '**Hole** → Countersink: Ø**{{dim:hole}}**, countersink Ø**{{dim:csk}}** × **{{dim:cska}}**, Through. Select both points. Then fillet the tip edges R2. {{skill:hole}}'],
      ),
      hints: [
        'A constant-thickness bend is two concentric arcs whose radii differ by the thickness.',
        'Draw the outside path, the tip, then the inside path back. The Hole feature needs points to locate on.',
        'Shift+A toggles line/tangent arc while drawing. Hole → Countersink takes the drill and countersink sizes.',
        'Concentric arcs R{{dim:or}} and R{{dim:ir}} at ({{dim:or}}, {{dim:cy}}); points at heights {{dim:h1}} and {{dim:h2}} on the vertical through the origin.',
      ],
      commonMistakes: mistakes(
        ['Arcs not concentric, so the thickness varies around the bend.', 'Add a concentric constraint and a thickness dimension.'],
        ['Hole placed from the wall-side face, so the countersink is on the wrong side: a flat-head screw is driven from the hook side and its head must sit flush there.', 'Sketch the points on the inner face of the plate or flip the hole direction.'],
      ),
      checklist: checklist(['Arcs concentric with constant thickness.', 'Holes made with the Hole feature.', 'Countersinks on the face away from the wall, where the screw heads sit.']),
      evidence: [volumeEvidence((v.t * (v.ph - v.cy) + (PI / 2) * (v.or ** 2 - v.ir ** 2) + v.t * v.tip) * v.w, { help: 'Check before holes and fillets. Enter the volume in mm³.' })],
      extensions: ['Make a double hook: two J arms 40 mm apart on one plate, using Mirror (after P-016).'],
      solution:
        'Profile: back plate line, tangent arc R{{dim:or}}, tip lines, concentric tangent arc R{{dim:ir}}, inner line. Extrude symmetric {{dim:w}}. Sketch points on the inner face of the plate at {{dim:h1}} and {{dim:h2}}; one Hole feature (countersink) through both.',
      drawing: {
        views: [
          {
            name: 'FRONT',
            items: [
              ['p', hook, true],
              ['cm', v.or, v.cy, 6],
              ['cm', 0, 0, 5],
              ['ld', 0, 0, -16, -10, 'SKETCH ORIGIN'],
              ['dv', v.or, v.cy - v.or, 0, v.ph, -10, '({oh})'],
              ['dh', 0, v.ph, v.t, v.ph, v.ph + 7, '{t}'],
              ['dr', v.or, v.cy, v.or, 300, 'R{or}'],
              ['dr', v.or, v.cy, v.ir, 235, 'R{ir}'],
              ['dv', 2 * v.or, v.cy, 2 * v.or, v.cy + v.tip, 2 * v.or + 8, '{tip}'],
              ['dv', v.or, 0, v.or, v.cy, 2 * v.or + 16, '{cy}'],
            ],
          },
          {
            name: 'RIGHT',
            items: [
              // whole part seen from the hook side: the tip covers the plate up to its top edge
              ['r', -v.w / 2, v.cy - v.or, v.w, v.ph - v.cy + v.or],
              ['l', -v.w / 2, v.cy + v.tip, v.w / 2, v.cy + v.tip],
              ['c', 0, v.h1, v.hole / 2],
              ['c', 0, v.h1, v.csk / 2],
              ['c', 0, v.h2, v.hole / 2],
              ['c', 0, v.h2, v.csk / 2],
              ['cl', 0, v.cy - 3, 0, v.ph + 3],
              ['dh', -v.w / 2, v.ph, v.w / 2, v.ph, v.ph + 8, '{w}'],
              ['dv', v.w / 2, 0, 0, v.h1, v.w / 2 + 8, '{h1}'],
              ['dv', v.w / 2, 0, 0, v.h2, v.w / 2 + 16, '{h2}'],
              ['ld', v.csk / 2 * 0.7, v.h2 + v.csk / 2 * 0.7, 18, v.h2 + 10, '2X Ø{hole} THRU, CSK Ø{csk} X {cska}'],
            ],
          },
        ],
      },
      checks: [
        check(Math.abs(v.ir - (v.or - v.t)) < 1e-9, 'Inner radius must equal outer radius minus thickness.'),
        check(Math.abs(v.oh - (v.ph - (v.cy - v.or))) < 1e-9, 'Overall height reference must match the geometry.'),
        check(v.h2 + v.csk / 2 <= v.ph - 3, 'Upper countersink must stay 3 mm below the plate top.'),
        check(v.h1 - v.csk / 2 >= v.cy + 3, 'Lower countersink must stay clear of the bend.'),
        check(v.csk <= v.w - 4, 'Countersink must fit the width.'),
        check((v.csk - v.hole) / 2 < v.t, 'Countersink depth must be less than the plate thickness.'),
      ],
      related: ['centered-slot-plate', 'mounting-plate'],
    }),
  );
}

/* P12 ─ Centered Slot Plate (design intent) */
{
  const d = dims({
    W: L(120, 'Plate width'),
    H: L(60, 'Plate height'),
    t: L(5, 'Thickness'),
    inset: L(10, 'Corner hole inset from both edges'),
    hole: L(6.6, 'Corner hole diameter', 'M6 clearance, ISO 273 medium'),
    sw: L(8.4, 'Slot width', 'M8 clearance'),
    sc: L(20, 'Slot length, center to center'),
    sp: L(50, 'Slot centerline spacing'),
    W2: L(160, 'Test width'),
    H2: L(80, 'Test height'),
  });
  const v = d.v;
  const cut = 4 * circleArea(v.hole) + 2 * slotArea(v.sc, v.sw);
  P.push(
    project({
      slug: 'centered-slot-plate',
      title: 'Centered Slot Plate',
      module: 'constraints-and-intent',
      type: 'design_intent',
      independence: 'guided',
      difficulty: 3,
      minutes: 35,
      summary: 'Your first design-intent test: resize the plate and every feature must follow the rules.',
      brief:
        'An adjustable mounting plate. The rules: corner holes stay {{dim:inset}} from both edges, slots stay vertical and centered, and they mirror each other. You will prove the rules by resizing the plate to {{dim:W2}} × {{dim:H2}}.',
      skills: { introduces: ['design-intent'], practices: ['symmetric', 'construction-geometry', 'equal', 'slots-polygons', 'fully-constrained'] },
      prerequisites: ['wall-hook'],
      learningObjectives: ['Write a design rule in words before sketching.', 'Choose references so a resize keeps the rules.', 'Test intent by flexing the model.'],
      engineeringObjectives: ['Keep mounting features a fixed distance from edges regardless of plate size.'],
      onshapeConcepts: ['Center point rectangle', 'Construction', 'Symmetric', 'Equal', 'Slot', 'Dimension'],
      requirements: [
        'Plate {{dim:W}} × {{dim:H}} × {{dim:t}}, centered on the origin.',
        'Four Ø{{dim:hole}} corner holes, {{dim:inset}} from both adjacent edges.',
        'Two vertical slots {{dim:sw}} wide, {{dim:sc}} center to center, {{dim:sp}} apart, centered on the plate.',
        'Changing only the plate width and height to {{dim:W2}} × {{dim:H2}} must keep every rule above.',
      ],
      dimensions: d.list,
      steps: steps(
        ['Write the rules', 'Before sketching, write the four rules in your notes. Each constraint you add should enforce one of them. {{skill:design-intent}}'],
        ['Plate and axes', 'Center point rectangle **{{dim:W}}** × **{{dim:H}}** on the origin; vertical and horizontal construction lines through the origin.'],
        ['Corner holes', 'Four equal circles Ø**{{dim:hole}}**. Dimension each center **{{dim:inset}}** from its two nearest edges, not from the origin.'],
        ['Slots', 'Two slots with vertical centerlines, equal, symmetric about the vertical construction line and centered on the horizontal one ({{skill:symmetric}}). Width **{{dim:sw}}**, length **{{dim:sc}}**, spacing **{{dim:sp}}**.'],
        ['Extrude and record', 'Extrude **{{dim:t}}**; record the volume.'],
        ['Flex it', 'Edit the rectangle to **{{dim:W2}}** × **{{dim:H2}}**. Every hole must stay in its corner and the slots centered. Record the new volume, then decide whether to keep the new size.'],
      ),
      hints: [
        'A rule like "10 mm from the edge" can only survive a resize if the hole is dimensioned from the edge.',
        'Decide, for every feature, what it is measured from: the plate edge, the plate center, or another feature.',
        'Symmetric and centered-on-construction constraints handle "centered"; edge dimensions handle "inset".',
        'Corner holes dimensioned from edges; slots symmetric about the vertical axis, centered on the horizontal axis. Only W and H change during the flex.',
      ],
      commonMistakes: mistakes(
        ['Dimensioning corner holes from the origin, so they drift inward when the plate grows.', 'Re-dimension them from the adjacent edges.'],
        ['Slots positioned from one edge, so they are off-center after resizing.', 'Use symmetric constraints about the construction line.'],
      ),
      checklist: checklist(['Rules written down before sketching.', 'Resized to test values without editing any other dimension.', 'All features obeyed the rules after resizing.']),
      evidence: [
        volumeEvidence((v.W * v.H - cut) * v.t, { required: false }),
        { id: 'volume-flexed', label: 'Volume after resizing to test size', kind: 'volume', expected: (v.W2 * v.H2 - cut) * v.t, relTol: 0.005, required: false, help: 'After changing only width and height to the test values, enter the new volume in mm³.' },
      ],
      extensions: ['Add a variable for the inset and a configuration with three plate sizes once you reach P-031 and P-033.'],
      solution:
        'The only dimensions that reference the origin are the plate size (through the center rectangle) and the symmetric slots. Corner holes are dimensioned from the edges they relate to. When W and H change, edge-referenced holes move with the edges and symmetric slots stay centered. The flexed volume differs only by the added plate area.',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['r', -v.W / 2, -v.H / 2, v.W, v.H],
              ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy]) => ['c', sx * (v.W / 2 - v.inset), sy * (v.H / 2 - v.inset), v.hole / 2] as ['c', number, number, number]),
              ['sl', -v.sp / 2, -v.sc / 2, -v.sp / 2, v.sc / 2, v.sw / 2],
              ['sl', v.sp / 2, -v.sc / 2, v.sp / 2, v.sc / 2, v.sw / 2],
              ['cl', -v.W / 2 - 4, 0, v.W / 2 + 4, 0],
              ['cl', 0, -v.H / 2 - 4, 0, v.H / 2 + 4],
              ['dh', -v.W / 2, -v.H / 2, v.W / 2, -v.H / 2, -v.H / 2 - 10, '{W}'],
              ['dv', v.W / 2, -v.H / 2, v.W / 2, v.H / 2, v.W / 2 + 10, '{H}'],
              ['dh', -v.W / 2, v.H / 2, -v.W / 2 + v.inset, v.H / 2 - v.inset, v.H / 2 + 7, '{inset}'],
              ['dv', -v.W / 2, v.H / 2, -v.W / 2 + v.inset, v.H / 2 - v.inset, -v.W / 2 - 7, '{inset}'],
              ['dh', -v.sp / 2, 0, v.sp / 2, 0, v.H / 2 + 14, '{sp}'],
              ['dv', v.sp / 2, -v.sc / 2, v.sp / 2, v.sc / 2, v.sp / 2 + 10, '{sc}'],
              ['dd', v.W / 2 - v.inset, v.H / 2 - v.inset, v.hole / 2, 45, '4X Ø{hole}'],
              ['ld', v.sp / 2 - v.sw / 2, -v.sc / 2, v.sp / 2 - 18, -v.H / 2 + 6, '2X SLOT {sw} WIDE'],
            ],
          },
          {
            name: 'FRONT',
            items: [
              ['r', -v.W / 2, 0, v.W, v.t],
              ...[-1, 1].flatMap((sx) => [sx * (v.W / 2 - v.inset) - v.hole / 2, sx * (v.W / 2 - v.inset) + v.hole / 2, sx * (v.sp / 2) - v.sw / 2, sx * (v.sp / 2) + v.sw / 2]).map((x) => ['l', x, 0, x, v.t, 'h'] as DrawingItem),
              ['dv', v.W / 2, 0, v.W / 2, v.t, v.W / 2 + 8, '{t}'],
            ],
          },
        ],
      },
      checks: [
        check(v.sp / 2 + v.sw / 2 + 3 < v.W / 2 - v.inset - v.hole / 2, 'Slots must clear the corner holes.'),
        check(v.sc + v.sw <= v.H - 2 * v.inset, 'Slots must fit between the hole rows.'),
        check(v.inset - v.hole / 2 >= 3, 'Corner holes need 3 mm of edge material.'),
        check(v.W2 > v.W && v.H2 > v.H, 'Test size must be larger than the base size.'),
      ],
      related: ['pencil-cup'],
    }),
  );
}

export const level1a = P;
