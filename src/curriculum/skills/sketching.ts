import type { SkillSource } from '../types';

export const sketchingSkills: SkillSource[] = [
  {
    slug: 'sketch-planes',
    category: 'sketching',
    name: 'Sketch planes',
    summary: 'Choosing where a sketch lives: a default plane, a planar face, or a reference plane.',
    tier: 1,
    lesson: {
      explanation:
        'Every sketch lies on a plane. A new Part Studio gives you three default planes, Top, Front and Right, crossing at the origin. You can also sketch directly on any flat face of a part, or on a plane you create.',
      why: 'The plane decides which way a sketch faces and what it is attached to. A sketch on a face moves with that face. A sketch on a default plane stays put no matter how the part changes.',
      whenToUse:
        'Use default planes for base features and anything that should stay tied to the origin. Sketch on a face when a feature clearly belongs to that face, such as a pocket in the top of a block.',
      whenNotToUse:
        'Avoid sketching on faces that later features may delete or split (for example a face that a fillet or shell will consume). The sketch then loses its plane and fails.',
      commonMistakes: [
        'Sketching a side profile on the Top plane, then wondering why the extrude grows sideways.',
        'Sketching on a face that is later removed by Shell, which breaks every downstream feature.',
      ],
      miniExercise:
        'Start three sketches, one on each default plane, and draw a circle in each. Rotate the view and note which direction each sketch faces.',
      guidedExample: [
        'Press Shift+S and click the Front plane in the feature list.',
        'Press N to look straight at the sketch.',
        'Draw anything, close the sketch, then rotate the view with right-drag to see it in 3D.',
      ],
      advancedApplication:
        'In larger models, deliberately choose default planes or layout sketches as parents so that face edits cannot ripple through half the feature list.',
      onshapeLocation: 'Part Studio toolbar → Sketch (Shift+S), then select a plane or planar face.',
      minutes: 5,
    },
  },
  {
    slug: 'lines-rectangles',
    category: 'sketching',
    name: 'Lines and rectangles',
    summary: 'The Line, Corner rectangle and Center point rectangle tools.',
    tier: 1,
    lesson: {
      explanation:
        'Line (L) draws connected segments: click, click, click. Corner rectangle (G) draws a rectangle from two opposite corners. Center point rectangle (R) draws one outward from its center, which is ideal for parts that are symmetric about the origin.',
      why: 'Most mechanical profiles are built from straight segments. Picking the right tool saves constraints: a rectangle already carries horizontal, vertical and parallel relationships.',
      whenToUse:
        'Rectangles for plates and blocks; center point rectangles when the part is symmetric; lines for L-shapes, wedges and any irregular profile.',
      whenNotToUse:
        'Do not build a symmetric plate from a corner rectangle placed "about in the middle". It will never be truly centered unless you constrain it.',
      commonMistakes: [
        'Starting a rectangle slightly off the origin, which leaves it under-defined.',
        'Drawing lines that almost meet. Onshape treats the gap as open and the region will not extrude.',
      ],
      miniExercise: 'Draw a 60 × 40 center point rectangle on the origin and fully define it with two dimensions.',
      guidedExample: [
        'Press R, click the origin, click anywhere up and to the right.',
        'Press D, click the top edge, place the dimension, type 60.',
        'Click the side edge, type 40. The lines turn black.',
      ],
      advancedApplication:
        'Line chains can switch into tangent arcs mid-stroke (Shift+A), letting you draw slots, hooks and cam profiles in one pass.',
      onshapeLocation: 'Sketch toolbar → Line (L), Corner rectangle (G), Center point rectangle (R).',
      minutes: 5,
    },
  },
  {
    slug: 'circles-arcs',
    category: 'sketching',
    name: 'Circles and arcs',
    summary: 'Center point circle, 3-point arc, tangent arc and center point arc.',
    tier: 1,
    lesson: {
      explanation:
        'Center point circle (C) needs a center and a size. 3-point arc (A) passes through a start, an end and a third point. Tangent arc leaves the end of existing geometry smoothly. Center point arc starts from a known center.',
      why: 'Holes, bosses, rounded ends and revolve profiles are all arcs and circles. Choosing the matching arc tool means fewer constraints to add afterwards.',
      whenToUse:
        'Use tangent arcs for smooth transitions such as J-hooks and slots. Use center point arcs when the center must sit on an axis, like the dome of a knob.',
      whenNotToUse:
        'Do not approximate a smooth curve with many short arcs. Use a spline, or rethink the shape.',
      commonMistakes: [
        'Leaving an arc center floating when it should sit on an axis or line, which leaves the profile under-defined.',
        'Drawing a 3-point arc where a tangent arc was intended, which creates a visible kink.',
      ],
      miniExercise: 'Draw a line, then continue with a tangent arc and another line to make a J shape.',
      guidedExample: [
        'Press L and draw a vertical line.',
        'Without leaving the tool, press Shift+A and sweep a half circle.',
        'Press Shift+A again and finish with a straight line.',
      ],
      advancedApplication: 'Concentric arcs with a thickness dimension define constant-wall curved parts such as hooks and clips.',
      onshapeLocation: 'Sketch toolbar → Circle (C) and the arc drop-down: 3-point arc (A), Tangent arc, Center point arc.',
      minutes: 6,
    },
  },
  {
    slug: 'slots-polygons',
    category: 'sketching',
    name: 'Slots, polygons and ellipses',
    summary: 'Specialized sketch tools for common mechanical shapes.',
    tier: 1,
    lesson: {
      explanation:
        'Slot draws two semicircles joined by lines around a construction centerline. Inscribed and circumscribed polygons build regular polygons around a construction circle. Ellipse draws an ellipse from a center and two radii.',
      why: 'These shapes appear constantly (adjustment slots, hex nuts, elliptical openings), and the dedicated tools create them already constrained.',
      whenToUse:
        'Slots for adjustable mounting holes; circumscribed polygons for hex nuts and keys, where the across-flats size equals the circle diameter; ellipses for openings and cams.',
      whenNotToUse:
        'Do not use an inscribed polygon for a hex nut unless you want to dimension across corners. Standards specify across flats.',
      commonMistakes: [
        'Dimensioning a slot by its overall length when the drawing gives center-to-center length.',
        'Letting a polygon spin freely. Lock one edge horizontal or vertical.',
      ],
      miniExercise: 'Draw a circumscribed hexagon with 16 mm across flats and lock its rotation.',
      guidedExample: [
        'Choose Circumscribed polygon, click the origin, drag outwards.',
        'Dimension the dashed circle Ø16.',
        'Select a flat edge and press H.',
      ],
      advancedApplication: 'Configurable fastener families drive polygon and slot sizes from a table of standard values.',
      onshapeLocation: 'Sketch toolbar → Slot, polygon drop-down (Inscribed / Circumscribed polygon), Ellipse.',
      minutes: 5,
    },
  },
  {
    slug: 'sketch-dimensions',
    category: 'sketching',
    name: 'Sketch dimensions',
    summary: 'Linear, diameter, radius and angle dimensions, including expressions.',
    tier: 1,
    lesson: {
      explanation:
        'The Dimension tool (D) reads what you click: a line gives a length, two lines give a distance or an angle, a circle gives a diameter. Dimension fields accept units ("1 in") and expressions ("40/2", "#width + 5").',
      why: 'Dimensions turn an approximate sketch into an exact one. They are also the handles you edit later, so they should be the numbers a designer would want to change.',
      whenToUse: 'Dimension sizes and positions that come from requirements: overall sizes, hole locations, clearances.',
      whenNotToUse:
        'Do not dimension something a constraint already fixes (it turns red), and avoid chains of small dimensions when one overall dimension expresses the intent.',
      commonMistakes: [
        'Dimensioning hole positions from the nearest edge when the requirement is spacing between holes.',
        'Typing a derived value (e.g. 18.48) instead of letting geometry calculate it.',
      ],
      miniExercise: 'Dimension a line, a circle and the angle between two lines in one sketch.',
      guidedExample: [
        'Press D and click a circle: a diameter appears.',
        'Click two non-parallel lines: an angle appears.',
        'In any field, type 25.4 mm or 1 in and check both give the same length.',
      ],
      advancedApplication: 'Expression-driven dimensions (#pitch * 3) let a single variable change a whole layout.',
      onshapeLocation: 'Sketch toolbar → Dimension (D).',
      minutes: 6,
    },
  },
  {
    slug: 'construction-geometry',
    category: 'sketching',
    name: 'Construction geometry',
    summary: 'Dashed reference geometry that guides a sketch without becoming part of a profile.',
    tier: 1,
    lesson: {
      explanation:
        'Construction geometry (Q) looks dashed. It can be constrained and dimensioned like normal geometry, but it never forms regions, so it never becomes material.',
      why: 'Centerlines, bolt circles and symmetry lines express intent that has no physical edge. Without them you end up with awkward dimensions from arbitrary edges.',
      whenToUse:
        'Symmetry axes, revolve axes, bolt circles, angle references, and "skeleton" lines that several profile elements hang from.',
      whenNotToUse: 'Do not leave stray construction lines that nothing references. They clutter the sketch and confuse later edits.',
      commonMistakes: [
        'Forgetting to toggle construction mode off (Q again), so the next real line is dashed.',
        'Using a construction circle as a hole and wondering why the extrude ignores it.',
      ],
      miniExercise: 'Place four hole centers on a Ø50 construction circle, 90° apart, using one diameter and one angle.',
      guidedExample: [
        'Press Q, then C, and draw a circle on the origin. Dimension it Ø50.',
        'Press Q to leave construction mode.',
        'Draw a small circle with its center coincident to the construction circle.',
      ],
      advancedApplication: 'Layout sketches are mostly construction geometry: a skeleton that many features and parts reference.',
      onshapeLocation: 'Sketch toolbar → Construction (Q), or select geometry and press Q to convert it.',
      minutes: 5,
    },
  },
  {
    slug: 'sketch-editing',
    category: 'sketching',
    name: 'Trim, extend, offset and sketch fillet',
    summary: 'Editing tools that turn rough geometry into clean, closed profiles.',
    tier: 1,
    lesson: {
      explanation:
        'Trim (M) deletes the segment of a curve between intersections. Extend (X) lengthens a curve to the next one. Offset (O) copies curves at a constant distance and keeps them linked. Sketch fillet (Shift+F inside a sketch) rounds a sketch corner with a tangent arc.',
      why: 'Profiles often start as overlapping simple shapes. Trimming and offsetting turn them into one clean loop, and linked offsets keep constant wall thicknesses when the original changes.',
      whenToUse:
        'Offset for frames, walls and gaskets; trim after sketching overlapping shapes; sketch fillets for rounded corners that belong to a 2D outline.',
      whenNotToUse:
        'Prefer the 3D Fillet feature to rounding in the sketch when the round is a finishing detail. Sketch fillets make profiles harder to edit and can block later features.',
      commonMistakes: [
        'Trimming away a segment that a dimension referenced, which deletes the dimension too.',
        'Offsetting in the wrong direction. Watch the preview arrow and flip it before confirming.',
      ],
      miniExercise: 'Draw two overlapping rectangles in an L shape and trim them into a single outline.',
      guidedExample: [
        'Draw two overlapping rectangles.',
        'Press M and drag the cursor across the internal segments.',
        'Check that one closed region remains.',
      ],
      advancedApplication: 'Offsetting projected edges (Use + Offset) builds lids, gaskets and lips that follow a housing automatically.',
      onshapeLocation: 'Sketch toolbar → Trim (M), Extend (X), Offset (O), Sketch fillet (Shift+F while sketching).',
      minutes: 6,
    },
  },
  {
    slug: 'sketch-mirror-pattern',
    category: 'sketching',
    name: 'Sketch mirror and sketch patterns',
    summary: 'Repeating geometry inside a sketch across a line or around a point.',
    tier: 2,
    lesson: {
      explanation:
        'Sketch mirror copies selected sketch entities across a line and adds symmetry. Sketch linear and circular patterns repeat entities inside the same sketch.',
      why: 'Profiles such as stars, gear teeth and symmetric brackets only need one piece to be drawn and constrained. The rest follows.',
      whenToUse: 'When the repetition is part of a single 2D profile (for example a star outline or a splined shaft cross-section).',
      whenNotToUse:
        'When the repeated thing is a 3D feature (holes, ribs, bosses), use a feature pattern instead. It is lighter and easier to change.',
      commonMistakes: [
        'Selecting entities before the mirror line when the tool expects the line first.',
        'Patterned segments that overlap but are not coincident, so the region never closes.',
      ],
      miniExercise: 'Draw one arm of a five-point star, mirror it, then circular-pattern it five times.',
      guidedExample: [
        'Draw a vertical construction line through the origin.',
        'Draw one line from the tip down to the inner point and mirror it across the construction line.',
        'Circular pattern both lines about the origin, 5 instances.',
      ],
      advancedApplication: 'Parametric profiles such as spline shafts combine a mirrored tooth with a patterned count driven by a variable.',
      onshapeLocation: 'Sketch toolbar → Mirror; Linear pattern and Circular pattern in the sketch toolbar.',
      minutes: 6,
    },
  },
  {
    slug: 'use-project',
    category: 'sketching',
    name: 'Use (project and convert)',
    summary: 'Projecting existing edges into a sketch so they stay linked.',
    tier: 2,
    lesson: {
      explanation:
        'Use (U) projects selected edges, faces or sketch curves onto the active sketch plane. The projected geometry updates when the source changes.',
      why: 'It lets one feature follow another exactly: a lid follows its box, a gasket follows its groove, a cutout follows a component outline.',
      whenToUse: 'When new geometry must match existing geometry exactly, now and after future edits.',
      whenNotToUse:
        'Avoid projecting from features that may be deleted or heavily edited later. Prefer projecting from stable layout sketches.',
      commonMistakes: [
        'Projecting a whole face when only one edge was needed, which adds many unwanted curves.',
        'Deleting the source feature and breaking every sketch that used it.',
      ],
      miniExercise: 'Sketch on the top of a block, Use its outline, and offset it 2 mm inward to make a pocket.',
      guidedExample: [
        'Start a sketch on the top face.',
        'Press U and click the face: its boundary is projected.',
        'Offset the projected loop 2 mm inward and extrude-remove the ring or the inner region.',
      ],
      advancedApplication: 'Top-down design relies on Use to pull layout geometry into each part so that every part updates together.',
      onshapeLocation: 'Sketch toolbar → Use (U).',
      minutes: 5,
    },
  },
  {
    slug: 'splines',
    category: 'sketching',
    name: 'Splines and freeform curves',
    summary: 'Smooth curves for ergonomic and aesthetic shapes.',
    tier: 3,
    lesson: {
      explanation:
        'A spline passes through (or is controlled by) points you place. Its shape can be tuned with handles for tangency and curvature at the ends.',
      why: 'Handles, grips and product shells rarely consist of lines and arcs. Splines describe flowing shapes with few control points.',
      whenToUse: 'For ergonomic profiles, guide curves for lofts, and sweep paths that must look smooth.',
      whenNotToUse: 'When the design is really lines and arcs. Machined parts are easier to specify and inspect with standard geometry.',
      commonMistakes: [
        'Adding too many points, which produces wavy curves and poor surfaces.',
        'Leaving end tangency unconstrained, so the spline kinks where it meets other geometry.',
      ],
      miniExercise: 'Draw a 4-point spline, then make its end tangent to a line and inspect the result with curvature analysis.',
      guidedExample: [
        'Pick Spline and click four points, double-clicking the last.',
        'Select the spline end and a neighbouring line and press T.',
        'Drag interior points and watch how few points you actually need.',
      ],
      advancedApplication: 'Curvature-continuous (G2) spline networks feed boundary surfaces for consumer-product shells.',
      onshapeLocation: 'Sketch toolbar → Spline.',
      minutes: 6,
    },
  },
  {
    slug: 'sketch-text',
    category: 'sketching',
    name: 'Sketch text',
    summary: 'Text as sketch regions for embossing, engraving and wrapping.',
    tier: 1,
    lesson: {
      explanation: 'The Text tool creates text inside a box you place. Each letter becomes a set of regions that features can extrude or cut.',
      why: 'Part numbers, labels and logos are functional: they identify parts and orientation during assembly and maintenance.',
      whenToUse: 'Raised or engraved markings, name plates, and text to wrap around cylinders.',
      whenNotToUse: 'Avoid tiny text on 3D-printed parts. Below about 1 mm stroke width it will not print cleanly.',
      commonMistakes: [
        'Selecting only some letter regions when extruding, leaving letters missing.',
        'Engraving text with islands (O, A, B), where the inner pieces fall out. Use a stencil font or emboss instead.',
      ],
      miniExercise: 'Emboss your initials 1 mm on a plate and engrave the part number 0.5 mm on the back.',
      guidedExample: ['Sketch on a face.', 'Choose Text and click two points for the box.', 'Type, choose a font, then extrude the letter regions.'],
      advancedApplication: 'Configuration-driven text, such as part numbers from a table, marks each variant of a part family automatically.',
      onshapeLocation: 'Sketch toolbar → Text.',
      minutes: 4,
    },
  },
];

