'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Phone } from 'lucide-react';
import { cn } from '@/lib/cn';
import { SITE } from '@/content/site';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { enquiryLink, type EnquiryContext } from '@/lib/whatsapp';

interface EnquiryButtonProps {
  context: EnquiryContext;
  label?: string;
  variant?: 'primary' | 'outline' | 'link';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showIcon?: boolean;
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-[10px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2';

const variants = {
  primary: 'bg-orange-700 text-white shadow-[0_6px_16px_rgba(194,82,10,.22)] hover:bg-orange-800 active:bg-orange-800',
  outline: 'border border-orange-700/30 bg-white text-orange-800 hover:border-orange-700 hover:bg-orange-50',
  link: 'text-orange-700 underline-offset-4 hover:underline',
} as const;

const sizes = {
  sm: 'h-10 px-4 text-[0.84rem]',
  md: 'h-11 px-5 text-[0.9rem]',
  lg: 'h-13 px-6 text-[0.95rem]',
} as const;

/**
 * Contextual enquiry button. WhatsApp deep links contain the standard editable
 * enquiry template. When no verified WhatsApp number is configured, the button
 * falls back to the approved phone number and is labelled honestly.
 */
export function EnquiryButton({
  context,
  label,
  variant = 'primary',
  size = 'md',
  className,
  showIcon = true,
}: EnquiryButtonProps) {
  const pathname = usePathname();
  const pageUrl = React.useMemo(() => {
    if ('pageUrl' in context && context.pageUrl) return context.pageUrl;
    if (typeof window !== 'undefined') return window.location.href;
    return `${SITE.siteUrl}${pathname === '/' ? '/' : pathname}`;
  }, [context, pathname]);

  const { href, channel } = enquiryLink(context, pageUrl);
  const resolvedLabel = label ?? (channel === 'whatsapp' ? 'Enquire on WhatsApp' : 'Call to enquire');

  return (
    <a
      href={href}
      {...(channel === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      data-enquiry-channel={channel}
      className={cn(base, variants[variant], sizes[size], className)}
      aria-label={`${resolvedLabel}${channel === 'whatsapp' ? ' (opens WhatsApp with an editable message)' : ''}`}
    >
      {showIcon ? (
        channel === 'whatsapp' ? (
          <WhatsAppIcon className="h-[18px] w-[18px]" />
        ) : (
          <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
        )
      ) : null}
      {resolvedLabel}
    </a>
  );
}
