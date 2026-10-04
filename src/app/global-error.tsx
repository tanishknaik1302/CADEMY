'use client';

/**
 * Last-resort boundary when the root layout itself fails; it must render its own document,
 * so the site stylesheet is not available. The colours repeat the theme tokens from globals.css.
 */
const STYLE = `
  body { margin: 0; background: #121920; color: #f0f3f5; font: 15px/1.55 system-ui, sans-serif; }
  main { max-width: 560px; margin: 15vh auto; padding: 0 20px; }
  h1 { font-size: 28px; margin: 0 0 8px; }
  p { color: #b8c1c8; margin: 0; }
  button { margin-top: 16px; min-height: 40px; padding: 8px 16px; border: 2px solid #ebf0f3; border-radius: 2px; background: #ebf0f3; color: #121920; font: 600 14px/1.2 system-ui, sans-serif; cursor: pointer; }
  @media (prefers-color-scheme: light) {
    body { background: #eff1f3; color: #121920; }
    p { color: #414b54; }
    button { border-color: #121920; background: #121920; color: #f8f9fa; }
  }
`;

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <head>
        <style>{STYLE}</style>
      </head>
      <body>
        <main>
          <h1>CADEMY failed to load</h1>
          <p>Your saved work is not affected. Reload the page or try again in a moment.</p>
          <button type="button" onClick={reset}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
