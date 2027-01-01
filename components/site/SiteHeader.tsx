'use client';

import * as React from 'react';
import Link from 'next/link';
import { Menu, Phone, X } from 'lucide-react';
import { NAV_LINKS, MOBILE_NAV_LINKS, SITE } from '@/content/site';
import type { SearchIndexEntry } from '@/lib/catalogue';
import { EnquiryButton } from '@/components/site/EnquiryButton';
import { TestSearch } from '@/components/search/TestSearch';

export function SiteHeader({ tests }: { tests: SearchIndexEntry[] }) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-md">
      <div className="container-site flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={`${SITE.name} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SITE.logo} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full object-contain" />
          <span className="leading-tight">
            <span className="block text-[1.02rem] font-extrabold tracking-[-0.01em] text-navy-900">Avinya</span>
            <span className="block text-[0.6rem] font-bold tracking-[0.2em] text-teal-700">DIAGNOSTICS</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 2xl:flex">
          {NAV_LINKS.filter((l) => l.href !== '/contact').map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-2 text-[0.82rem] font-semibold text-[#24314a] transition-colors hover:bg-teal-50 hover:text-navy-900"
            >
              {link.label}
            </Link>
          ))}
          <Link href="/contact" className="rounded-lg px-2.5 py-2 text-[0.82rem] font-semibold text-[#24314a] transition-colors hover:bg-teal-50 hover:text-navy-900">
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={SITE.phoneTel}
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.84rem] font-semibold text-navy-900 transition-colors hover:bg-teal-50 lg:inline-flex"
          >
            <Phone className="h-4 w-4 text-teal-700" aria-hidden="true" />
            {SITE.phoneDisplay}
          </a>
          <div className="hidden sm:block">
            <EnquiryButton context={{ kind: 'general' }} variant="primary" size="sm" />
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[9px] border border-line bg-white text-ink transition-colors hover:bg-teal-50 2xl:hidden"
            aria-label="Open navigation menu"
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {open ? (
        <div id="mobile-nav" className="fixed inset-0 z-50 flex flex-col bg-white 2xl:hidden" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SITE.logo} alt="" width={36} height={36} className="h-9 w-9 rounded-full object-contain" />
              <span className="text-[1rem] font-extrabold text-navy-900">Avinya Diagnostics</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy-900 hover:bg-paper-100"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <TestSearch tests={tests} size="compact" idPrefix="mobile-search" onNavigate={() => setOpen(false)} />
            <ul className="mt-4 grid gap-0.5">
              {MOBILE_NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-lg border-b border-line/70 px-3 py-3 text-[0.95rem] font-semibold text-navy-900 hover:bg-teal-50"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 space-y-2.5">
              <EnquiryButton context={{ kind: 'general' }} size="lg" className="w-full" />
              <a
                href={SITE.phoneTel}
                className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-white text-[0.95rem] font-bold text-navy-900"
              >
                <Phone className="h-4 w-4" aria-hidden="true" /> {SITE.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
