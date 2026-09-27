/** Title-block mark: a sketched profile with a dimension above it. */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="24" height="24" stroke="var(--line-3)" />
      <path d="M6 20V11h5l3 3h6v6z" stroke="var(--text)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M6 6.5h14" stroke="var(--hi)" strokeWidth="1" />
      <path d="M6 5v3M20 5v3" stroke="var(--hi)" strokeWidth="1" />
      <circle cx="15" cy="17" r="1.6" stroke="var(--accent)" strokeWidth="1.2" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <LogoMark />
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span style={{ font: '600 16px/1 var(--font-cond)', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text)' }}>CAD Academy</span>
        <span style={{ font: '500 10px/1.3 var(--font-mono)', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-3)', marginTop: 3 }}>for Onshape</span>
      </span>
    </span>
  );
}
