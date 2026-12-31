import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, HandHeart, HeartPulse, Stethoscope } from 'lucide-react';
import Seo from '../../components/common/Seo';
import { BRAND } from '../../lib/brand';
import { DEFAULT_DESCRIPTION, webPageNode } from '../../lib/seo';

const SUPPORT_LINKS = [
  { icon: HeartPulse, title: 'Cancer awareness & screening', text: 'Avinya Care Foundation runs cancer-awareness sessions and early-screening camp enquiries across Vasai–Virar and Mumbai.', href: BRAND.foundation.awareness, cta: 'Explore foundation services' },
  { icon: HandHeart, title: 'Patient financial assistance', text: 'Request care navigation, financial assistance guidance and support for hospital or diagnostic costs through the foundation team.', href: BRAND.foundation.assistance, cta: 'Request support' },
  { icon: Stethoscope, title: 'Healthcare camps & programmes', text: 'View community health camps, awareness drives and foundation initiatives. Eligibility and availability are confirmed by the foundation.', href: BRAND.foundation.camps, cta: 'View camps & events' },
];

export default function NgoSupportPage() {
  return (
    <div>
      <Seo
        title="Support & Avinya Care Foundation | Avinya Diagnostics"
        description="Support programmes from Avinya Care Foundation — cancer awareness, patient financial assistance, healthcare camps, donations and free NGO membership. Avinya Diagnostics and Avinya Care Foundation operate as separate organisations."
        path="/ngo-support"
        jsonLd={[webPageNode({ path: '/ngo-support', name: 'Support & Avinya Care Foundation', description: DEFAULT_DESCRIPTION })]}
      />
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Support &amp; NGO</span></nav>
          <h1>Support beyond the laboratory</h1>
          <p>
            Avinya Care Foundation is a separate charitable cancer-focused NGO that helps patients and families with awareness,
            care navigation, financial assistance enquiries and community programmes. Avinya Diagnostics provides diagnostic
            testing services and does not receive or manage charitable donations.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Avinya Care Foundation</span>
              <h2 className="section-title">Help from the foundation</h2>
              <p className="section-sub">These services are provided by Avinya Care Foundation at avinyacarefoundation.org. Eligibility, funding and camp availability are confirmed directly by the foundation.</p>
            </div>
            <a className="btn btn-secondary btn-sm" href={BRAND.foundationUrl} target="_blank" rel="noopener noreferrer">
              Visit foundation website <ExternalLink size={14} />
            </a>
          </div>
          <div className="grid-3">
            {SUPPORT_LINKS.map(({ icon: Icon, title, text, href, cta }) => (
              <article className="feature-card" key={title}>
                <span className="feature-icon"><Icon size={20} /></span>
                <h3 className="card-title">{title}</h3>
                <p className="card-desc">{text}</p>
                <a className="btn btn-ghost btn-sm" href={href} target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start', marginTop: '0.6rem' }}>
                  {cta} <ExternalLink size={13} />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container grid-2" style={{ alignItems: 'start', gap: '2rem' }}>
          <div className="panel">
            <div className="panel-head"><h3>Support a patient or the foundation</h3></div>
            <div className="panel-body">
              <p className="card-desc" style={{ marginBottom: '1rem' }}>
                Donations, crowdfunding contributions and membership are handled only by Avinya Care Foundation. Payments made to
                Avinya Diagnostics for tests or packages are diagnostic service fees and are not charitable donations.
              </p>
              <div className="form-actions">
                <a className="btn btn-primary" href={BRAND.foundation.donate} target="_blank" rel="noopener noreferrer">Donate to the foundation <ArrowRight size={15} /></a>
                <a className="btn btn-secondary" href={BRAND.foundation.crowdfunding} target="_blank" rel="noopener noreferrer">Support a patient <ExternalLink size={14} /></a>
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="panel-head"><h3>Free NGO membership &amp; volunteering</h3></div>
            <div className="panel-body">
              <p className="card-desc" style={{ marginBottom: '1rem' }}>
                Join the foundation&apos;s volunteer network or partner on healthcare camps and community initiatives through
                Avinya Care Foundation. Registrations are managed by the foundation.
              </p>
              <div className="form-actions">
                <a className="btn btn-secondary" href={BRAND.foundation.stories} target="_blank" rel="noopener noreferrer">Patient &amp; caregiver stories <ExternalLink size={14} /></a>
                <a className="btn btn-ghost" href={`${BRAND.foundationUrl}/get-involved`} target="_blank" rel="noopener noreferrer">Get involved</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
