/* LEVEL 3 · Modules 3.1 Curves and Complex Shapes, 3.2 Surface Modeling */
import { L, N, A, check, checklist, countEvidence, dims, lengthEvidence, mistakes, project, steps, urlEvidence, volumeEvidence } from '../define';
import { PI, arcPts, circleArea, cosd, range, revolvedVolume, rrArea, simpson, sind } from '../geometry';
import type { DrawingItem, EvidenceSpec, ProjectSource } from '../types';

const P: ProjectSource[] = [];

const volumeRange = (id: string, label: string, min: number, max: number, help: string, required = true): EvidenceSpec => ({ id, label, kind: 'volume', min, max, required, help });

/* ═══════════════════════════ 3.1 Curves and Complex Shapes ═══════════════════════════ */

/* P61 ─ Spline-Profiled Bottle */
{
  const d = dims({
    H: L(180, 'Overall height'),
    rb: L(32, 'Base radius'),
    zb: L(10, 'Straight side height at the base'),
    rw: L(34, 'Radius at the waist fit point'),
    zw: L(60, 'Waist fit point height'),
    rs: L(30, 'Radius at the shoulder fit point'),
    zs: L(110, 'Shoulder fit point height'),
    rn1: L(14, 'Radius at the upper fit point'),
    zn1: L(150, 'Upper fit point height'),
    rn: L(12, 'Neck radius'),
    zn: L(160, 'Neck start height'),
    t: L(1.5, 'Wall thickness'),
  });
  const v = d.v;
  const poly = [0, 0, v.rb, 0, v.rb, v.zb, v.rw, v.zw, v.rs, v.zs, v.rn1, v.zn1, v.rn, v.zn, v.rn, v.H, 0, v.H];
  const est = revolvedVolume(poly);
  P.push(
    project({
      slug: 'spline-bottle',
      title: 'Spline-Profiled Bottle',
      module: 'curves-and-complex-shapes',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 45,
      summary: 'A revolved bottle whose side is one smooth spline through five dimensioned points.',
      brief:
        'Arcs and lines cannot make a shape that flows. A spline through fit points can, and if every fit point is dimensioned the curve is still fully defined. You will draw the side of a bottle as one spline, make it tangent to the straight parts at both ends, inspect its curvature, revolve and shell it.',
      skills: { introduces: ['splines'], practices: ['revolve', 'shell', 'tangent', 'fully-constrained'] },
      prerequisites: ['shelf-bracket-family', 'lofted-funnel'],
      learningObjectives: ['Draw a fit-point spline and dimension its points.', 'Make a spline tangent to lines at its ends.', 'Check curvature with curve analysis.'],
      engineeringObjectives: ['Keep a smooth, single-inflection side profile with a {{dim:rn}}-radius neck.'],
      onshapeConcepts: ['Spline', 'Tangent constraint', 'Curve and surface analysis', 'Revolve', 'Shell'],
      requirements: [
        'Height {{dim:H}}; base radius {{dim:rb}} with a straight side up to {{dim:zb}}.',
        'Spline side through ({{dim:rw}}, {{dim:zw}}), ({{dim:rs}}, {{dim:zs}}), ({{dim:rn1}}, {{dim:zn1}}) from the base side to the neck at ({{dim:rn}}, {{dim:zn}}), tangent to both straight parts.',
        'Straight neck of radius {{dim:rn}} to the top; shelled {{dim:t}}, open at the top.',
      ],
      dimensions: d.list,
      constraints: ['All fit points dimensioned from the axis and the base: the sketch is fully defined.'],
      steps: steps(
        ['Straight parts', 'Sketch on **Front**: the axis (construction line from the origin up), the base line, the short side line up to {{dim:zb}}, and the neck line from {{dim:zn}} to {{dim:H}}, with the top line back to the axis.'],
        ['The spline', '**Spline**: click the top of the base side line, then approximately at each fit point, and finish on the bottom of the neck line. {{skill:splines}}'],
        ['Define it', 'Dimension each fit point: horizontal distance from the axis (the radius) and vertical distance from the base. Add **Tangent** [[T]] between the spline and the base side line, and between the spline and the neck line. Everything turns black.'],
        ['Inspect curvature', 'Press [[Shift+C]] and show curvature for the spline. The comb should change smoothly, with no spikes near the fit points.'],
        ['Revolve and verify', 'Revolve Full about the axis. Measure the height and the neck diameter, then read the solid volume.'],
        ['Shell', 'Shell {{dim:t}}, removing the top face.'],
      ),
      hints: [
        'A spline is defined by the points it passes through and its end conditions.',
        'Draw the straight parts first so the spline has something to be tangent to at each end.',
        'Spline through five points, dimension each point from the axis and the base, Tangent at both ends.',
        'If the comb spikes, a fit point is out of line with its neighbours; adjust that one value rather than adding more points.',
      ],
      commonMistakes: mistakes(['Undimensioned fit points (blue spline).', 'Dimension every fit point from the axis and the base.'], ['A kink where the spline meets the neck.', 'Add the Tangent constraint at that end.']),
      checklist: checklist(['Sketch fully defined.', 'Curvature comb checked.', 'Tangent at both ends.'], ['Height and neck measured.']),
      evidence: [
        lengthEvidence('height', 'Overall height', { expected: v.H, absTol: 0.05 }, 'Measure from the base to the top face.'),
        lengthEvidence('neck', 'Neck outside diameter', { expected: 2 * v.rn, absTol: 0.02 }, 'Measure the neck diameter.'),
        volumeRange('solid', 'Solid volume before the shell', est * 0.96, est * 1.05, 'Rollback above the Shell. The spline bulges slightly beyond straight lines between the fit points, so a range is accepted.'),
      ],
      extensions: ['Add a second, concave spline band around the waist for grip using a revolved Remove, keeping curvature continuous.'],
      solution:
        'Half profile on Front: base line, a {{dim:zb}} straight side, one spline through the three interior fit points ending tangent to the neck line at {{dim:zn}}, the neck to {{dim:H}} and the top line. Revolved Full and shelled {{dim:t}} from the top face.',
      drawing: {
        views: [
          {
            name: 'SKETCH (REVOLVE PROFILE)',
            items: [
              ['p', [0, 0, v.rb, 0, v.rb, v.zb], false],
              ['p', [v.rb, v.zb, v.rw, v.zw, v.rs, v.zs, v.rn1, v.zn1, v.rn, v.zn], false],
              ['p', [v.rn, v.zn, v.rn, v.H, 0, v.H], false],
              ['cl', 0, -4, 0, v.H + 4],
              ...([[v.rw, v.zw], [v.rs, v.zs], [v.rn1, v.zn1]] as const).map(([x, y]) => ['c', x, y, 1] as DrawingItem),
              ['dh', 0, 0, v.rb, 0, -8, '{rb}'],
              ['dv', v.rb, 0, v.rb, v.zb, v.rb + 8, '{zb}'],
              ['dh', 0, v.zw, v.rw, v.zw, v.zw, '{rw}'],
              ['dh', 0, v.zs, v.rs, v.zs, v.zs, '{rs}'],
              ['dh', 0, v.zn1, v.rn1, v.zn1, v.zn1, '{rn1}'],
              ['dh', 0, v.H, v.rn, v.H, v.H + 8, '{rn}'],
              ['dv', 0, 0, 0, v.H, -12, '{H}'],
              ['dv', v.rw, 0, v.rw, v.zw, v.rw + 20, '{zw}'],
              ['dv', v.rs, 0, v.rs, v.zs, v.rw + 30, '{zs}'],
              ['dv', v.rn1, 0, v.rn1, v.zn1, v.rw + 40, '{zn1}'],
              ['dv', v.rn, 0, v.rn, v.zn, v.rw + 50, '{zn}'],
              ['ld', (v.rs + v.rn1) / 2, (v.zs + v.zn1) / 2, v.rw + 6, v.H + 16, 'SPLINE, TANGENT AT BOTH ENDS'],
            ],
          },
        ],
      },
      checks: [check(v.rn - v.t >= 9, 'Neck bore at least Ø18 after shelling.'), check(v.zb < v.zw && v.zw < v.zs && v.zs < v.zn1 && v.zn1 < v.zn && v.zn < v.H, 'Fit points in height order.')],
      related: ['lofted-funnel'],
    }),
  );
}

