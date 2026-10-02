/**
 * The drawing frame around every page, like an ISO 5457 sheet: a plain margin with a
 * trim line, the drawing border, and zone markers (numbers across, letters down).
 * Purely decorative; content scrolls inside the border. Styles live in globals.css.
 */
const COLUMNS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function SheetFrame() {
  return (
    <div className="sheet-frame" aria-hidden="true">
      <div className="sheet-mat" />
      <div className="sheet-trim" />
      <div className="sheet-band top">
        {COLUMNS.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <div className="sheet-band bottom">
        {COLUMNS.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <div className="sheet-band left">
        {ROWS.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
      <div className="sheet-band right">
        {ROWS.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
      <div className="sheet-border" />
    </div>
  );
}
