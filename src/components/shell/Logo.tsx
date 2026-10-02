import Image from 'next/image';

/** The CAD Academy logo (public/brand/logo.png: white linework on transparent, 588 × 566). */
export function LogoMark({ size = 44, priority = false }: { size?: number; priority?: boolean }) {
  return <Image src="/brand/logo.png" alt="" width={size} height={Math.round((size * 566) / 588)} priority={priority} />;
}

/** Logo plus name. The logo's own lettering is illegible at header sizes, so the name sits beside it. */
export function Wordmark({ size = 44, priority = false }: { size?: number; priority?: boolean }) {
  return (
    <span className="wordmark">
      <LogoMark size={size} priority={priority} />
      <span className="wordmark-text">
        <span className="wordmark-name">CAD Academy</span>
        <span className="wordmark-sub">for Onshape</span>
      </span>
    </span>
  );
}
