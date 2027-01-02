'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, FlaskConical, Package, Menu, Phone } from 'lucide-react';
import { SITE } from '@/content/site';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { enquiryLink } from '@/lib/whatsapp';
import { cn } from '@/lib/cn';

type Tab = {
  key: string;
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: (pathname: string) => boolean;
  action?: 'enquire' | 'more';
};

const TABS: Tab[] = [
  { key: 'home', label: 'Home', href: '/', icon: Home, active: (p) => p === '/' },
  { key: 'tests', label: 'Tests', href: '/tests', icon: FlaskConical, active: (p) => p === '/tests' || p.startsWith('/tests/') },
  { key: 'packages', label: 'Packages', href: '/health-packages', icon: Package, active: (p) => p.startsWith('/health-packages') },
  { key: 'enquire', label: 'Enquire', icon: WhatsAppIcon, action: 'enquire' },
  { key: 'more', label: 'More', icon: Menu, action: 'more' },
];

const ITEM =
  'group relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[0.68rem] font-bold leading-none transition-colors';

/**
 * Diagnostics mobile app-style bottom navigation:
 * Home · Tests · Packages · Enquire · More.
 * Enquire opens a dynamic WhatsApp message (phone fallback); More opens the
 * full-screen menu in SiteHeader via the avinya-diag:open-nav event.
 */
export function MobileActionBar() {
  const pathname = usePathname();
  const pageUrl = typeof window === 'undefined' ? `${SITE.siteUrl}${pathname}` : window.location.href;
  const { href, channel } = enquiryLink({ kind: 'general' }, pageUrl);

  const openMenu = () => window.dispatchEvent(new CustomEvent('avinya-diag:open-nav'));

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="mobile-glass-nav fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-xl overflow-hidden rounded-[22px] border backdrop-blur-[20px] backdrop-saturate-150 contrast-more:backdrop-filter-none forced-colors:backdrop-filter-none [@media(prefers-reduced-transparency:reduce)]:backdrop-filter-none md:hidden print:hidden"
    >
      <ul className="flex items-stretch gap-1 px-2 py-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.active?.(pathname) ?? false;

          if (tab.action === 'enquire') {
            return (
              <li key={tab.key} className="flex flex-1">
                <a
                  href={href}
                  data-enquiry-channel={channel}
                  {...(channel === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  aria-label={channel === 'whatsapp' ? 'Enquire on WhatsApp (opens in a new tab)' : 'Call to enquire'}
                  className={cn(ITEM, 'text-orange-700')}
                >
                  <span className="flex h-8 w-12 items-center justify-center rounded-full bg-orange-700 text-white shadow-[0_6px_14px_rgba(194,82,10,.3)] transition-transform group-active:scale-95">
                    {channel === 'whatsapp' ? <WhatsAppIcon className="h-[18px] w-[18px]" /> : <Phone className="h-[18px] w-[18px]" aria-hidden="true" />}
                  </span>
                  <span>{tab.label}</span>
                </a>
              </li>
            );
          }

          if (tab.action === 'more') {
            return (
              <li key={tab.key} className="flex flex-1">
                <button type="button" onClick={openMenu} aria-label="Open all navigation and menu items" className={cn(ITEM, isActive ? 'text-orange-700' : 'text-navy-800')}>
                  <span className={cn('flex h-8 w-12 items-center justify-center rounded-full transition-colors', isActive ? 'bg-orange-50' : 'group-active:bg-paper-100')}>
                    <Icon className="h-[21px] w-[21px]" aria-hidden="true" />
                  </span>
                  <span>{tab.label}</span>
                </button>
              </li>
            );
          }

          return (
            <li key={tab.key} className="flex flex-1">
              <Link href={tab.href!} aria-current={isActive ? 'page' : undefined} className={cn(ITEM, isActive ? 'text-orange-700' : 'text-navy-800')}>
                <span className={cn('flex h-8 w-12 items-center justify-center rounded-full transition-colors', isActive ? 'bg-orange-50' : 'group-active:bg-paper-100')}>
                  <Icon className="h-[21px] w-[21px]" aria-hidden="true" />
                </span>
                <span className="relative">
                  {tab.label}
                  {isActive ? <span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-orange-600" aria-hidden="true" /> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
