import { SITE } from '@/content/site';

/**
 * Diagnostics WhatsApp configuration.
 *
 * Set NEXT_PUBLIC_WHATSAPP_NUMBER (digits with country code) to switch enquiry
 * buttons from the verified phone fallback to WhatsApp deep links. The message
 * builder never includes prices, discounts or payment amounts.
 */
export const WHATSAPP_NUMBER: string | null = (() => {
  const configured = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const digits = configured.length >= 10 ? configured : SITE.phoneDigits;
  // wa.me requires country code; default 10-digit Indian numbers to +91.
  const raw = digits.length === 10 ? `91${digits}` : digits;
  return raw.length >= 11 ? raw : null;
})();

export interface EnquiryItem {
  name: string;
  includedTests?: readonly string[];
  category?: string | null;
}

type StaticEnquiryKind =
  | 'general'
  | 'cancerScreening'
  | 'cancerMarkers'
  | 'eyeCare'
  | 'insurance'
  | 'consultation'
  | 'imaging'
  | 'serviceArea'
  | 'faq';

export type EnquiryContext =
  | ({ kind: 'test'; name: string; category?: string | null; pageUrl?: string; includedTests?: readonly string[] })
  | ({ kind: 'tests'; items: readonly EnquiryItem[]; category?: string | null; pageUrl?: string })
  | ({ kind: 'package'; name: string; category?: string | null; pageUrl?: string; includedTests?: readonly string[] })
  | ({ kind: 'service'; name: string; category?: string | null; pageUrl?: string; includedTests?: readonly string[] })
  | ({ kind: StaticEnquiryKind; label?: string; scan?: string; pageUrl?: string });

const HEADER = 'Hello, I would like to enquire about the following:';
const FOOTER = 'Please share availability and further details.';

const STATIC_SERVICE: Record<StaticEnquiryKind, { name: string; category: string; includedTests?: string[] }> = {
  general: { name: 'Diagnostic tests and healthcare services', category: 'General enquiry' },
  cancerScreening: { name: 'Cancer screening and diagnostic information', category: 'Cancer screening' },
  cancerMarkers: { name: 'Cancer marker tests initiative', category: 'Cancer markers' },
  eyeCare: { name: 'Eye care guidance and check-up assistance', category: 'Eye care' },
  insurance: { name: 'Health insurance and healthcare scheme guidance', category: 'Insurance & assistance' },
  consultation: { name: 'Free healthcare guidance consultation', category: 'Consultation' },
  imaging: { name: 'MRI / CT Scan availability (Coming Soon)', category: 'Imaging' },
  serviceArea: { name: 'Maharashtra and Goa service availability', category: 'Service coverage' },
  faq: { name: 'Question from the FAQs', category: 'FAQ' },
};

function unique(values: readonly string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function resolveItems(context: EnquiryContext): { items: EnquiryItem[]; category?: string; pageUrl?: string } {
  const pageUrl = 'pageUrl' in context ? context.pageUrl : undefined;

  if (context.kind === 'tests') {
    return {
      pageUrl,
      category: context.category ?? undefined,
      items: context.items
        .filter((item) => item.name?.trim())
        .map((item) => ({ ...item, name: item.name.trim() })),
    };
  }

  if (context.kind === 'test' || context.kind === 'package' || context.kind === 'service') {
    return {
      pageUrl,
      category: context.category ?? undefined,
      items: [
        {
          name: context.name,
          category: context.category,
          includedTests: context.includedTests,
        },
      ],
    };
  }

  const staticService = STATIC_SERVICE[context.kind];
  const name =
    context.kind === 'imaging' && context.scan
      ? `${context.scan} (Coming Soon)`
      : context.label || staticService.name;

  return {
    pageUrl,
    category: staticService.category,
    items: [{ name, category: staticService.category, includedTests: staticService.includedTests }],
  };
}

function enquiryDetails(context: EnquiryContext): {
  names: string[];
  includedTests: string[];
  category?: string;
  pageUrl?: string;
} {
  const { items, category, pageUrl } = resolveItems(context);
  const names = unique(items.map((item) => item.name));
  const includedTests = unique(items.flatMap((item) => item.includedTests ?? []));
  const categories = unique(
    [category, ...items.map((item) => item.category)].filter((value): value is string => Boolean(value)),
  );

  if (context.kind === 'tests' && names.length > 1) {
    return {
      names: [`Multiple selected diagnostic tests (${names.length})`],
      includedTests: names,
      category: categories.join(' / ') || undefined,
      pageUrl,
    };
  }

  return {
    names,
    includedTests,
    category: categories.join(' / ') || undefined,
    pageUrl,
  };
}

/**
 * Builds the standard, editable WhatsApp enquiry template. Patient fields are
 * intentionally blank so the sender can complete them before pressing send.
 */
export function buildEnquiryMessage(context: EnquiryContext, pageUrl?: string): string {
  const details = enquiryDetails(context);
  const effectivePageUrl = details.pageUrl || pageUrl;

  const lines = [
    HEADER,
    '',
    'Enquiry Details (Automatically Filled)',
    '',
    `* Test/Package/Service Name: ${details.names.join('; ')}`,
  ];

  if (details.includedTests.length > 0) {
    lines.push(`* Included Tests: ${details.includedTests.join('; ')}`);
  }
  if (details.category) {
    lines.push(`* Service Category: ${details.category}`);
  }
  if (effectivePageUrl) {
    lines.push(`* Website Page Link: ${effectivePageUrl}`);
  }

  lines.push(
    '',
    'Patient Details (User Can Fill)',
    '',
    '* Name:',
    '* Age:',
    '* Gender:',
    '* Location:',
    '* Preferred Appointment Date:',
    '* Home Collection Required:',
    '* Additional Requirements:',
    '',
    FOOTER,
  );

  return lines.join('\n');
}

export function waLink(message: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function enquiryLink(
  context: EnquiryContext,
  pageUrl?: string,
): { href: string; channel: 'whatsapp' | 'phone'; message: string } {
  const message = buildEnquiryMessage(context, pageUrl);
  const whatsapp = waLink(message);
  if (whatsapp) return { href: whatsapp, channel: 'whatsapp', message };
  return { href: SITE.phoneTel, channel: 'phone', message };
}
