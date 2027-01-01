import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { SITE } from '@/content/site';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.siteUrl),
  title: `${SITE.name} | ${SITE.slogan}`,
  description:
    'Avinya Diagnostics is an accessible diagnostic healthcare platform serving Maharashtra and Goa, focused on cancer-related diagnostics, preventive healthcare, eye care guidance and patient support.',
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
