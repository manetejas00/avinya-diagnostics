'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { NAV_LINKS, MOBILE_NAV_LINKS, SITE } from '@/content/site';
import type { SearchIndexEntry } from '@/lib/catalogue';
import { EnquiryButton } from '@/components/site/EnquiryButton';
import { TestSearch } from '@/components/search/TestSearch';
import { LanguageToggle } from '@/components/site/LanguageProvider';
import { cn } from '@/lib/cn';

interface NavChild {
  label: string;
  href: string;
}

/** Secondary routes exposed through desktop dropdowns and grouped mobile drawers. */
const NAV_CHILDREN: Record<string, readonly NavChild[]> = {
  '/tests': [
    { label: 'All diagnostic tests', href: '/tests' },
    { label: 'Browse by category', href: '/tests#categories' },
    { label: 'Health packages', href: '/health-packages' },
    { label: 'Single test enquiry', href: '/tests/view' },
  ],
  '/cancer-screening': [
    { label: 'Screening guide', href: '/cancer-screening' },
    { label: 'Cancer marker tests', href: '/cancer-screening#markers' },
    { label: 'Breast & cervical awareness', href: '/cancer-screening#awareness' },
  ],
  '/about': [
    { label: 'About Avinya Diagnostics', href: '/about' },
    { label: 'Service areas (Maharashtra & Goa)', href: '/service-areas' },
    { label: 'FAQs', href: '/faqs' },
    { label: 'Contact & help desk', href: '/contact' },
    { label: 'Avinya Care Foundation', href: '/ngo-support' },
  ],
};

/** Shared navigation breakpoints with the NGO site: desktop at xl, drawer below xl. */
export function SiteHeader({ tests }: { tests: SearchIndexEntry[] }) {
  const [open, setOpen] = React.useState(false);
  const [dropdown, setDropdown] = React.useState<string | null>(null);
  const pathname = usePathname();
  const headerRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  React.useEffect(() => {
    const openFromBottomNav = () => setOpen(true);
    window.addEventListener('avinya-diag:open-nav', openFromBottomNav);
    return () => window.removeEventListener('avinya-diag:open-nav', openFromBottomNav);
  }, []);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDropdown(null);
        setOpen(false);
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setDropdown(null);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  React.useEffect(() => {
    setOpen(false);
    setDropdown(null);
  }, [pathname]);

  return (
    <>
    <header ref={headerRef} className="sticky top-0 z-40 w-full border-b border-line bg-white/95 backdrop-blur-md">
      <div className="container-site flex h-14 items-center justify-between gap-2 md:h-16 md:gap-3">
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2 md:gap-2.5" aria-label={`${SITE.name} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SITE.logo} alt="" width={40} height={40} className="h-9 w-9 shrink-0 rounded-full object-contain md:h-10 md:w-10" />
          <span className="leading-tight">
            <span className="block text-[1.02rem] font-extrabold tracking-[-0.01em] text-navy-900">Avinya</span>
            <span className="block text-[0.6rem] font-bold tracking-[0.2em] text-green-700">DIAGNOSTICS</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0 xl:flex">
          {NAV_LINKS.map((link) => {
            const children = NAV_CHILDREN[link.href];
            const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(`${link.href}/`));
            const isExpanded = dropdown === link.href;
            if (!children) {
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'whitespace-nowrap rounded-lg px-2 py-2 text-[0.78rem] font-semibold transition-colors hover:bg-orange-50 hover:text-navy-900',
                    isActive ? 'bg-orange-50 text-navy-900' : 'text-[#24314a]',
                  )}
                >
                  {link.label}
                </Link>
              );
            }
            return (
              <div
                key={link.href}
                className="relative"
                onMouseEnter={() => setDropdown(link.href)}
                onMouseLeave={() => setDropdown((current) => (current === link.href ? null : current))}
              >
                <div
                  className={cn(
                    'inline-flex items-center rounded-lg transition-colors hover:bg-orange-50',
                    isActive || isExpanded ? 'bg-orange-50' : '',
                  )}
                >
                  <Link
                    href={link.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn('whitespace-nowrap rounded-l-lg px-2 py-2 text-[0.78rem] font-semibold', isActive || isExpanded ? 'text-navy-900' : 'text-[#24314a]')}
                  >
                    {link.label}
                  </Link>
                  <button
                    type="button"
                    aria-label={`Toggle ${link.label} submenu`}
                    aria-expanded={isExpanded}
                    aria-haspopup="true"
                    onClick={() => setDropdown(link.href)}
                    className="inline-flex items-center rounded-r-lg px-1.5 py-2 text-[#24314a] hover:text-navy-900"
                  >
                    <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', isExpanded && 'rotate-180')} aria-hidden="true" />
                  </button>
                </div>
                {isExpanded ? (
                  <div className="absolute left-0 top-full z-50 min-w-[15rem] rounded-xl border border-line bg-white p-1.5 shadow-lift">
                    <ul className="grid gap-0.5">
                      {children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={() => setDropdown(null)}
                            className="block rounded-lg px-3 py-2 text-[0.82rem] font-medium text-[#24314a] transition-colors hover:bg-orange-50 hover:text-navy-900"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageToggle className="hidden sm:inline-flex" />
          <a
            href={SITE.phoneTel}
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.82rem] font-semibold text-navy-900 transition-colors hover:bg-orange-50 2xl:inline-flex"
          >
            <Phone className="h-4 w-4 text-orange-600" aria-hidden="true" />
            {SITE.phoneDisplay}
          </a>
          <div className="hidden sm:block">
            <EnquiryButton context={{ kind: 'general' }} variant="primary" size="sm" />
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[9px] border border-line bg-white text-ink transition-colors hover:bg-orange-50 xl:hidden"
            aria-label="Open navigation menu"
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>

      {open ? (
        <div id="mobile-nav" className="fixed inset-0 z-[70] flex flex-col bg-white xl:hidden" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SITE.logo} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full object-contain" />
              <span className="text-[1rem] font-extrabold text-navy-900">Avinya Diagnostics</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[9px] border border-line text-navy-900 hover:bg-orange-50"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <TestSearch tests={tests} size="compact" idPrefix="mobile-search" onNavigate={() => setOpen(false)} />
            <nav aria-label="Mobile navigation" className="mt-4">
              <ul className="grid gap-0.5">
                {MOBILE_NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={pathname === link.href ? 'page' : undefined}
                      className={cn(
                        'flex items-center justify-between rounded-lg border-b border-line/70 px-3 py-3 text-[0.95rem] font-semibold text-navy-900 transition-colors hover:bg-orange-50',
                        pathname === link.href && 'bg-orange-50',
                      )}
                    >
                      {link.label}
                      <ChevronDown className="h-4 w-4 -rotate-90 text-muted" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-paper-50 px-3 py-2">
                <span className="text-[0.82rem] font-semibold text-navy-900">Language / भाषा</span>
                <LanguageToggle />
              </div>
              <EnquiryButton context={{ kind: 'general' }} size="lg" className="w-full" />
              <a
                href={SITE.phoneTel}
                className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-white text-[0.95rem] font-bold text-navy-900"
              >
                <Phone className="h-4 w-4 text-orange-600" aria-hidden="true" /> {SITE.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
