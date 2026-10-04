/**
 * The CADEMY logo: single-colour linework on transparent, 588 × 566, in two colours made by
 * scripts/brand-assets.ts (public/brand/logo.png for the dark theme, logo-ink.png for the light
 * one). Plain images rather than a CSS mask: a large mask beside the live 3D views can stall
 * drawing in browsers without graphics acceleration.
 */
export function LogoMark({ size = 44, className }: { size?: number; className?: string }) {
  const height = Math.round((size * 566) / 588);
  return (
    <span className={['logo-mark', className].filter(Boolean).join(' ')} style={{ width: size, height }} aria-hidden="true">
      {/* static files at a fixed size: nothing for next/image to add */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="when-dark" src="/brand/logo.png" alt="" width={size} height={height} decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="when-light" src="/brand/logo-ink.png" alt="" width={size} height={height} decoding="async" />
    </span>
  );
}

/** Logo plus name. The logo's own lettering is illegible at header sizes, so the name sits beside it. */
export function Wordmark({ size = 44 }: { size?: number }) {
  return (
    <span className="wordmark">
      <LogoMark size={size} />
      <span className="wordmark-text">
        <span className="wordmark-name">CADEMY</span>
        <span className="wordmark-sub">for Onshape</span>
      </span>
    </span>
  );
}