/* P62 ─ Slanted Ring from an Intersection Curve */
{
  const d = dims({
    D: L(60, 'Cylinder diameter'),
    ang: A(30, 'Plane tilt from horizontal'),
    td: L(6, 'Ring tube diameter'),
  });
  const v = d.v;
  const a = v.D / 2 / cosd(v.ang);
  const b = v.D / 2;
  const perimeter = simpson((t) => Math.sqrt(a * a * Math.sin(t) ** 2 + b * b * Math.cos(t) ** 2), 0, 2 * PI, 4000);
  P.push(
    project({
      slug: 'slanted-ring',
      title: 'Slanted Ring from an Intersection Curve',
      module: 'curves-and-complex-shapes',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'A 3D path made where a cylinder meets a tilted plane, then swept into a ring.',
      brief:
        'Many paths are not drawn in one sketch; they are where two shapes meet. A cylinder cut by a tilted plane meets it in an ellipse, which Intersection curve extracts as a real 3D edge you can sweep along. Construction surfaces are tools: build them, use them, hide them.',
      skills: { introduces: ['reference-curves'], practices: ['sweep', 'planes', 'pierce'] },
      prerequisites: ['spline-bottle'],
      learningObjectives: ['Create construction surfaces with Extrude (Surface).', 'Make a 3D curve with Intersection curve.', 'Sweep along a closed 3D path.'],
      engineeringObjectives: ['Produce a path exactly on the Ø{{dim:D}} cylinder at {{dim:ang}}.'],
      onshapeConcepts: ['Extrude (Surface)', 'Plane', 'Intersection curve', 'Plane (Curve point)', 'Sweep', 'Hide'],
      requirements: ['Path = intersection of a Ø{{dim:D}} cylinder with a plane tilted {{dim:ang}} through its center.', 'Ø{{dim:td}} tube swept along it, closed.'],
      dimensions: d.list,
      constraints: ['Construction surfaces hidden at the end, not deleted.'],
      steps: steps(
        ['Cylinder surface', 'Sketch on **Top**: Ø{{dim:D}} circle on the origin. **Extrude**, type **Surface**, Symmetric 80 mm.'],
        ['Tilted surface', 'Sketch on **Front**: a line through the origin at {{dim:ang}} to horizontal, 120 long, centered. Extrude it as a **Surface**, Symmetric 100 mm.'],
        ['Intersection curve', '**Intersection curve**: select the two surfaces. A closed elliptical edge appears. Measure its length. {{skill:reference-curves}}'],
        ['Profile', '**Plane** → Curve point on the new curve. Sketch a Ø{{dim:td}} circle on it and **Pierce** its center to the curve.'],
        ['Sweep and hide', '**Sweep** the circle along the intersection curve. Hide the two construction surfaces. Read the volume.'],
      ),
      hints: [
        'The ring lies on the cylinder and on the tilted plane at the same time: it is their intersection.',
        'Build both shapes as surfaces, intersect them, then sweep.',
        'Extrude (Surface) twice, Intersection curve, Curve point plane, Pierce, Sweep.',
        'The ellipse has semi-axes {{dim:D}}/2 and ({{dim:D}}/2)/cos {{dim:ang}}; if the length you measure is about {{dim:D}} × π, the plane is not tilted.',
      ],
      commonMistakes: mistakes(['Solids used for the construction shapes.', 'Surfaces keep the tools out of the part and the volume.'], ['Deleting the surfaces after sweeping.', 'The curve depends on them; hide them instead.']),
      checklist: checklist(['Construction surfaces hidden, not deleted.', 'Sweep is one closed body.'], ['Curve length and volume verified.']),
      evidence: [
        lengthEvidence('curve', 'Intersection curve length', { expected: perimeter, absTol: 0.1 }, 'Measure tool: select the intersection curve.'),
        volumeEvidence((PI * v.td * v.td * perimeter) / 4, { required: true, help: 'Tube area × path length.' }),
      ],
      extensions: ['Replace the plane with a sketched S-curve extruded as a surface to make a wavy ring, and compare the new length.'],
      solution: 'A Ø{{dim:D}} cylindrical surface and a plane-like surface tilted {{dim:ang}}, intersected into an ellipse with semi-axes {{dim:D}}/2 and ({{dim:D}}/2)/cos {{dim:ang}}. A Ø{{dim:td}} circle on a Curve point plane is swept along it; the construction surfaces are hidden.',
      drawing: {
        views: [
          {
            name: 'CONSTRUCTION SKETCH',
            items: [
              ['r', -v.D / 2, -40, v.D, 80, 't'],
              ['l', -a * cosd(v.ang), -a * sind(v.ang), a * cosd(v.ang), a * sind(v.ang)],
              ['cl', 0, -44, 0, 44],
              ['dh', -v.D / 2, -40, v.D / 2, -40, -48, 'Ø{D}'],
              ['da', 0, 0, 22, 0, v.ang, '{ang}'],
              ['cl', 0, 0, 30, 0],
              ['ld', a * cosd(v.ang) * 0.6, a * sind(v.ang) * 0.6, v.D / 2 + 16, 30, 'TUBE Ø{td} ALONG THE ELLIPSE'],
            ],
          },
        ],
      },
      checks: [check(v.ang > 0 && v.ang < 60, 'Tilt between 0 and 60°.'), check(v.td < v.D / 4, 'Tube must be thin relative to the ring.')],
      related: ['compression-spring'],
    }),
  );
}

