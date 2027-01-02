import * as React from 'react';
import '../globals.css';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { MobileActionBar } from '@/components/site/MobileActionBar';
import { LanguageProvider } from '@/components/site/LanguageProvider';
import { searchIndex } from '@/lib/catalogue';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const tests = searchIndex();
  return (
    <LanguageProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-navy-900 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader tests={tests} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
      {/* End-of-document clearance so the fixed mobile bottom nav never covers
          the final footer/data rows (height matches MobileActionBar + margin). */}
      <div aria-hidden="true" className="h-[calc(5.75rem+env(safe-area-inset-bottom))] md:hidden" />
      <MobileActionBar />
    </LanguageProvider>
  );
}
