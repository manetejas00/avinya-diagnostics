import { SITE } from '@/content/site';

/**
 * Diagnostics WhatsApp configuration.
 *
 * The verified Avinya Diagnostics WhatsApp number has NOT been confirmed by the
 * owner yet (project docs note the phone number must not be labelled WhatsApp
 * without confirmation), so it stays null until supplied. Set
 * NEXT_PUBLIC_WHATSAPP_NUMBER (digits with country code) to switch all context
 * buttons to WhatsApp automatically; until then buttons fall back to calling
 * the official Diagnostics phone number and are never labelled "WhatsApp".
 */
export const WHATSAPP_NUMBER: string | null = (() => {
  const raw = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  return raw.length >= 10 ? raw : null;
})();

export type EnquiryContext =
  | { kind: 'general' }
  | { kind: 'test'; name: string; price?: string | null; category?: string | null }
  | { kind: 'package'; name: string; price?: string | null; category?: string | null }
  | { kind: 'cancerScreening' }
  | { kind: 'cancerMarkers' }
  | { kind: 'eyeCare' }
  | { kind: 'insurance'; label?: string }
  | { kind: 'consultation'; label?: string }
  | { kind: 'imaging'; scan?: string }
  | { kind: 'serviceArea' }
  | { kind: 'faq' };

const HEADER = 'Hello Avinya Diagnostics,';

export function buildEnquiryMessage(context: EnquiryContext): string {
  switch (context.kind) {
    case 'test':
      return [
        HEADER,
        '',
        'I would like to enquire about the following diagnostic service:',
        '',
        `Test: ${context.name}`,
        `Listed Price: ${context.price || 'Please confirm'}`,
        `Category: ${context.category || 'Please confirm'}`,
        '',
        'Please share availability, preparation requirements and appointment details for my location.',
        '',
        'Thank you.',
      ].join('\n');
    case 'package':
      return [
        HEADER,
        '',
        'I would like to enquire about the following health package:',
        '',
        `Package: ${context.name}`,
        `Listed Price: ${context.price || 'Please confirm'}`,
        `Category: ${context.category || 'Health Package'}`,
        '',
        'Please share availability, preparation requirements and appointment details for my location.',
        '',
        'Thank you.',
      ].join('\n');
    case 'imaging':
      return [
        HEADER,
        '',
        `I would like to enquire about availability for: ${context.scan || 'MRI / CT Scan'} (Coming Soon).`,
        '',
        'Please confirm whether this service is currently available and share next steps.',
        '',
        'Thank you.',
      ].join('\n');
    case 'cancerScreening':
      return [HEADER, '', 'I would like to know more about cancer screening and diagnostic tests.', '', 'Please guide me regarding availability, preparation and the next steps.', '', 'Thank you.'].join('\n');
    case 'cancerMarkers':
      return [HEADER, '', 'I would like to enquire about the affordable cancer marker tests initiative.', '', 'Please share the confirmed test list, pricing, eligibility and availability.', '', 'Thank you.'].join('\n');
    case 'eyeCare':
      return [HEADER, '', 'I would like to know more about eye care guidance and eye check-up assistance.', '', 'Please share the available services and next steps.', '', 'Thank you.'].join('\n');
    case 'insurance':
      return [HEADER, '', `I would like guidance regarding: ${context.label || 'health insurance and healthcare schemes'}.`, '', 'Please share general guidance and the next steps.', '', 'Thank you.'].join('\n');
    case 'consultation':
      return [HEADER, '', `I would like free guidance regarding: ${context.label || 'diagnostic tests and preventive healthcare'}.`, '', 'Please share what guidance is currently available.', '', 'Thank you.'].join('\n');
    case 'serviceArea':
      return [HEADER, '', 'I would like to confirm service availability in my area (Maharashtra / Goa).', '', 'Please let me know if your services are available at my location.', '', 'Thank you.'].join('\n');
    case 'faq':
      return [HEADER, '', 'I have a question based on the website FAQs.', '', 'Please guide me regarding availability and the next steps.', '', 'Thank you.'].join('\n');
    case 'general':
    default:
      return [HEADER, '', 'I would like to know more about your diagnostic tests and services.', '', 'Please guide me regarding availability, preparation requirements and appointment details.', '', 'Thank you.'].join('\n');
  }
}

export function waLink(message: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function enquiryLink(context: EnquiryContext): { href: string; channel: 'whatsapp' | 'phone' } {
  const message = buildEnquiryMessage(context);
  const wa = waLink(message);
  if (wa) return { href: wa, channel: 'whatsapp' };
  return { href: SITE.phoneTel, channel: 'phone' };
}
