import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { SITE } from '@/content/site';
import { PWARegister } from '@/components/common/PWARegister';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', weight: ['600', '700', '800'], display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.siteUrl),
  title: `${SITE.name} | ${SITE.slogan}`,
  description:
    'Avinya Diagnostics is an accessible diagnostic healthcare platform serving Maharashtra and Goa, focused on cancer-related diagnostics, preventive healthcare, eye care guidance and patient support.',
  manifest: '/manifest.webmanifest',
  applicationName: SITE.name,
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Avinya Diagnostics',
  },
  icons: {
    icon: [{ url: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(display-mode: standalone)', color: '#0b1c3f' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        {children}
        <PWARegister />
      </body>
    </html>
  );
}
