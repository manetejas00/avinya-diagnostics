import Link from 'next/link';
import { ArrowUpRight, Phone } from 'lucide-react';
import { FOUNDATION, SITE } from '@/content/site';
import { EnquiryButton } from '@/components/site/EnquiryButton';

const TESTS_LINKS = [
  { label: 'All diagnostic tests', href: '/tests' },
  { label: 'Health packages', href: '/health-packages' },
  { label: 'Cancer screening', href: '/cancer-screening' },
  { label: 'Eye care', href: '/eye-care' },
  { label: 'Insurance guidance', href: '/insurance' },
  { label: 'Free consultation', href: '/consultation' },
  { label: 'Service areas', href: '/service-areas' },
  { label: 'MRI Scan — Coming Soon', href: '/mri-scan' },
  { label: 'CT Scan — Coming Soon', href: '/ct-scan' },
];

const COMPANY_LINKS = [
  { label: 'About Avinya Diagnostics', href: '/about' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Contact', href: '/contact' },
  { label: 'Avinya Care Foundation', href: '/ngo-support' },
];

const FOUNDATION_LINKS = [
  { label: 'About Avinya Care Foundation', href: FOUNDATION.about },
  { label: 'Our Mission', href: FOUNDATION.mission },
  { label: 'Cancer Awareness', href: FOUNDATION.services },
  { label: 'Health Camps', href: FOUNDATION.camps },
  { label: 'Patient Support', href: FOUNDATION.assistance },
  { label: 'Free Membership', href: FOUNDATION.members },
  { label: 'Donations', href: FOUNDATION.donate },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white text-ink" aria-label="Site footer">
      <div className="container-site">
        <div className="flex flex-col gap-6 border-b border-line py-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Precision in every diagnosis</p>
            <p className="mt-2 text-[clamp(1.7rem,3.2vw,2.4rem)] font-extrabold leading-tight text-navy-900">
              Questions about a test?
              <br />
              Ask us directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={SITE.phoneTel}
              className="inline-flex items-center gap-2 self-start rounded-[10px] border border-navy-900/15 px-5 py-3 text-sm font-semibold text-navy-900 transition-colors hover:border-teal-600 hover:text-teal-700"
            >
              <Phone className="h-4 w-4" aria-hidden="true" /> {SITE.phoneDisplay}
            </a>
            <EnquiryButton context={{ kind: 'general' }} variant="primary" size="md" className="self-start py-3" />
          </div>
        </div>

        <div className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_0.8fr_1fr_1.1fr]">
          <div>
            <Link href="/" className="flex items-center gap-3" aria-label={`${SITE.name} home`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SITE.logo} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-contain" />
              <span>
                <strong className="block text-[1rem] font-extrabold leading-tight text-navy-900">{SITE.name}</strong>
                <small className="block text-[0.62rem] font-bold tracking-[0.22em] text-teal-700">{SITE.slogan}</small>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-[0.88rem] leading-relaxed text-muted">
              Accessible diagnostic healthcare serving Maharashtra and Goa, focused on cancer-related diagnostics and
              preventive healthcare.
            </p>
            <p className="mt-3 text-[0.84rem] text-muted">Avinya Diagnostics is a separate diagnostic healthcare service from Avinya Care Foundation.</p>
          </div>

          <nav aria-label="Diagnostic tests and services">
            <h2 className="text-[0.9rem] font-bold text-navy-900">Tests &amp; services</h2>
            <ul className="mt-4 space-y-2.5">
              {TESTS_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-[0.9rem] text-muted transition-colors hover:text-navy-900">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Avinya Diagnostics information">
            <h2 className="text-[0.9rem] font-bold text-navy-900">Company</h2>
            <ul className="mt-4 space-y-2.5">
              {COMPANY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-[0.9rem] text-muted transition-colors hover:text-navy-900">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Avinya Care Foundation">
            <h2 className="text-[0.9rem] font-bold text-navy-900">Avinya Care Foundation</h2>
            <ul className="mt-4 space-y-2.5">
              {FOUNDATION_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[0.9rem] text-muted transition-colors hover:text-navy-900"
                  >
                    {link.label} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-[0.9rem] font-bold text-navy-900">Contact</h2>
            <ul className="mt-4 space-y-3 text-[0.9rem]">
              <li>
                <a href={SITE.phoneTel} className="inline-flex items-center gap-2 font-bold text-navy-900 hover:text-teal-700">
                  <Phone className="h-4 w-4 text-teal-700" aria-hidden="true" /> {SITE.phoneDisplay}
                </a>
              </li>
              <li>
                <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-navy-900">
                  Instagram ↗
                </a>
              </li>
              <li>
                <a href={SITE.facebook} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-navy-900">
                  Facebook ↗
                </a>
              </li>
              <li className="text-[0.84rem] leading-relaxed text-muted">Serving Maharashtra &amp; Goa. City availability confirmed by enquiry.</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-6 text-[0.82rem] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {SITE.name}. All rights reserved.</p>
          <p className="max-w-xl text-[0.78rem] leading-relaxed">
            Information on this website is for awareness and enquiry guidance only and is not a diagnosis. Tumour marker tests alone
            cannot diagnose or rule out cancer — consult a qualified healthcare professional.
          </p>
        </div>
      </div>
    </footer>
  );
}
