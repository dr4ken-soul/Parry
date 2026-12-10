import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import TopBar from '@/components/shell/TopBar';
import Footer from '@/components/shell/Footer';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://parry-xi.vercel.app'),
  title: { default: 'Parry — Every command gets one last look.', template: '%s · Parry' },
  description: 'A transparent AI motion-safety guard for QNX 8.0.',
  openGraph: {
    title: 'Parry — Every command gets one last look.',
    description: 'A transparent AI motion-safety guard for QNX 8.0.',
    images: [{ url: '/a7-social-card-1200x630.jpg', width: 1200, height: 630, alt: 'Parry motion-safety guard' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Parry — Every command gets one last look.',
    description: 'A transparent AI motion-safety guard for QNX 8.0.',
    images: ['/a7-social-card-1200x630.jpg'],
  },
  icons: {
    icon: [
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-dvh bg-[var(--bg)] font-[family-name:var(--font-sans)] text-[var(--ink)] antialiased">
        <a href="#main" className="sr-only z-[70] rounded-[2px] bg-[var(--ink)] px-4 py-2 text-[var(--bg)] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <TopBar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