export const constraintSkills: SkillSource[] = [
  {
    slug: 'coincident',
    category: 'constraints',
    name: 'Coincident',
    summary: 'Making points meet, or putting a point on a curve.',
    tier: 1,
    lesson: {
      explanation:
        'Coincident (I) forces two points to share a location, or a point to lie on a line or curve. Onshape adds coincident constraints automatically when you click existing geometry while drawing.',
      why: 'Closed profiles need their endpoints to meet exactly. Anchoring to the origin through coincidence is the first step towards a fully defined sketch.',
      whenToUse: 'Anchoring geometry to the origin, closing profiles, and placing centers on construction lines.',
      whenNotToUse: 'Do not force coincidence where the design needs a gap or clearance. Use a dimension instead.',
      commonMistakes: [
        'Endpoints that look connected but are not, so the region does not form.',
        'Accidental auto-coincidence with nearby geometry while sketching.',
      ],
      miniExercise: 'Draw a circle away from the origin, then make its center coincident with the origin.',
      guidedExample: ['Draw a circle anywhere.', 'Select its center and the origin.', 'Press I. The circle jumps to the origin.'],
      advancedApplication: 'Coincident-to-curve constraints let points slide along a path, which is useful for mechanism layout sketches.',
      onshapeLocation: 'Sketch constraints → Coincident (I).',
      minutes: 3,
    },
  },
  {
    slug: 'horizontal-vertical',
    category: 'constraints',
    name: 'Horizontal and vertical',
    summary: 'Aligning lines and points with the sketch axes.',
    tier: 1,
    lesson: {
      explanation:
        'Horizontal (H) and Vertical (V) apply to a line or to a pair of points. Onshape often infers them while you draw. Watch for the small H/V icons.',
      why: 'Aligning geometry with the sketch axes removes rotational freedom, and aligning points (such as hole centers) expresses "these are level" without extra dimensions.',
      whenToUse: 'Edges of orthogonal parts; lining up hole centers with each other or with the origin.',
      whenNotToUse: 'Tilted features. Use an angle dimension, parallel or perpendicular instead.',
      commonMistakes: [
        'A line that is nearly horizontal but unconstrained, so it tilts when dragged.',
        'Adding H to a line that is already parallel to a horizontal line, which over-defines it.',
      ],
      miniExercise: 'Line up three circle centers horizontally with the origin using only H constraints.',
      guidedExample: ['Select a circle center and the origin.', 'Press H.', 'Repeat for the other circles.'],
      advancedApplication: 'Point-to-point horizontal and vertical constraints build clean hole grids that survive resizing.',
      onshapeLocation: 'Sketch constraints → Horizontal (H), Vertical (V).',
      minutes: 3,
    },
  },
  {
    slug: 'parallel-perpendicular',
    category: 'constraints',
    name: 'Parallel and perpendicular',
    summary: 'Relating lines to each other rather than to the sketch axes.',
    tier: 1,
    lesson: {
      explanation: 'Parallel (B) keeps lines parallel; Perpendicular (Shift+L) keeps them at 90°. Both work regardless of the lines\' angle to the sketch axes.',
      why: 'Angled features, such as a tilted backrest or a sloped rib, still have internal right angles and parallel walls. These constraints express that without extra angle dimensions.',
      whenToUse: 'Constant-thickness walls at an angle, square ends on tilted members.',
      whenNotToUse: 'When both lines are already horizontal or vertical. H and V are clearer.',
      commonMistakes: ['Adding an angle dimension on top of a perpendicular constraint, which over-defines the sketch.', 'Using parallel when the walls should taper.'],
      miniExercise: 'Draw a bar tilted at 30° with a constant 6 mm thickness using one angle, one parallel and one distance.',
      guidedExample: ['Draw two lines roughly parallel.', 'Select both and press B.', 'Dimension the distance between them.'],
      advancedApplication: 'Linkage layout sketches use perpendicular and parallel constraints to model link geometry at any angle.',
      onshapeLocation: 'Sketch constraints → Parallel (B), Perpendicular (Shift+L).',
      minutes: 3,
    },
  },
  {
    slug: 'tangent',
    category: 'constraints',
    name: 'Tangent',
    summary: 'Smooth, single-point contact between lines, arcs and curves.',
    tier: 1,
    lesson: {
      explanation: 'Tangent (T) makes a line or arc touch a curve at exactly one point with matching direction, so there is no kink.',
      why: 'Tangency is how you describe smooth outlines: wrench handles, cam profiles, belt paths, slots.',
      whenToUse: 'Lines joining two circles, arcs blending into lines, belt and chain path layouts.',
      whenNotToUse: 'When you need a sharp transition or a specific contact angle.',
      commonMistakes: [
        'Applying tangent to the wrong side of a circle, which produces a crossing outline. Drag the geometry near its intended place first.',
        'Adding a redundant dimension that conflicts with a tangency.',
      ],
      miniExercise: 'Join two circles of different sizes with two tangent lines and trim the inner arcs.',
      guidedExample: ['Draw two circles.', 'Draw a line from near the top of one to near the top of the other.', 'Select the line and a circle, press T; repeat for the other circle.'],
      advancedApplication: 'Belt-drive layouts use tangent lines between pulley pitch circles to find belt length and wrap angle.',
      onshapeLocation: 'Sketch constraints → Tangent (T).',
      minutes: 4,
    },
  },
  {
    slug: 'equal',
    category: 'constraints',
    name: 'Equal',
    summary: 'Making several lengths or radii the same with one dimension.',
    tier: 1,
    lesson: {
      explanation: 'Equal (E) forces selected lines to the same length or selected circles and arcs to the same radius.',
      why: 'Repeated features that must match (four mounting holes, equal wall thicknesses) should be driven by one number, not four.',
      whenToUse: 'Identical holes, equal legs, equal wall thickness lines.',
      whenNotToUse: 'When sizes only happen to match today but could diverge. Then they deserve separate dimensions.',
      commonMistakes: ['Dimensioning each of the equal items anyway, which over-defines the sketch.', 'Selecting a line and an arc together. Equal needs the same kind of entity.'],
      miniExercise: 'Make four circles equal and drive them all with one Ø5.5 dimension.',
      guidedExample: ['Draw four circles.', 'Select all four and press E.', 'Dimension one of them.'],
      advancedApplication: 'Equal constraints in sketches combine with variables to make whole hole patterns configurable.',
      onshapeLocation: 'Sketch constraints → Equal (E).',
      minutes: 3,
    },
  },
  {
    slug: 'concentric-midpoint',
    category: 'constraints',
    name: 'Concentric and midpoint',
    summary: 'Sharing centers and centering points on lines.',
    tier: 1,
    lesson: {
      explanation:
        'Concentric (Shift+O) gives circles and arcs a shared center, including with circular edges of existing parts. Midpoint (Shift+M) places a point at the middle of a line.',
      why: 'Bores centered on bosses and features centered on edges are fundamental intents. These constraints keep them centered through every change.',
      whenToUse: 'Holes in bosses, counterbores, washers; centering a feature on an edge.',
      whenNotToUse: 'When a feature is deliberately offset (eccentric) or located from a datum edge by a specified distance.',
      commonMistakes: ['Eyeballing a hole "in the middle" instead of constraining it.', 'Making an arc concentric when it should be tangent.'],
      miniExercise: 'Sketch on the top face of a cylinder and make a new circle concentric with its edge.',
      guidedExample: ['Sketch on the face.', 'Draw a circle anywhere.', 'Select it and the circular edge, press Shift+O.'],
      advancedApplication: 'Concentricity to projected edges keeps shafts, bores and bearings aligned across parts in top-down designs.',
      onshapeLocation: 'Sketch constraints → Concentric (Shift+O), Midpoint (Shift+M).',
      minutes: 3,
    },
  },
  {
    slug: 'symmetric',
    category: 'constraints',
    name: 'Symmetric',
    summary: 'Mirroring two entities about a line.',
    tier: 1,
    lesson: {
      explanation: 'Symmetric (Shift+Q) makes two points or two curves mirror images about a line, usually a construction centerline.',
      why: 'Symmetry is one of the most common design intents. It halves the number of dimensions and keeps a part balanced as it changes size.',
      whenToUse: 'Hole pairs, slots, profiles that must stay centered on a plate or axis.',
      whenNotToUse: 'When features are intentionally asymmetric. Do not force symmetry to save a dimension.',
      commonMistakes: ['Forgetting to select the symmetry line last.', 'Using symmetric with a line that is not itself fixed, so everything still slides.'],
      miniExercise: 'Place two holes symmetric about the vertical axis of a plate and drive their spacing with one dimension.',
      guidedExample: ['Draw a vertical construction line through the origin.', 'Select both hole centers, then the line.', 'Press Shift+Q and dimension the spacing.'],
      advancedApplication: 'Symmetric sketches built on the default planes make Mirror features trivial and robust later on.',
      onshapeLocation: 'Sketch constraints → Symmetric (Shift+Q).',
      minutes: 4,
    },
  },
  {
    slug: 'fully-constrained',
    category: 'constraints',
    name: 'Fully constrained sketches',
    summary: 'Reading sketch state and removing every degree of freedom.',
    tier: 1,
    lesson: {
      explanation:
        'Onshape colours sketch geometry by state: blue means under-defined (it can still move), black means fully defined, red means over-defined (conflicting rules). A fully constrained sketch has every position and size decided by constraints and dimensions.',
      why: 'An under-defined sketch can shift silently when you edit something upstream, moving holes and breaking features. A fully defined sketch changes only the way you intended.',
      whenToUse: 'Always, before leaving a sketch that drives real geometry.',
      whenNotToUse:
        'Quick throwaway studies are the only exception, and even those tend to become real parts. Build the habit early.',
      commonMistakes: [
        'Deleting red dimensions at random instead of finding which relationship duplicates another.',
        'Adding Fix to silence blue geometry, which hides the missing intent.',
      ],
      miniExercise: 'Take a sketch with blue geometry and drag each blue element to discover which dimension or constraint is missing.',
      guidedExample: [
        'Drag a blue line and watch how it moves: along X, Y or by rotating.',
        'Add the constraint or dimension that removes exactly that motion.',
        'Repeat until everything is black.',
      ],
      advancedApplication:
        'In robust models, the choice of which dimensions make a sketch fully defined is the design intent itself. Engineers review it the way they review a drawing.',
      onshapeLocation: 'Visible in any sketch: blue, black and red geometry.',
      minutes: 7,
    },
  },
  {
    slug: 'pierce',
    category: 'constraints',
    name: 'Pierce',
    summary: 'Locating a sketch point where a 3D curve passes through the sketch plane.',
    tier: 2,
    lesson: {
      explanation: 'Pierce (Shift+G) constrains a sketch point to the location where a curve or edge crosses the sketch plane.',
      why: 'Sweep profiles must sit exactly on their path. Pierce ties the profile center to the path so both update together.',
      whenToUse: 'Sweep profiles, loft guide attachment, and any sketch that must follow a 3D curve.',
      whenNotToUse: 'When the curve lies in the sketch plane. Use coincident instead.',
      commonMistakes: ['Choosing a sketch plane that the path never crosses.', 'Piercing to the wrong edge when several curves pass nearby.'],
      miniExercise: 'Create a plane normal to a path, sketch a circle on it, and pierce its center to the path.',
      guidedExample: ['Create the plane with Plane → Curve point.', 'Draw a circle on it.', 'Select its center and the path, press Shift+G.'],
      advancedApplication: 'Pierced profiles on multiple planes along a spline path let lofts follow complex routes.',
      onshapeLocation: 'Sketch constraints → Pierce (Shift+G).',
      minutes: 4,
    },
  },
];
