import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/400-italic.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import { SheetFrame } from '@/components/shell/SheetFrame';
import './globals.css';

const siteUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Onshape CAD Academy', template: '%s · Onshape CAD Academy' },
  description:
    'A structured mechanical CAD curriculum for Onshape: 150 dimensioned projects across five levels, from your first sketch to independent engineering assignments, with tracked skills and honest progress.',
  applicationName: 'Onshape CAD Academy',
  openGraph: { type: 'website', title: 'Onshape CAD Academy', description: 'Learn mechanical CAD in Onshape through 150 progressive, dimensioned projects.' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#0d1925',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <SheetFrame />
      </body>
    </html>
  );
}
