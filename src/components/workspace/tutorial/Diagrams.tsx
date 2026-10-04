import s from './tutorial.module.css';

/**
 * A plain schematic of Onshape's Part Studio screen: where things are, not what they look
 * like pixel for pixel. A new document starts with the tabs "Part Studio 1" and "Assembly 1",
 * and a new part is called "Part 1".
 */
export function OnshapeScreen({ focus }: { focus: 'tabs' | 'screen' }) {
  const on = (area: 'toolbar' | 'features' | 'graphics' | 'cube' | 'tabs') => (focus === 'screen' ? area !== 'tabs' : area === 'tabs');
  const cls = (area: Parameters<typeof on>[0]) => (on(area) ? `${s.area} ${s.areaOn}` : s.area);
  return (
    <figure className={s.diagram}>
      <svg
        viewBox="0 0 320 206"
        role="img"
        aria-label={focus === 'tabs' ? 'Onshape document: tabs along the bottom' : 'Onshape Part Studio: toolbar, Feature list, graphics area and view cube'}
      >
        <rect className={s.frame} x="0.5" y="0.5" width="319" height="205" rx="6" />
        {/* document bar */}
        <text className={s.small} x="10" y="13">
          ☰ P-001 Keychain Tag
        </text>
        <line className={s.rule} x1="0" y1="19" x2="320" y2="19" />
        {/* toolbar */}
        <g className={cls('toolbar')}>
          <rect x="4" y="22" width="312" height="15" rx="3" />
          {['Sketch', 'Extrude', 'Revolve', 'Fillet', 'Chamfer'].map((t, i) => (
            <text key={t} className={s.small} x={12 + i * 44} y="32.5">
              {t}
            </text>
          ))}
        </g>
        {/* feature list and parts list */}
        <g className={cls('features')}>
          <rect x="4" y="41" width="84" height="138" rx="3" />
          <text className={s.head} x="10" y="53">
            Features
          </text>
          {['Origin', 'Top', 'Front', 'Right', 'Sketch 1', 'Extrude 1'].map((t, i) => (
            <text key={t} className={s.small} x="14" y={66 + i * 11}>
              {t}
            </text>
          ))}
          <line className={s.rule} x1="8" y1="137" x2="84" y2="137" />
          <text className={s.head} x="10" y="149">
            Parts (1)
          </text>
          <text className={s.small} x="14" y="162">
            Part 1
          </text>
        </g>
        {/* graphics area with the part */}
        <g className={cls('graphics')}>
          <rect x="92" y="41" width="224" height="138" rx="3" />
          <path className={s.part} d="M150 128 L228 104 L262 118 L184 142 Z M150 128 V134 L184 148 V142 M184 148 L262 124 V118" />
          <ellipse className={s.part} cx="166" cy="129" rx="5" ry="3" />
        </g>
        <g className={cls('cube')}>
          <rect x="284" y="47" width="24" height="24" rx="2" />
          <text className={s.tiny} x="296" y="62" textAnchor="middle">
            TOP
          </text>
        </g>
        {/* tabs */}
        <g className={cls('tabs')}>
          <rect x="4" y="183" width="312" height="19" rx="3" />
          <rect className={s.tabOn} x="10" y="186" width="66" height="13" rx="2" />
          <text className={s.small} x="16" y="195.5">
            Part Studio 1
          </text>
          <text className={s.small} x="86" y="195.5">
            Assembly 1
          </text>
        </g>
        {focus === 'screen' ? (
          <g className={s.callouts}>
            {[
              [268, 29.5, '1'],
              [76, 50, '2'],
              [205, 66, '3'],
              [276, 59, '4'],
            ].map(([x, y, n]) => (
              <g key={n}>
                <circle cx={x} cy={y} r="6.5" />
                <text x={x} y={Number(y) + 3} textAnchor="middle">
                  {n}
                </text>
              </g>
            ))}
          </g>
        ) : null}
      </svg>
      {focus === 'screen' ? (
        <figcaption>
          <ol className={s.legend}>
            <li>Toolbar: Sketch, Extrude and the other features</li>
            <li>Feature list, with the Parts list under it</li>
            <li>Graphics area: your model</li>
            <li>View cube</li>
          </ol>
        </figcaption>
      ) : (
        <figcaption className={s.caption}>A new document starts with a Part Studio tab and an Assembly tab.</figcaption>
      )}
    </figure>
  );
}

/** The demonstration's Feature list, with the extrude depth as an editable number. */
export function FeatureList({ depth, onDepth }: { depth: number; onDepth: (mm: number) => void }) {
  return (
    <div className={s.features}>
      <div className={s.featuresHead}>Feature list</div>
      <ul>
        <li className={s.dimmed}>Origin</li>
        <li className={s.dimmed}>Top · Front · Right</li>
        <li>Sketch 1</li>
        <li>
          Extrude 1
          <label className={s.depth}>
            <span>Depth</span>
            <input type="range" min={1} max={10} step={0.5} value={depth} onChange={(e) => onDepth(Number(e.target.value))} aria-label="Extrude 1 depth in millimetres" />
            <output className="num">{depth} mm</output>
          </label>
        </li>
      </ul>
    </div>
  );
}

export function Workflow() {
  return (
    <ol className={s.workflow}>
      <li>Create a document and set the units to millimetres.</li>
      <li>Click Sketch (Shift+S) and pick a plane.</li>
      <li>Draw the shape, then add dimensions until every line is black.</li>
      <li>Click the green check to finish the sketch.</li>
      <li>Extrude (Shift+E) the region into a solid.</li>
      <li>Check the part with Measure and Mass properties.</li>
    </ol>
  );
}
