'use client';

/** Last-resort boundary when the root layout itself fails; it must render its own document. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#05070b', color: '#e7eef8', font: '15px/1.55 system-ui, sans-serif' }}>
        <main style={{ maxWidth: 560, margin: '15vh auto', padding: '0 20px' }}>
          <h1 style={{ fontSize: 28, margin: '0 0 8px' }}>The academy failed to load</h1>
          <p style={{ color: '#a7b4c7' }}>Your saved work is not affected. Reload the page or try again in a moment.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: '8px 14px', background: '#3b8cff', border: 0, borderRadius: 4, color: '#02060d', fontWeight: 600, cursor: 'pointer' }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
