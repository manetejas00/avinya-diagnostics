import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  ClipboardList,
  FileText,
  FlaskConical,
  Home,
  Microscope,
  Package,
  ShieldCheck,
} from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import { TRACKING_COMING_SOON } from '../../lib/features';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, itemListNode, webPageNode } from '../../lib/seo';

const services = [
  { icon: FlaskConical, title: 'Individual lab tests', text: 'Browse pathology tests by category with sample type, preparation instructions, turnaround time and price.', to: '/tests', cta: 'Browse tests' },
  { icon: Package, title: 'Health checkup packages', text: 'Combine commonly requested investigations into one appointment and view every included test.', to: '/packages', cta: 'View packages' },
  { icon: CalendarCheck, title: 'Appointment booking', text: 'Choose a date and an available time slot, with duplicate and capacity protection built in.', to: '/book', cta: 'Book appointment' },
  { icon: Home, title: 'Home sample collection', text: 'Select eligible tests and share your address so a collection agent can be assigned.', to: '/home-collection', cta: 'Home collection details' },
  { icon: ClipboardList, title: 'Appointment tracking', text: 'Follow your appointment through sample collection, laboratory processing and report readiness.', to: '/track', cta: 'Track appointment' },
  { icon: FileText, title: 'Report access', text: 'Verified reports are published to your secure patient account for PDF download.', to: '/account/reports', cta: 'My reports' },
];

export default function ServicesPage() {
  const { data: categories, loading, error, reload } = useApi('/public/categories');
  const { data: packages } = useApi('/public/packages');

  return (
    <div>
      <Seo
        title="Diagnostic Services"
        description="Avinya Diagnostics services: browse lab tests, book appointments, choose home sample collection where available, and access reports from your patient account."
        path="/services"
        jsonLd={[
          breadcrumbNode([
            { name: 'Home', path: '/' },
            { name: 'Our Services', path: '/services' },
          ]),
          webPageNode({
            path: '/services',
            name: 'Our diagnostic services',
            description: 'Pathology laboratory services: lab test booking, home sample collection, report access and appointment workflows.',
            type: 'WebPage',
          }),
          itemListNode({
            path: '/services',
            name: 'Avinya Diagnostics services',
            items: services.map((service) => ({ name: service.title, path: service.to })),
          }),
        ]}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Our Services</span></div>
          <h1>Our diagnostic services</h1>
          <p>A complete pathology laboratory appointment journey — from choosing your test to downloading a verified report.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">What We Offer</span>
              <h2 className="section-title">Services for patients and laboratory teams</h2>
            </div>
          </div>
          <div className="grid-3">
            {services.map(({ icon: Icon, title, text, to, cta }) => (
              <article className="service-card" key={title}>
                <span className="feature-icon"><Icon size={20} /></span>
                <h3 className="card-title">
                  {title}
                  {to === '/track' && TRACKING_COMING_SOON && (
                    <span className="badge badge-teal" style={{ marginLeft: '0.45rem', verticalAlign: 'middle' }}>Coming Soon</span>
                  )}
                </h3>
                <p className="card-desc">{text}</p>
                <Link to={to} className="link-btn" style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {cta} <ArrowRight size={14} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Departments</span>
              <h2 className="section-title">Test categories</h2>
              <p className="section-sub">Our catalogue is organised into laboratory disciplines for easier searching.</p>
            </div>
            <Link to="/tests" className="btn btn-secondary btn-sm">All tests <ArrowRight size={14} /></Link>
          </div>
          {loading && <LoadingState label="Loading categories…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {categories && (
            <div className="grid-3">
              {categories.map((cat) => (
                <Link className="test-card" to={`/tests?category=${cat.slug}`} key={cat.id}>
                  <div className="card-meta">
                    <span className="badge badge-teal">{cat.test_count} {Number(cat.test_count) === 1 ? 'test' : 'tests'}</span>
                  </div>
                  <h3 className="card-title">{cat.name}</h3>
                  <p className="card-desc">{cat.description || 'Browse tests in this category.'}</p>
                  <span className="link-btn">View tests <ArrowRight size={14} style={{ verticalAlign: '-2px' }} /></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">For Laboratory Teams</span>
              <h2 className="section-title">Role-based laboratory management</h2>
              <p className="section-sub">Separate access levels for Admins, the CRM team, lab technicians and sample collection staff.</p>
            </div>
          </div>
          <div className="grid-4">
            {[
              { icon: ShieldCheck, title: 'Admins & Super Admin', text: 'Manage the catalogue, pricing, staff, settings, reports and every appointment for the laboratory.' },
              { icon: CalendarCheck, title: 'CRM team', text: 'Handle leads, bookings for walk-in patients, payments, receipts and contact enquiries.' },
              { icon: Microscope, title: 'Lab technicians', text: 'Process laboratory samples, upload reports and complete quality checks.' },
              { icon: Home, title: 'Lab & collection staff', text: 'Technicians update testing and reports; collection staff mark their assigned collections.' },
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

      {packages && packages.length > 0 && (
        <section className="section alt">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Packages</span>
                <h2 className="section-title">Popular checkup packages</h2>
              </div>
              <Link to="/packages" className="btn btn-secondary btn-sm">All packages</Link>
            </div>
            <div className="grid-3">
              {packages.slice(0, 3).map((pkg) => (
                <article className="package-card" key={pkg.id}>
                  <span className="badge badge-teal">{pkg.test_count} tests included</span>
                  <h3 className="card-title">{pkg.name}</h3>
                  <p className="card-desc">{pkg.description}</p>
                  <div className="card-actions">
                    <Link to={`/packages/${pkg.id}`} className="btn btn-secondary btn-sm">Details</Link>
                    <Link to={`/book?package=${pkg.id}`} className="btn btn-primary btn-sm">Book Package</Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section tight">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Book your laboratory appointment</h2>
              <p>Pick individual tests or a checkup package, choose your slot and track everything online.</p>
            </div>
            <Link to="/book" className="btn btn-light">Book Appointment <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
