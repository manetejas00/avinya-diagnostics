import * as React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { cn } from '@/lib/cn';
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
  primary: 'bg-teal-700 text-white shadow-[0_6px_16px_rgba(14,124,134,.25)] hover:bg-teal-600',
  outline: 'border border-blue-700/30 bg-white text-blue-800 hover:border-blue-700 hover:bg-blue-50',
  link: 'text-blue-700 underline-offset-4 hover:underline',
} as const;

const sizes = {
  sm: 'h-10 px-4 text-[0.84rem]',
  md: 'h-11 px-5 text-[0.9rem]',
  lg: 'h-13 px-6 text-[0.95rem]',
} as const;

/**
 * Contextual enquiry button. When the verified Diagnostics WhatsApp number is
 * configured it opens WhatsApp with a prefilled, non-sensitive message about
 * the selected test/package/service. Until then it falls back to calling the
 * official Diagnostics phone number — and is never labelled "WhatsApp".
 */
export function EnquiryButton({
  context,
  label,
  variant = 'primary',
  size = 'md',
  className,
  showIcon = true,
}: EnquiryButtonProps) {
  const { href, channel } = enquiryLink(context);
  const resolvedLabel =
    label ??
    (channel === 'whatsapp'
      ? context.kind === 'test' || context.kind === 'package'
        ? 'Enquire on WhatsApp'
        : 'Chat on WhatsApp'
      : context.kind === 'test' || context.kind === 'package'
        ? 'Call to enquire'
        : 'Call the team');

  return (
    <a
      href={href}
      {...(channel === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      data-enquiry-channel={channel}
      className={cn(base, variants[variant], sizes[size], className)}
      aria-label={`${resolvedLabel}${channel === 'whatsapp' ? ' (opens in a new tab)' : ''}`}
    >
      {showIcon ? (
        channel === 'whatsapp' ? (
          <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
        ) : (
          <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
        )
      ) : null}
      {resolvedLabel}
    </a>
  );
}
