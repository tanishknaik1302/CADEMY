import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import { THEME_SCRIPT } from '@/lib/theme';
import './globals.css';
import { primaryOrigin } from '@/server/auth/origins';

const siteUrl = primaryOrigin() ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'CADEMY for Onshape', template: '%s · CADEMY' },
  description:
    'A structured mechanical CAD curriculum for Onshape: 150 dimensioned projects across five levels, from your first sketch to independent engineering assignments, with tracked skills and honest progress.',
  applicationName: 'CADEMY for Onshape',
  openGraph: { type: 'website', title: 'CADEMY for Onshape', description: 'Learn mechanical CAD in Onshape through 150 progressive, dimensioned projects.' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf7' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1725' },
  ],
  colorScheme: 'dark light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-theme is set before the first paint by THEME_SCRIPT, so the server-rendered
    // <html> intentionally differs from the client's: suppress that one warning.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
