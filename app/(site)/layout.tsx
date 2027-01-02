import * as React from 'react';
import '../globals.css';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { MobileActionBar } from '@/components/site/MobileActionBar';
import { searchIndex } from '@/lib/catalogue';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const tests = searchIndex();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-navy-900 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader tests={tests} />
      <main id="main" tabIndex={-1} className="pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>
      <SiteFooter />
      <MobileActionBar />
    </>
  );
}
