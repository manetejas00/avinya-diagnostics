import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardList, FileText, HeartPulse, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND } from '../../lib/brand';
import IllustrativeImage from '../../components/common/IllustrativeImage';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, webPageNode } from '../../lib/seo';

export default function AboutPage() {
  return (
    <div>
      <Seo
        title="About Avinya Diagnostics"
        description="Avinya Diagnostics is a pathology laboratory platform for booking lab tests, scheduling sample collection and accessing reports online. Learn about our approach."
        path="/about"
        jsonLd={[
          breadcrumbNode([
            { name: 'Home', path: '/' },
            { name: 'About Us', path: '/about' },
          ]),
          webPageNode({
            path: '/about',
            name: 'About Avinya Diagnostics',
            description: 'Avinya Diagnostics is a pathology laboratory platform for booking lab tests, sample collection scheduling and report access.',
            type: 'AboutPage',
          }),
        ]}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>About Us</span></div>
          <h1>About Avinya Diagnostics</h1>
          <p>{BRAND.slogan} A patient-focused diagnostics brand built around clear laboratory workflows, responsible communication and reliable appointment tracking.</p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'start', gap: '2rem' }}>
          <div>
            <span className="section-eyebrow">Who We Are</span>
            <h2 className="section-title">A pathology laboratory appointment platform</h2>
            <p className="section-sub" style={{ marginBottom: '1rem' }}>
              Avinya Diagnostics is a pathology laboratory platform built around clear laboratory
              workflows. This website handles pathology test booking, sample collection scheduling,
              laboratory workflow tracking and report access — not doctor consultations.
            </p>
            <p className="section-sub" style={{ marginBottom: '1rem' }}>
              Our approach is calm, precise and transparent. Patients can see exactly where their
              appointment stands, what preparation is needed for each test, and when a verified
              report becomes available in their account.
            </p>
            <div className="form-actions">
              <Link to="/tests" className="btn btn-primary">Browse lab tests</Link>
              <Link to="/contact" className="btn btn-secondary">Contact us</Link>
            </div>
          </div>
          <div className="stack">
            <IllustrativeImage
              src="/images/diagnostics/sample-collection-prep.jpg"
              alt="Illustrative scene: a laboratory professional preparing a seated patient for blood sample collection."
              caption="Illustrative scene — preparing for a blood sample collection. Not a photograph of an actual Avinya Diagnostics facility."
            />
            <div className="panel">
              <div className="panel-head"><h3>What guides our work</h3></div>
              <div className="panel-body">
                <ul className="info-list">
                  {[
                    ['Patient dignity', 'Clear language, respectful communication and privacy-first records.'],
                    ['Clinical precision', 'Structured workflows with defined sample and report stages.'],
                    ['Accessibility', 'Responsive design so booking and tracking work on any device.'],
                    ['Responsible information', 'We only publish verified facts about our services and contact details.'],
                  ].map(([title, text]) => (
                    <li key={title} style={{ padding: '0.65rem 0', borderBottom: '1px dashed var(--line-soft)' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{title}</div>
                      <div className="small-muted" style={{ marginTop: 2 }}>{text}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Our Approach</span>
              <h2 className="section-title">Built for pathology diagnostics</h2>
              <p className="section-sub">Each part of the platform supports a specific stage of the laboratory journey.</p>
            </div>
          </div>
          <div className="grid-4">
            {[
              { icon: ClipboardList, title: 'Structured booking', text: 'Tests, packages, time slots and collection methods are managed together.' },
              { icon: HeartPulse, title: 'Sample care', text: 'Collection assignment, collection status and laboratory receipt are tracked step by step.' },
              { icon: FileText, title: 'Report readiness', text: 'Reports are uploaded, verified, published and marked delivered in a controlled sequence.' },
              { icon: ShieldCheck, title: 'Privacy by design', text: 'Patients only access their own appointments, invoices and authorised reports.' },
            ].map(({ icon: Icon, title, text }) => (
              <div className="feature-card" key={title}>
                <span className="feature-icon"><Icon size={20} /></span>
                <h3 className="card-title">{title}</h3>
                <p className="card-desc">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container narrow">
          <div className="panel">
            <div className="panel-head"><h3>Important information</h3></div>
            <div className="panel-body">
              <ul className="info-list">
                {[
                  'This platform is for booking and tracking pathology laboratory services. It is not an emergency or consultation service.',
                  'Test descriptions, preparation instructions and turnaround times shown here are catalogue information for your appointment workflow.',
                  'Always discuss your health questions and test results with a qualified clinician.',
                  'Only the confirmed contact details shown on this website should be used for enquiries.',
                ].map((line) => (
                  <li key={line} style={{ display: 'flex', gap: '0.55rem', fontSize: '0.88rem', alignItems: 'flex-start', padding: '0.5rem 0' }}>
                    <CheckCircle2 size={16} color="#2f8f28" style={{ marginTop: 2, flex: 'none' }} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="cta-band" style={{ marginTop: '1.4rem' }}>
            <div>
              <h2><Sparkles size={20} style={{ verticalAlign: '-4px', marginRight: 6 }} />Precision in Every Diagnosis.</h2>
              <p>Book a pathology test, choose home collection or a lab visit, and track every step online.</p>
            </div>
            <Link to="/book" className="btn btn-light">Book Appointment <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