/* P63 ─ Curved Garden Edging */
{
  const d = dims({
    R: L(150, 'Path radius'),
    sweepAng: A(90, 'Path angle'),
    st: L(3, 'Strip thickness'),
    sh: L(40, 'Strip height'),
    pd: L(8, 'Stake diameter'),
    pl: L(60, 'Stake length below the strip'),
    n: N(6, 'Number of stakes'),
  });
  const v = d.v;
  const arcLen = (PI * v.R * v.sweepAng) / 180;
  const vol = v.st * v.sh * arcLen + v.n * circleArea(v.pd) * v.pl;
  const stakeAngles = range(v.n, (i) => (v.sweepAng * i) / (v.n - 1));
  P.push(
    project({
      slug: 'garden-edging',
      title: 'Curved Garden Edging',
      module: 'curves-and-complex-shapes',
      type: 'part',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'A swept strip along an arc, with stakes spread along the same curve by a Curve pattern.',
      brief:
        'Linear and circular patterns need straight lines or a center. When features must follow any curve, Curve pattern spaces them along the curve itself. Here the stakes follow the edging strip, so if the curve changes, the stakes follow.',
      skills: { introduces: ['curve-pattern'], practices: ['sweep', 'extrude', 'reference-curves'] },
      prerequisites: ['slanted-ring'],
      learningObjectives: ['Pattern a feature along a curve.', 'Use one path for a sweep and a pattern.'],
      engineeringObjectives: ['Place {{dim:n}} stakes evenly along the curve, one at each end.'],
      onshapeConcepts: ['Sweep', 'Curve pattern', 'Extrude'],
      requirements: ['Path: R{{dim:R}} arc, {{dim:sweepAng}}, on the Top plane.', 'Strip {{dim:st}} × {{dim:sh}} swept along it, standing on the Top plane.', '{{dim:n}} Ø{{dim:pd}} stakes, {{dim:pl}} long below the strip, spread evenly along the path including both ends.'],
      dimensions: d.list,
      constraints: ['Stakes patterned along the path, not placed one by one.'],
      steps: steps(
        ['Path', 'Sketch on **Top**: an arc R{{dim:R}}, {{dim:sweepAng}}, centered on the origin.'],
        ['Strip', 'Plane normal to the arc at its start (Curve point). Sketch a {{dim:st}} × {{dim:sh}} rectangle centered on the path in thickness, sitting on the Top plane. **Sweep** along the arc.'],
        ['First stake', 'Sketch on **Top** at the arc start point: Ø{{dim:pd}} circle; Extrude {{dim:pl}} downward (Add).'],
        ['Curve pattern', '**Curve pattern**: feature = the stake, path = the arc, {{dim:n}} instances spread along the whole curve. {{skill:curve-pattern}}'],
        ['Verify', 'Count the stakes and read the volume.'],
      ),
      hints: [
        'If a pattern must follow a curve, let the curve drive the pattern.',
        'One stake at the start of the arc, then a Curve pattern along the same arc.',
        'Sweep the strip, Extrude one stake, Curve pattern with {{dim:n}} instances.',
        'For a sweep, volume = profile area × path length; the stakes do not overlap the strip, so they simply add.',
      ],
      commonMistakes: mistakes(['Stakes placed with a circular pattern about the arc center.', 'That works for an arc, but not when the path becomes a spline.']),
      checklist: checklist(['Curve pattern used.', '{{dim:n}} stakes, one at each end.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true }), countEvidence('stakes', 'Stakes', { expected: v.n }, 'Count the stake instances.')],
      extensions: ['Replace the arc with a spline border and confirm the stakes follow it without changes to the pattern.'],
      solution: 'An R{{dim:R}} {{dim:sweepAng}} arc drives a {{dim:st}} × {{dim:sh}} swept strip and a Curve pattern of {{dim:n}} stakes. Swept volume = area × arc length (π × {{dim:R}} / 2 for a quarter circle).',
      drawing: {
        views: [
          {
            name: 'TOP',
            items: [
              ['a', 0, 0, v.R + v.st / 2, 0, v.sweepAng],
              ['a', 0, 0, v.R - v.st / 2, 0, v.sweepAng],
              ['a', 0, 0, v.R, 0, v.sweepAng, 'c'],
              ...stakeAngles.flatMap((ang) => {
                const cx = v.R * cosd(ang);
                const cy = v.R * sind(ang);
                const k = (Math.acos(v.st / v.pd) * 180) / Math.PI; // where the stake circle passes under the strip edges
                return [
                  ['a', cx, cy, v.pd / 2, ang - k, ang + k],
                  ['a', cx, cy, v.pd / 2, ang + 180 - k, ang + 180 + k],
                  ['a', cx, cy, v.pd / 2, ang + k, ang + 180 - k, 'h'],
                  ['a', cx, cy, v.pd / 2, ang + 180 + k, ang + 360 - k, 'h'],
                ] as DrawingItem[];
              }),
              ['cp', (v.R - 14) * cosd(stakeAngles[1]!), (v.R - 14) * sind(stakeAngles[1]!), (v.R + 14) * cosd(stakeAngles[1]!), (v.R + 14) * sind(stakeAngles[1]!), 'A', stakeAngles[1]! + 90],
              ['dr', 0, 0, v.R, 45, 'R{R}'],
              ['da', 0, 0, 40, 0, v.sweepAng, '{sweepAng}'],
              ['t', v.R * 0.5, -14, '{n}X STAKES ALONG THE PATH', 'm'],
            ],
          },
          { name: 'SECTION A-A', items: [['hatch', [-v.pd / 2, -v.pl, v.pd / 2, -v.pl, v.pd / 2, 0, v.st / 2, 0, v.st / 2, v.sh, -v.st / 2, v.sh, -v.st / 2, 0, -v.pd / 2, 0]], ['dv', v.st / 2, 0, v.st / 2, v.sh, 18, '{sh}'], ['dh', -v.st / 2, v.sh, v.st / 2, v.sh, v.sh + 10, '{st}'], ['dv', v.pd / 2, -v.pl, v.pd / 2, 0, 18, '{pl}']] },
        ],
      },
      checks: [check(v.n >= 2, 'At least two stakes.'), check(v.pd > v.st, 'Stake wider than the strip, so it supports it.')],
      related: ['slanted-ring'],
    }),
  );
}

/* P64 ─ Square-to-Round Duct Transition */
{
  const d = dims({
    S: L(120, 'Square side at the bottom'),
    D: L(100, 'Round diameter at the top'),
    H: L(150, 'Height'),
    t: L(2, 'Wall thickness'),
  });
  const v = d.v;
  const rSq = (th: number) => v.S / 2 / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
  const Am = simpson((th) => 0.5 * ((rSq(th) + v.D / 2) / 2) ** 2, 0, 2 * PI, 4000);
  const est = (v.H / 6) * (v.S * v.S + 4 * Am + circleArea(v.D));
  P.push(
    project({
      slug: 'duct-transition',
      title: 'Square-to-Round Duct Transition',
      module: 'curves-and-complex-shapes',
      type: 'part',
      independence: 'partial',
      difficulty: 6,
      minutes: 40,
      summary: 'A loft between unlike profiles, kept from twisting with connections.',
      brief:
        'Ventilation and dust-collection systems join square ducts to round ones. Loft blends a square into a circle, but it has to decide which point of the square meets which point of the circle; if it guesses badly the surface twists. Connections tell it.',
      skills: { practices: ['loft', 'shell', 'planes', 'splines'] },
      prerequisites: ['garden-edging'],
      learningObjectives: ['Loft between profiles with different shapes.', 'Control point matching with loft connections.', 'Shell a lofted solid open at both ends.'],
      engineeringObjectives: ['Keep the four corners flowing straight up into the round, with no twist.'],
      onshapeConcepts: ['Loft', 'Connections', 'Shell'],
      requirements: ['Bottom: {{dim:S}} × {{dim:S}} square. Top: Ø{{dim:D}} circle, {{dim:H}} above, coaxial.', 'Walls {{dim:t}}, open at both ends.'],
      dimensions: d.list,
      constraints: ['No twist: each square corner connects to the circle at the same angular position.'],
      steps: steps(
        ['Milestone 1: profiles', 'Square on Top; circle on a plane {{dim:H}} up.'],
        ['Milestone 2: loft with connections', 'Loft; if it twists, open Connections and link each square corner to the circle at the matching 45° position (split the circle with construction lines if needed).'],
        ['Milestone 3: shell and check', 'Shell {{dim:t}} removing both end faces; measure height and top diameter; read the solid volume before shelling.'],
      ),
      hints: [
        'A loft maps points of one profile onto the next; twisting means the mapping is wrong.',
        'Give the circle vertices at 45°, 135°, 225° and 315° so corners have something to meet.',
        'Split the circle into four arcs with construction lines through the corners, then loft; add Connections if needed.',
        'The solid volume should be close to (height / 6) × (bottom area + 4 × middle-section area + top area).',
      ],
      commonMistakes: mistakes(['A single unsplit circle, producing a twist.', 'Split the circle so the loft has matching vertices.']),
      checklist: checklist(['No twist.', 'Walls {{dim:t}}.'], ['Height and top diameter measured.']),
      evidence: [
        lengthEvidence('height', 'Height', { expected: v.H, absTol: 0.05 }, 'Measure between the end faces.'),
        lengthEvidence('top', 'Top outside diameter', { expected: v.D, absTol: 0.05 }, 'Measure the top circular edge.'),
        volumeRange('solid', 'Solid volume before the shell', est * 0.93, est * 1.07, 'Rollback above the Shell. The exact value depends on how the loft maps points, so a ±7 % range is accepted.'),
      ],
      extensions: ['Offset the round outlet 30 mm sideways so the transition also bends, and add a guide curve to keep the side walls smooth.'],
      solution: 'Square profile on Top, Ø{{dim:D}} circle split into four arcs on a plane {{dim:H}} up, lofted with each corner connected to the matching 45° vertex, then shelled {{dim:t}} with both end faces removed.',
      drawing: {
        views: [
          { name: 'FRONT', items: [['p', [-v.S / 2, 0, v.S / 2, 0, v.D / 2, v.H, -v.D / 2, v.H], true], ['cl', 0, -4, 0, v.H + 4], ['dh', -v.S / 2, 0, v.S / 2, 0, -16, '{S}'], ['dh', -v.D / 2, v.H, v.D / 2, v.H, v.H + 14, 'Ø{D}'], ['dv', v.S / 2, 0, v.S / 2, v.H, v.S / 2 + 16, '{H}']] },
          { name: 'TOP', items: [['r', -v.S / 2, -v.S / 2, v.S, v.S], ['c', 0, 0, v.D / 2], ['l', -v.S / 2, -v.S / 2, v.S / 2, v.S / 2, 'c'], ['l', -v.S / 2, v.S / 2, v.S / 2, -v.S / 2, 'c']] },
        ],
      },
      checks: [check(v.D < v.S * Math.SQRT2 && v.D > v.S * 0.6, 'Circle between the square\'s inscribed and circumscribed sizes keeps the loft gentle.')],
      related: ['lofted-funnel'],
    }),
  );
}

/* P65 ─ Boat Hull with Guide Curves */
{
  const d = dims({
    Lh: L(300, 'Hull length'),
    B: L(100, 'Beam (width) at midship'),
    Dp: L(50, 'Depth at midship'),
    xm: L(150, 'Midship station from the transom'),
    Bt: L(80, 'Transom width'),
    Dt: L(40, 'Transom depth'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'boat-hull',
      title: 'Boat Hull with Guide Curves',
      module: 'curves-and-complex-shapes',
      type: 'part',
      independence: 'partial',
      difficulty: 7,
      minutes: 60,
      summary: 'Section profiles and two guide curves define a smooth hull that closes to a point at the bow.',
      brief:
        'Hulls, car bodies and handles are defined by sections plus a few long curves that run through them: here the keel line and the sheer line. A loft through sections with guide curves follows those lines exactly, and ends at a point for the bow.',
      skills: { practices: ['loft', 'splines', 'planes', 'mirror'] },
      prerequisites: ['duct-transition'],
      learningObjectives: ['Loft through several sections.', 'Control a loft with guide curves.', 'End a loft at a point.'],
      engineeringObjectives: ['Hit the principal dimensions exactly: length, beam and depth.'],
      onshapeConcepts: ['Plane', 'Spline', 'Loft (guides, point profile)', 'Mirror'],
      requirements: [
        'Half hull (symmetric about the Front plane), mirrored at the end.',
        'Transom section {{dim:Bt}} wide × {{dim:Dt}} deep at x = 0; midship section {{dim:B}} × {{dim:Dp}} at x = {{dim:xm}}; bow at a point at x = {{dim:Lh}}.',
        'Keel and sheer guide curves are splines passing through the section corners.',
      ],
      dimensions: d.list,
      constraints: ['Sections are U-shapes: flat deck line on top, curved bottom.'],
      steps: steps(
        ['Milestone 1: sections', 'Transom and midship half-sections on planes at x = 0 and x = {{dim:xm}}; a sketch point at the bow.'],
        ['Milestone 2: guides', 'Keel spline (bottom centerline) and sheer spline (deck edge) through the section corners to the bow point.'],
        ['Milestone 3: loft and mirror', 'Loft transom → midship → bow point with both guides; Mirror about Front; measure.'],
      ),
      hints: [
        'Sections give shape across; guide curves give shape along.',
        'Build sections, then guides that touch every section, then loft.',
        'Loft profiles: transom, midship, bow point; guides: keel and sheer splines.',
        'If the loft fails, a guide does not touch a section exactly. Use Coincident between guide and section points.',
      ],
      commonMistakes: mistakes(['Guides that stop short of the bow point.', 'Every guide must reach the last profile.']),
      checklist: checklist(['Two guide curves used.', 'Mirrored into a full hull.'], ['Length, beam and depth measured.']),
      evidence: [
        lengthEvidence('length', 'Overall length', { expected: v.Lh, absTol: 0.1 }, 'Measure transom to bow.'),
        lengthEvidence('beam', 'Beam at midship (full hull)', { expected: v.B, absTol: 0.1 }, 'Measure across the deck at midship.'),
        lengthEvidence('depth', 'Depth at midship', { expected: v.Dp, absTol: 0.1 }, 'Measure keel to deck at midship.'),
      ],
      extensions: ['Shell the hull 2 mm from the deck and add a flat keel strip with a boundary surface.'],
      solution: 'Half-sections at x = 0 and {{dim:xm}}, a bow point at {{dim:Lh}}, keel and sheer splines through the section corners, lofted with both guides and mirrored about the Front plane.',
      drawing: {
        views: [
          { name: 'PROFILE (GUIDE CURVES)', items: [['p', [0, 0, v.xm, -(v.Dp - v.Dt), v.Lh, 0], false, 't'], ['l', 0, v.Dt, v.Lh, v.Dt], ['l', 0, 0, 0, v.Dt], ['dh', 0, v.Dt, v.Lh, v.Dt, v.Dt + 10, '{Lh}'], ['dh', 0, 0, v.xm, 0, -v.Dp, '{xm}'], ['dv', 0, 0, 0, v.Dt, -10, '{Dt}']] },
          { name: 'MIDSHIP SECTION', items: [['l', -v.B / 2, v.Dp, v.B / 2, v.Dp], ['a', 0, v.Dp, v.B / 2, 180, 360, 't'], ['dh', -v.B / 2, v.Dp, v.B / 2, v.Dp, v.Dp + 8, '{B}'], ['dv', v.B / 2 + 4, 0, v.B / 2 + 4, v.Dp, v.B / 2 + 10, '{Dp}']] },
        ],
      },
      checks: [check(v.Bt < v.B && v.Dt < v.Dp, 'Transom smaller than midship.')],
      related: ['duct-transition'],
    }),
  );
}

/* P66 ─ Independent: Screwdriver Handle */
{
  const d = dims({
    Lh: L(100, 'Handle length'),
    Dmax: L(32, 'Maximum diameter'),
    ferrule: L(12, 'Shaft ferrule diameter'),
    shaft: L(6, 'Shaft bore (hex 6 across flats)'),
    nf: N(6, 'Grip flats'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'screwdriver-handle',
      title: 'Independent: Screwdriver Handle',
      module: 'curves-and-complex-shapes',
      type: 'part',
      independence: 'independent',
      difficulty: 7,
      minutes: 60,
      summary: 'A comfortable, rolling-resistant handle designed from requirements with splines, flats and fillets.',
      brief:
        'Screwdriver handles are round for the palm, have flats so they do not roll, and taper to a ferrule around the shaft. You choose the profile and the feature order; the requirements fix the envelope and the interface.',
      skills: { applies: ['splines', 'revolve', 'circular-pattern', 'advanced-fillets'], practices: ['design-intent'] },
      prerequisites: ['boat-hull'],
      learningObjectives: ['Design a revolved spline profile to an envelope.', 'Combine revolved and patterned features cleanly.'],
      engineeringObjectives: ['Stop rolling on a 15° slope: at least {{dim:nf}} flats.'],
      onshapeConcepts: ['Spline', 'Revolve', 'Extrude (Remove)', 'Circular pattern', 'Fillet'],
      requirements: ['Length {{dim:Lh}}, largest diameter {{dim:Dmax}}, Ø{{dim:ferrule}} ferrule end.', '{{dim:nf}} shallow flats around the grip, equally spaced.', 'Hexagonal bore {{dim:shaft}} across flats, 30 deep, at the ferrule end.', 'No sharp edges anywhere a hand touches.'],
      dimensions: d.list,
      constraints: ['Profile fully defined.'],
      steps: [],
      hints: [
        'Start with the envelope and the interfaces (shaft, ferrule), then shape the grip between them.',
        'Revolve a spline profile, cut one flat, pattern it, then fillet the flat edges.',
        'Revolve → Extrude Remove (one flat) → Circular pattern ({{dim:nf}}) → Hex bore → Fillets.',
        'Fillet the flat edges after patterning so every flat gets the same blend.',
      ],
      commonMistakes: mistakes(['Flats cut deeper than the fillets can blend.', 'Keep flats shallow (about 1 mm).']),
      checklist: checklist(['Profile fully defined.', '{{dim:nf}} flats patterned.', 'No sharp edges.'], ['Onshape link submitted.']),
      evidence: [lengthEvidence('length', 'Overall length', { expected: v.Lh, absTol: 0.1 }, 'Measure end to end.'), lengthEvidence('max', 'Largest diameter', { min: v.Dmax - 1, max: v.Dmax + 0.05 }, 'Measure across the widest round section (flats reduce the across-flats size).'), urlEvidence('document', 'Onshape document link', 'Paste your document link.')],
      extensions: ['Add a wrapped, raised brand name on one flat.'],
      solution: 'A revolved spline profile, Ø{{dim:Dmax}} at the palm tapering to Ø{{dim:ferrule}}; one shallow flat cut with Extrude Remove and patterned {{dim:nf}}×; a hexagonal {{dim:shaft}} AF bore; fillets on the flat edges and both ends.',
      checks: [check(v.nf >= 3, 'At least three flats to stop rolling.')],
      related: ['grip-ribs', 'spline-bottle'],
    }),
  );
}

/* ═══════════════════════════ 3.2 Surface Modeling ═══════════════════════════ */

/* P67 ─ Thin Bowl from a Revolved Surface */
{
  const d = dims({
    R: L(60, 'Inside sphere radius'),
    cap: A(60, 'Cap half-angle from the axis'),
    t: L(2.5, 'Thickness (outward)'),
  });
  const v = d.v;
  const vol = ((2 * PI) / 3) * (1 - cosd(v.cap)) * ((v.R + v.t) ** 3 - v.R ** 3);
  const rim = v.R * sind(v.cap);
  P.push(
    project({
      slug: 'surface-bowl',
      title: 'Thin Bowl from a Revolved Surface',
      module: 'surface-modeling',
      type: 'surface',
      independence: 'guided',
      difficulty: 6,
      minutes: 30,
      summary: 'A surface first, a solid second: revolve an arc as a surface and thicken it.',
      brief:
        'Surfaces have no thickness; they are pure shape. Many products are designed as surfaces and only then given thickness. The simplest example is a bowl: one arc, revolved as a surface, thickened outward. Because it is a spherical shell, you can check it exactly.',
      skills: { introduces: ['surface-basics'], practices: ['revolve', 'sketch-dimensions'] },
      prerequisites: ['screwdriver-handle'],
      learningObjectives: ['Create a surface with Revolve (Surface).', 'Thicken a surface into a solid.', 'Tell surface bodies from solid parts in the Parts list.'],
      engineeringObjectives: ['Uniform {{dim:t}} wall measured normal to the surface.'],
      onshapeConcepts: ['Revolve (Surface)', 'Thicken', 'Parts list (surface bodies)'],
      requirements: ['Inside surface: sphere R{{dim:R}}, cap {{dim:cap}} from the axis (rim Ø {{dim:R}} × 2 × sin {{dim:cap}}).', 'Thickened {{dim:t}} outward.'],
      dimensions: d.list,
      constraints: ['The solid comes from Thicken, not from a revolved closed profile.'],
      steps: steps(
        ['Arc', 'Sketch on **Front**: an arc of radius {{dim:R}} centered on the axis at height {{dim:R}}, from the bottom point on the axis up to {{dim:cap}} away from the axis. Draw the axis as a construction line.'],
        ['Revolve as surface', '**Revolve**, type **Surface**, Full, about the axis. The Parts list shows a surface body, not a part. {{skill:surface-basics}}'],
        ['Thicken', '**Thicken** the surface {{dim:t}}, direction outward (away from the sphere center). Now it is a solid part.'],
        ['Verify', 'Measure the rim diameter of the inside edge and read the volume.'],
      ),
      hints: [
        'A surface is shape without thickness; Thicken adds the thickness.',
        'Revolve the arc as a surface, then thicken outward.',
        'Revolve (Surface, Full), Thicken ({{dim:t}}, outward).',
        'Thicken moves along the surface normals, so the side of the rim points at the sphere center, and the solid is an exact spherical shell segment.',
      ],
      commonMistakes: mistakes(['Thickening inward.', 'The inside radius would become {{dim:R}} − {{dim:t}}; flip the direction.'], ['Revolving a closed profile.', 'That builds a solid directly and skips the surface workflow.']),
      checklist: checklist(['Surface body created first.', 'Thickened outward.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true, help: 'Spherical shell segment: (2π/3)(1 − cos θ)((R + t)³ − R³).' }), lengthEvidence('rim', 'Inside rim diameter', { expected: 2 * rim, absTol: 0.05 }, 'Measure the inner rim edge.')],
      extensions: ['Add a foot ring: a revolved surface band thickened and joined with Boolean.'],
      solution: 'An R{{dim:R}} arc from the pole to {{dim:cap}} off the axis, revolved as a surface and thickened {{dim:t}} outward. The result is a spherical shell segment whose rim edges point at the sphere center.',
      drawing: {
        views: [
          {
            name: 'FRONT (FULL SECTION)',
            items: [
              ['hatch', [...arcPts(0, v.R, v.R, 270 - v.cap, 270 + v.cap, 48), ...arcPts(0, v.R, v.R + v.t, 270 + v.cap, 270 - v.cap, 48)]],
              ['cl', 0, -v.t - 4, 0, v.R + 4],
              ['dr', 0, v.R, v.R, 240, 'R{R}'],
              ['da', 0, v.R, 20, 270, 270 + v.cap, '{cap}'],
              ['cl', 0, v.R, rim, v.R - v.R * cosd(v.cap)],
              ['ld', (v.R + v.t / 2) * sind(-20), v.R - (v.R + v.t / 2) * cosd(20), -v.R - 10, -6, 'THICKNESS {t}'],
            ],
          },
        ],
      },
      checks: [check(v.cap > 0 && v.cap < 90, 'Cap angle below 90° so the bowl opens upward.')],
      related: ['lofted-funnel'],
    }),
  );
}

/* P68 ─ Curved Panel: Overbuild and Trim */
{
  const d = dims({
    R: L(200, 'Cylinder radius'),
    pl: L(100, 'Panel footprint length'),
    pw: L(60, 'Panel footprint width'),
    pr: L(8, 'Footprint corner radius'),
    t: L(2, 'Thickness (outward)'),
  });
  const v = d.v;
  const halfW = (x: number) => {
    const ax = Math.abs(x);
    const edge = v.pl / 2 - v.pr;
    if (ax <= edge) return v.pw / 2;
    const dx = ax - edge;
    return v.pw / 2 - v.pr + Math.sqrt(Math.max(0, v.pr * v.pr - dx * dx));
  };
  const area = simpson((x) => 2 * halfW(x) * (v.R / Math.sqrt(v.R * v.R - x * x)), -v.pl / 2, v.pl / 2, 6000);
  const vol = area * v.t * (1 + v.t / (2 * v.R));
  P.push(
    project({
      slug: 'trimmed-panel',
      title: 'Curved Panel: Overbuild and Trim',
      module: 'surface-modeling',
      type: 'surface',
      independence: 'guided',
      difficulty: 6,
      minutes: 35,
      summary: 'Build the surface too big, trim it to an outline with Split, then thicken it.',
      brief:
        'Surface models are overbuilt and trimmed: make each surface larger than needed, then cut it back with other geometry. Here a cylindrical panel, like the back of a device, is trimmed by a rounded-rectangle outline projected straight down.',
      skills: { introduces: ['surface-trim'], practices: ['surface-basics', 'split', 'sketch-editing'] },
      prerequisites: ['surface-bowl'],
      learningObjectives: ['Overbuild a surface and trim it with Split.', 'Remove unwanted surface pieces.', 'Thicken a trimmed surface.'],
      engineeringObjectives: ['Panel outline seen from above is exactly the {{dim:pl}} × {{dim:pw}} R{{dim:pr}} footprint.'],
      onshapeConcepts: ['Extrude (Surface)', 'Split', 'Delete part', 'Thicken'],
      requirements: ['Cylindrical surface R{{dim:R}}, axis along the panel width.', 'Trimmed to a {{dim:pl}} × {{dim:pw}} R{{dim:pr}} footprint (projected vertically).', 'Thickened {{dim:t}} outward.'],
      dimensions: d.list,
      constraints: ['Trim with Split, not by sketching the curved outline.'],
      steps: steps(
        ['Overbuilt surface', 'Sketch on **Front**: an arc R{{dim:R}}, 140 long, its top point at the origin (center {{dim:R}} below). Extrude as **Surface**, Symmetric 90 mm. It is bigger than the panel on purpose.'],
        ['Trim tool', 'Sketch on **Top**: the {{dim:pl}} × {{dim:pw}} footprint with R{{dim:pr}} corners. Extrude as **Surface** through the cylinder (Symmetric 80 mm).'],
        ['Split', '**Split** the cylindrical surface with the footprint surface. Then **Delete part** the outer piece and the tool surface. {{skill:surface-trim}}'],
        ['Thicken', '**Thicken** the remaining patch {{dim:t}} outward. Read the volume.'],
      ),
      hints: [
        'Surfaces are built too large and trimmed back, the opposite of solid modeling.',
        'Make the cylinder oversize, make a vertical wall from the outline, split one with the other.',
        'Extrude (Surface) ×2, Split, Delete part, Thicken.',
        'Seen from above the patch is the footprint, but its true area is larger because it curves: area element R/√(R² − x²).',
      ],
      commonMistakes: mistakes(['Trying to sketch the curved outline directly.', 'Split produces it exactly from a flat sketch.'], ['Thickening before trimming.', 'Trim first so the thickness follows the final outline.']),
      checklist: checklist(['Surface overbuilt then trimmed.', 'Tool surface removed.'], ['Volume verified.']),
      evidence: [volumeEvidence(vol, { required: true, relTol: 0.004, help: 'The patch area is found by integrating the slope factor over the footprint; thickening outward on a cylinder multiplies area × thickness by (1 + t / 2R).' })],
      extensions: ['Add a second trim: a 20 × 12 camera opening through the patch, cut with another vertical surface.'],
      solution: 'An oversize R{{dim:R}} cylindrical surface is split by a vertical surface extruded from the footprint sketch; the outer piece and the tool are deleted; the patch is thickened {{dim:t}} outward.',
      drawing: {
        views: [
          { name: 'SKETCH (TRIM FOOTPRINT)', items: [['rr', -v.pl / 2, -v.pw / 2, v.pl, v.pw, v.pr], ['dh', -v.pl / 2, -v.pw / 2, v.pl / 2, -v.pw / 2, -v.pw / 2 - 8, '{pl}'], ['dv', v.pl / 2, -v.pw / 2, v.pl / 2, v.pw / 2, v.pl / 2 + 8, '{pw}'], ['dr', v.pl / 2 - v.pr, v.pw / 2 - v.pr, v.pr, 45, 'R{pr}']] },
          { name: 'FRONT', items: [['a', 0, -v.R, v.R, 90 - 14.48, 90 + 14.48], ['a', 0, -v.R, v.R + v.t, 90 - 14.48, 90 + 14.48], ...[90 - 14.48, 90 + 14.48].map((a) => ['l', v.R * cosd(a), -v.R + v.R * sind(a), (v.R + v.t) * cosd(a), -v.R + (v.R + v.t) * sind(a)] as DrawingItem), ['dr', 0, -v.R, v.R, 80, 'R{R}'], ['ld', 20, -1, 60, 14, 'THICKNESS {t} OUTWARD']] },
        ],
      },
      checks: [check(v.pl / 2 < v.R / 2, 'Panel must be well within the cylinder.')],
      related: ['surface-bowl'],
    }),
  );
}

/* P69 ─ Repair a Missing Face: Fill and Enclose */
{
  const d = dims({
    L: L(60, 'Block length'),
    W: L(40, 'Block width'),
    H: L(30, 'Block height'),
    r: L(6, 'Vertical edge fillets'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'fill-and-enclose',
      title: 'Repair a Missing Face: Fill and Enclose',
      module: 'surface-modeling',
      type: 'surface',
      independence: 'guided',
      difficulty: 6,
      minutes: 30,
      summary: 'Open a solid by deleting a face, patch the hole with Fill, and close it back into a solid.',
      brief:
        'Imported models often arrive with a missing or broken face. The repair is a surface workflow: patch the opening with Fill, then Enclose the surfaces back into a solid. Doing it on a block you built yourself lets you prove the repair is exact.',
      skills: { introduces: ['fill', 'enclose'], practices: ['surface-basics', 'fillet'] },
      prerequisites: ['trimmed-panel'],
      learningObjectives: ['Turn a solid into surfaces with Delete face.', 'Patch an opening with Fill.', 'Rebuild a solid with Enclose.'],
      engineeringObjectives: ['The repaired solid must match the original volume exactly.'],
      onshapeConcepts: ['Delete face (Leave open)', 'Fill', 'Enclose', 'Mass properties'],
      requirements: ['Block {{dim:L}} × {{dim:W}} × {{dim:H}} with R{{dim:r}} vertical edges.', 'Top face deleted (left open), then filled and enclosed.'],
      dimensions: d.list,
      constraints: ['The final part is a single solid.'],
      steps: steps(
        ['Block', 'Center point rectangle {{dim:L}} × {{dim:W}} on Top, extrude {{dim:H}}, fillet the four vertical edges R{{dim:r}}. Read the volume.'],
        ['Open it', '**Delete face**: the top face, option **Leave open**. The part becomes a surface body with an open edge loop.'],
        ['Fill', '**Fill**: select the open loop of edges, continuity **Position**. A new surface closes the opening. {{skill:fill}}'],
        ['Enclose', '**Enclose**: select the open body and the fill. A solid part returns. {{skill:enclose}}'],
        ['Verify', 'Read the volume and compare with step 1.'],
      ),
      hints: [
        'A solid is a closed set of faces. Remove one and it becomes surfaces; close it and it is solid again.',
        'Delete the face, patch the hole, enclose.',
        'Delete face (Leave open), Fill (Position), Enclose.',
        'A position-continuity Fill on a flat loop lies flat, so the volume comes back exactly. Tangent continuity would dome it slightly.',
      ],
      commonMistakes: mistakes(['Delete face with Heal.', 'Heal closes the gap automatically; choose Leave open to practise the repair.']),
      checklist: checklist(['Surface body after Delete face.', 'Solid after Enclose.'], ['Volume matches the original.']),
      evidence: [volumeEvidence(rrArea(v.L, v.W, v.r) * v.H, { required: true, help: 'After Enclose. It should equal the block volume from step 1.' })],
      extensions: ['Repeat with Tangent continuity on the Fill and measure how high the dome rises.'],
      solution: 'Delete face (Leave open) turns the block into an open surface body; Fill with position continuity patches the flat opening; Enclose closes both into a solid identical to the original.',
      drawing: { views: [{ name: 'TOP', items: [['rr', -v.L / 2, -v.W / 2, v.L, v.W, v.r], ['dh', -v.L / 2, -v.W / 2, v.L / 2, -v.W / 2, -v.W / 2 - 8, '{L}'], ['dv', v.L / 2, -v.W / 2, v.L / 2, v.W / 2, v.L / 2 + 8, '{W}'], ['dr', v.L / 2 - v.r, v.W / 2 - v.r, v.r, 45, 'R{r}']] }, { name: 'FRONT', items: [['r', -v.L / 2, 0, v.L, v.H], ['dv', v.L / 2, 0, v.L / 2, v.H, v.L / 2 + 8, '{H}']] }] },
      checks: [check(v.r < v.W / 2, 'Fillet smaller than half the width.')],
      related: ['trimmed-panel'],
    }),
  );
}

/* P70 ─ Knob Top with a Boundary Surface */
{
  const d = dims({
    S: L(40, 'Square footprint side'),
    hc: L(12, 'Crown height above the footprint'),
    hb: L(10, 'Base height'),
  });
  const v = d.v;
  // half-angle of the crown arc that runs from one base corner over the top to the other
  const crownAng = (Math.asin(v.S / 2 / (((v.S / 2) ** 2 + v.hc ** 2) / (2 * v.hc))) * 180) / Math.PI;
  const box = v.S * v.S * v.hb;
  P.push(
    project({
      slug: 'boundary-knob',
      title: 'Knob Top with a Boundary Surface',
      module: 'surface-modeling',
      type: 'surface',
      independence: 'partial',
      difficulty: 7,
      minutes: 45,
      summary: 'A domed top defined by its four edges and two crossing curves, closed into a solid knob.',
      brief:
        'When a surface must meet specific edges and pass through specific curves, Boundary surface builds it from curves in two directions. Here a domed knob top spans a square base: four edge arcs and two crossing crown curves.',
      skills: { introduces: ['boundary-surface'], practices: ['fill', 'enclose', 'splines'] },
      prerequisites: ['fill-and-enclose'],
      learningObjectives: ['Build a boundary surface from U and V curves.', 'Close surfaces into a solid.'],
      engineeringObjectives: ['Crown exactly {{dim:hc}} above the edges at the center.'],
      onshapeConcepts: ['Sketch arcs on offset planes', 'Boundary surface', 'Extrude (Surface)', 'Fill', 'Enclose'],
      requirements: ['Square base {{dim:S}} × {{dim:S}} × {{dim:hb}}.', 'Domed top: straight top edges of the base, crown {{dim:hc}} higher at the center, defined by two crossing arcs.', 'One closed solid.'],
      dimensions: d.list,
      constraints: ['The top surface is a single Boundary surface.'],
      steps: steps(
        ['Milestone 1: curves', 'Two crossing arcs on Front and Right through the base top edges\' midpoints, rising {{dim:hc}} at the center.'],
        ['Milestone 2: boundary surface', 'Boundary surface with the square\'s top edges as boundaries and the arcs as interior curves.'],
        ['Milestone 3: close and verify', 'Base side surfaces and bottom, Enclose; measure the total height; read the volume.'],
      ),
      hints: [
        'Describe the dome by its edges and by what happens in the middle.',
        'Use the square\'s top edges in both directions and the two arcs as the crown.',
        'Boundary surface (U: two opposite edges + Front arc; V: the other two + Right arc), then Enclose.',
        'The volume must lie between the plain box and the box plus a full {{dim:hc}}-high prism.',
      ],
      commonMistakes: mistakes(['Arcs that do not touch the edges.', 'Every curve must meet its neighbours exactly.']),
      checklist: checklist(['Single boundary surface on top.', 'One solid.'], ['Total height measured.']),
      evidence: [
        lengthEvidence('height', 'Total height', { expected: v.hb + v.hc, absTol: 0.05 }, 'Measure from the bottom to the crown.'),
        volumeRange('volume', 'Knob volume', box + (v.S * v.S * v.hc) / 3, box + (v.S * v.S * v.hc) * 0.75, 'After Enclose.'),
      ],
      extensions: ['Change the crown curves to splines with curvature-continuous ends and compare zebra stripes.'],
      solution: 'Two crossing arcs, rising {{dim:hc}} at the center, together with the four top edges of the base, define one Boundary surface; with the base walls and bottom it is enclosed into a solid knob.',
      drawing: { views: [{ name: 'FRONT', items: [['r', -v.S / 2, 0, v.S, v.hb], ['a', 0, v.hb - ((v.S / 2) ** 2 - v.hc ** 2) / (2 * v.hc), ((v.S / 2) ** 2 + v.hc ** 2) / (2 * v.hc), 90 - crownAng, 90 + crownAng], ['dh', -v.S / 2, 0, v.S / 2, 0, -8, '{S}'], ['dv', v.S / 2, 0, v.S / 2, v.hb, v.S / 2 + 8, '{hb}'], ['dv', 0, v.hb, 0, v.hb + v.hc, v.S / 2 + 18, '{hc}']] }] },
      checks: [check(v.hc < v.S / 2, 'Crown lower than half the base, so it stays a dome.')],
      related: ['fill-and-enclose'],
    }),
  );
}

/* P71 ─ G1 versus G2: Blending Two Tubes */
{
  const d = dims({
    D: L(20, 'Tube diameter'),
    gap: L(40, 'Gap between the tube ends'),
    off: L(20, 'Sideways offset between the tube axes'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'curvature-blend',
      title: 'G1 versus G2: Blending Two Tubes',
      module: 'surface-modeling',
      type: 'surface',
      independence: 'partial',
      difficulty: 7,
      minutes: 40,
      summary: 'Two blends between offset tubes, one tangent, one curvature continuous, compared with zebra stripes.',
      brief:
        'A tangent blend has no visible edge, but light still shows where curvature jumps. Consumer products and car bodies use curvature-continuous blends for that reason. You will build both and see the difference instead of taking it on faith.',
      skills: { introduces: ['continuity'], practices: ['boundary-surface', 'loft', 'surface-basics'] },
      prerequisites: ['boundary-knob'],
      learningObjectives: ['Set tangent and curvature conditions on blends.', 'Read zebra stripes and curvature combs.'],
      engineeringObjectives: ['A blend whose zebra stripes stay continuous across both joins.'],
      onshapeConcepts: ['Extrude (Surface)', 'Loft or Boundary surface with end conditions', 'Zebra stripes', 'Curvature comb'],
      requirements: ['Two Ø{{dim:D}} tube surfaces, ends {{dim:gap}} apart, axes offset {{dim:off}} sideways.', 'Blend A: tangent to both tubes. Blend B: curvature continuous to both.'],
      dimensions: d.list,
      constraints: ['Keep both blends (suppress one to compare).'],
      steps: steps(
        ['Milestone 1: tubes', 'Two cylindrical surfaces, ends facing each other, {{dim:gap}} apart and {{dim:off}} offset.'],
        ['Milestone 2: two blends', 'Blend A with tangent end conditions, blend B with curvature end conditions.'],
        ['Milestone 3: analyse', 'Zebra stripes ([[Shift+C]]) on each; screenshot or note what you see.'],
      ),
      hints: [
        'Continuity is about what you see in reflections, not only what you feel.',
        'Same geometry, two different end conditions, compare with the same analysis settings.',
        'Loft or Boundary surface between the tube edges with Tangent vs Curvature conditions, then zebra stripes.',
        'Tangent: stripes meet but kink. Curvature: stripes meet and continue smoothly.',
      ],
      commonMistakes: mistakes(['Judging by shaded view alone.', 'Use zebra stripes; shading hides G1 kinks.']),
      checklist: checklist(['Two blends built.', 'Zebra stripes compared.'], ['Written observation in your notes.']),
      evidence: [urlEvidence('document', 'Onshape document link', 'Paste your document link.', false)],
      extensions: ['Repeat with a Fill surface between four tubes meeting at a corner.'],
      solution: 'Two surface tubes with a loft (or boundary surface) between their end edges, built twice: once with tangent end conditions (zebra stripes kink at the joins) and once with curvature end conditions (stripes flow through).',
      drawing: { views: [{ name: 'TOP', items: [['r', -v.gap / 2 - 50, -v.D / 2, 50, v.D], ['r', v.gap / 2, v.off - v.D / 2, 50, v.D], ['cl', -v.gap / 2 - 54, 0, -v.gap / 2 + 4, 0], ['cl', v.gap / 2 - 4, v.off, v.gap / 2 + 54, v.off], ['dh', -v.gap / 2, v.D / 2, v.gap / 2, v.off + v.D / 2, v.off + v.D / 2 + 8, '{gap}'], ['dv', v.gap / 2 + 54, 0, v.gap / 2 + 54, v.off, v.gap / 2 + 62, '{off}'], ['dv', -v.gap / 2 - 50, -v.D / 2, -v.gap / 2 - 50, v.D / 2, -v.gap / 2 - 58, 'Ø{D}']] }] },
      checks: [check(v.off < v.gap, 'Offset smaller than the gap keeps the blend gentle.')],
      related: ['boundary-knob'],
    }),
  );
}

/* P72 ─ Independent: Surface-Modeled Soap Bar */
{
  const d = dims({
    L: L(90, 'Length'),
    W: L(60, 'Width'),
    H: L(25, 'Height'),
  });
  const v = d.v;
  P.push(
    project({
      slug: 'soap-bar-surfaces',
      title: 'Independent: Surface-Modeled Soap Bar',
      module: 'surface-modeling',
      type: 'surface',
      independence: 'independent',
      difficulty: 7,
      minutes: 60,
      summary: 'A soft, pillow-shaped bar modeled with surfaces, enclosed into a solid and embossed.',
      brief:
        'A bar of soap has no flat faces except where it sits. Model it as surfaces (top, bottom and a blended band), close it into a solid, and emboss a simple mark. You choose the surface features; the envelope and the quality bar are fixed.',
      skills: { applies: ['surface-basics', 'boundary-surface', 'enclose', 'continuity'], practices: ['surface-trim', 'fill'] },
      prerequisites: ['curvature-blend'],
      learningObjectives: ['Plan a complete surface model.', 'Close and verify a surface model as a solid.'],
      engineeringObjectives: ['Curvature-continuous transitions everywhere except the flat base.'],
      onshapeConcepts: ['Surface features', 'Enclose', 'Zebra stripes', 'Wrap or Extrude for the mark'],
      requirements: ['Envelope {{dim:L}} × {{dim:W}} × {{dim:H}}.', 'Flat base; everything else smooth (no visible edges in zebra stripes).', 'Embossed or debossed mark on top, 0.8 mm.'],
      dimensions: d.list,
      constraints: ['One solid part at the end.'],
      steps: [],
      hints: [
        'Decide which curves define the shape: outline from above, profile from the side.',
        'Top surface from crossing curves, a flat base, and a band blended between them.',
        'Boundary surface for the top, Fill or Boundary for the band with curvature continuity, Enclose, then emboss.',
        'Check the three envelope dimensions with Measure before embossing.',
      ],
      commonMistakes: mistakes(['Fillets used to fake smoothness.', 'Fillets are fine, but check zebra continuity where they meet the top.']),
      checklist: checklist(['Single solid.', 'Zebra stripes smooth.'], ['Onshape link submitted.']),
      evidence: [
        lengthEvidence('length', 'Length', { expected: v.L, absTol: 0.2 }, 'Measure the longest dimension.'),
        lengthEvidence('width', 'Width', { expected: v.W, absTol: 0.2 }, 'Measure across.'),
        lengthEvidence('height', 'Height', { expected: v.H, absTol: 0.2 }, 'Measure base to top.'),
        urlEvidence('document', 'Onshape document link', 'Paste your document link.'),
      ],
      extensions: ['Configure two sizes (hotel and full size) with a List input.'],
      solution: 'One approach: an elliptical outline on Top, a side profile arc on Front and one on Right; a Boundary surface for the top, a flat Fill for the base, a curvature-continuous blend band, Enclose, and a Wrap or Extrude Remove for the 0.8 mm mark.',
      checks: [check(v.H < v.W && v.W < v.L, 'Proportions of a bar.')],
      related: ['surface-bowl'],
    }),
  );
}

export const level3a = P;
