'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Stethoscope, MessageCircle, Phone } from 'lucide-react';
import { SITE } from '@/content/site';
import { enquiryLink } from '@/lib/whatsapp';

const ITEM =
  'flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[0.7rem] font-bold leading-none text-navy-800';

/**
 * Diagnostics mobile action bar: Home · Search Tests · Services · Enquiry.
 * Enquiry opens WhatsApp when the verified number is configured, otherwise it
 * calls the official phone number (never falsely labelled WhatsApp).
 */
export function MobileActionBar() {
  const pathname = usePathname();
  const pageUrl = typeof window === 'undefined' ? `${SITE.siteUrl}${pathname}` : window.location.href;
  const { href, channel } = enquiryLink({ kind: 'general' }, pageUrl);
  return (
    <nav
      aria-label="Quick actions"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/97 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden print:hidden"
    >
      <ul className="flex items-stretch divide-x divide-line/70">
        <li className="flex flex-1">
          <Link href="/" className={ITEM}>
            <Home className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </li>
        <li className="flex flex-1">
          <Link href="/tests" className={ITEM}>
            <Search className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <span>Search Tests</span>
          </Link>
        </li>
        <li className="flex flex-1">
          <Link href="/tests#categories" className={ITEM}>
            <Stethoscope className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <span>Services</span>
          </Link>
        </li>
        <li className="flex flex-1">
          <a
            href={href}
            data-enquiry-channel={channel}
            {...(channel === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            aria-label={channel === 'whatsapp' ? 'Enquire on WhatsApp (opens in a new tab)' : 'Call to enquire'}
            className={`${ITEM} bg-teal-700 text-white`}
          >
            {channel === 'whatsapp' ? (
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Phone className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{channel === 'whatsapp' ? 'WhatsApp' : 'Call'}</span>
          </a>
        </li>
      </ul>
    </nav>
  );
}
