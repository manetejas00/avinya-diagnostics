import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Facebook,
  FileText,
  FlaskConical,
  Home,
  Instagram,
  Microscope,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState, SkeletonCards } from '../../components/common/States';
import IllustrativeImage from '../../components/common/IllustrativeImage';
import { BRAND } from '../../lib/brand';
import { formatCurrency, formatDate } from '../../lib/api';

function TestCard({ test }) {
  return (
    <article className="test-card">
      <div className="card-meta">
        <span className="badge badge-teal">{test.category_name}</span>
        {Number(test.home_collection_available) === 1 && (
          <span className="badge badge-success">Home collection</span>
        )}
      </div>
      <h3 className="card-title">{test.name}</h3>
      <p className="card-desc">{test.description}</p>
      <div className="card-meta">
        <span><FlaskConical size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />{test.sample_type}</span>
        <span><Clock size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />Report in ~{test.report_turnaround_hours}h</span>
      </div>
      <div className="card-price-row">
        <div>
          <div className="price">{formatCurrency(test.price)}</div>
          <div className="price-note">Demo catalogue price</div>
        </div>
        <div className="card-actions">
          <Link to={`/tests/${test.id}`} className="btn btn-ghost btn-sm">Details</Link>
          <Link to={`/book?test=${test.id}`} className="btn btn-primary btn-sm">Book Now</Link>
        </div>
      </div>
    </article>
  );
}

function PackageCard({ pkg }) {
  const items = pkg.items || [];
  return (
    <article className="package-card">
      <div className="card-meta">
        <span className="badge badge-teal">{pkg.test_count} tests included</span>
        {Number(pkg.home_collection_available) === 1 && (
          <span className="badge badge-success">Home collection</span>
        )}
      </div>
      <h3 className="card-title">{pkg.name}</h3>
      <p className="card-desc">{pkg.description}</p>
      <div className="package-items">
        {items.slice(0, 4).map((item) => (
          <span key={item.id}>{item.name}</span>
        ))}
        {items.length > 4 && <span>+{items.length - 4} more</span>}
      </div>
      <div className="card-price-row">
        <div>
          <div className="price">{formatCurrency(pkg.price)}</div>
          <div className="price-note">Report in ~{pkg.report_turnaround_hours}h</div>
        </div>
        <div className="card-actions">
          <Link to={`/packages/${pkg.id}`} className="btn btn-ghost btn-sm">Details</Link>
          <Link to={`/book?package=${pkg.id}`} className="btn btn-primary btn-sm">Book Package</Link>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const { data, loading, error, reload } = useApi('/public/home');
  const { data: meta } = useApi('/public/meta');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const centersCount = meta?.test_centers?.length || 0;

  const onSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/tests?search=${encodeURIComponent(q)}` : '/tests');
  };

  const onQuickSearch = (term) => {
    setSearch(term);
    navigate(`/tests?search=${encodeURIComponent(term)}`);
  };

  const trustPoints = [
    { icon: CalendarCheck, title: 'Online booking', text: 'Tests & packages' },
    { icon: Home, title: 'Home collection', text: 'Slots at your door' },
    { icon: ClipboardList, title: 'Live tracking', text: 'Every stage, one place' },
    { icon: ShieldCheck, title: 'Secure reports', text: 'Private PDF access' },
  ];

  const settings = data?.settings || {};
  const phone = settings.contact_phone || BRAND.phone;

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span className="hero-pulse" aria-hidden="true" />
              <Sparkles size={13} /> Pathology &amp; Diagnostic Laboratory
            </span>
            <h1>
              Precision in every diagnosis, <em>from booking to report.</em>
            </h1>
            <p className="hero-lead">
              Avinya Diagnostics is a modern pathology laboratory appointment and sample tracking
              platform. Choose your tests or a health checkup package, pick a test center and
              collection slot, and follow every stage online.
            </p>
            <form className="hero-search hero-search-enhanced" onSubmit={onSearch} role="search">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search lab tests — e.g. CBC, HbA1c, Thyroid"
                aria-label="Search lab tests"
              />
              <button type="submit" className="btn btn-primary">
                <Search size={16} /> Search Tests
              </button>
            </form>
            <div className="hero-quick-searches" aria-label="Popular test searches">
              <span>Popular</span>
              {['CBC', 'HbA1c', 'Thyroid', 'Lipid Profile'].map((term) => (
                <button key={term} type="button" onClick={() => onQuickSearch(term)}>
                  {term}
                </button>
              ))}
            </div>
            <div className="hero-cta-row">
              <Link to="/book" className="btn btn-light">
                Book Appointment <ArrowRight size={15} />
              </Link>
              <Link to="/track" className="btn btn-hero-ghost">
                Track Appointment
              </Link>
            </div>
            <ul className="hero-points hero-points-rich">
              {trustPoints.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="hero-point-icon"><Icon size={16} /></span>
                  <span className="hero-point-copy">
                    <strong>{title}</strong>
                    <small>{text}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="hero-visual" aria-label="Illustrative sample collection and appointment tracking preview">
            <div className="hero-visual-stage">
              <div className="hero-media-frame">
                <img
                  src="/images/diagnostics/sample-collection-tube.jpg"
                  alt="Illustrative scene: a laboratory professional holding a blood sample tube after collection."
                  loading="eager"
                  decoding="async"
                  fetchpriority="high"
                />
                <span className="hero-media-tag"><Sparkles size={12} /> Illustrative visual</span>
                <span className="hero-media-pill"><ShieldCheck size={13} /> Secure report downloads</span>
              </div>

              <figure className="hero-thumb-frame">
                <img
                  src="/images/diagnostics/sample-collection-prep.jpg"
                  alt="Illustrative scene: a laboratory professional preparing a seated patient for blood sample collection."
                  loading="lazy"
                  decoding="async"
                />
                <span className="media-illustrative-tag">Illustrative</span>
              </figure>

              <div className="hero-track-card">
                <div className="hero-track-head">
                  <span className="hero-track-icon"><ClipboardList size={18} /></span>
                  <div>
                    <span className="hero-track-eyebrow">Appointment tracking</span>
                    <h3>Every step, clearly tracked</h3>
                  </div>
                </div>
                <ol className="hero-track-steps">
                  {[
                    ['01', 'Book tests & pick a slot'],
                    ['02', 'Sample collected at home or lab'],
                    ['03', 'Tested, checked & verified'],
                    ['04', 'Report ready in your account'],
                  ].map(([num, text]) => (
                    <li key={num}>
                      <span>{num}</span>
                      <p>{text}</p>
                    </li>
                  ))}
                </ol>
                <div className="hero-track-foot">
                  <span className="hero-track-meta">
                    <span className="hero-live-dot" aria-hidden="true" />
                    10-stage workflow{centersCount > 0 ? ` · ${centersCount} test centers` : ''}
                  </span>
                  <Link to="/track" className="btn btn-secondary btn-sm">
                    Track <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
            <p className="hero-visual-note">Illustrative scenes — not photographs of an actual Avinya Diagnostics facility.</p>
          </aside>
        </div>
      </section>

      {loading && (
        <section className="section">
          <div className="container"><LoadingState label="Loading laboratory catalogue…" /></div>
        </section>
      )}
      {error && (
        <section className="section">
          <div className="container"><ErrorState error={error} onRetry={reload} /></div>
        </section>
      )}

      {data && (
        <>
          <section className="section">
            <div className="container">
              <div className="section-head">
                <div>
                  <span className="section-eyebrow">Popular Investigations</span>
                  <h2 className="section-title">Popular lab tests</h2>
                  <p className="section-sub">Frequently booked pathology tests. View preparation instructions and book a slot that suits you.</p>
                </div>
                <Link to="/tests" className="btn btn-secondary btn-sm">View all tests <ArrowRight size={14} /></Link>
              </div>
              {data.popular_tests.length > 0 ? (
                <div className="grid-3">
                  {data.popular_tests.slice(0, 6).map((test) => (
                    <TestCard key={test.id} test={test} />
                  ))}
                </div>
              ) : (
                <SkeletonCards count={3} />
              )}
            </div>
          </section>

          <section className="section alt">
            <div className="container">
              <div className="section-head">
                <div>
                  <span className="section-eyebrow">Health Checkup Packages</span>
                  <h2 className="section-title">Packages that cover more at once</h2>
                  <p className="section-sub">Combine commonly requested investigations into a single appointment.</p>
                </div>
                <Link to="/packages" className="btn btn-secondary btn-sm">All packages <ArrowRight size={14} /></Link>
              </div>
              {data.packages.length > 0 ? (
                <div className="grid-3">
                  {data.packages.slice(0, 3).map((pkg) => (
                    <PackageCard key={pkg.id} pkg={pkg} />
                  ))}
                </div>
              ) : (
                <div className="state-box">No packages are published yet.</div>
              )}
            </div>
          </section>

          <section className="section">
            <div className="container">
              <div className="section-head">
                <div>
                  <span className="section-eyebrow">Why Avinya Diagnostics</span>
                  <h2 className="section-title">Built around laboratory workflows</h2>
                  <p className="section-sub">Every booking, sample and report is tracked as part of one clear process.</p>
                </div>
              </div>
              <div className="grid-4">
                {[
                  { icon: ClipboardList, title: 'Transparent tracking', text: 'Follow each appointment stage with timestamps from booking to report delivery.' },
                  { icon: Home, title: 'Home sample collection', text: 'Choose home collection where available and enter your address during booking.' },
                  { icon: FileText, title: 'Digital reports', text: 'Verified reports are published to your patient account as downloadable PDFs.' },
                  { icon: ShieldCheck, title: 'Controlled access', text: 'Role-based access ensures patients only see their own records and reports.' },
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

          <section className="section alt">
            <div className="container grid-2" style={{ alignItems: 'center', gap: '2rem' }}>
              <div>
                <span className="section-eyebrow">Home Sample Collection</span>
                <h2 className="section-title">Sample collection from your doorstep</h2>
                <p className="section-sub">
                  Select a test or package marked for home collection, choose a convenient
                  time slot and share your collection address. A sample collection agent can be
                  assigned to your appointment.
                </p>
                <div className="form-actions" style={{ marginTop: '1.1rem' }}>
                  <Link to="/home-collection" className="btn btn-secondary">Home collection details</Link>
                  <Link to="/book" className="btn btn-primary">Book with home collection</Link>
                </div>
              </div>
              <div className="stack">
                <IllustrativeImage
                  src="/images/diagnostics/sample-collection-prep.jpg"
                  alt="Illustrative scene: a laboratory professional preparing a seated patient for blood sample collection."
                  caption="Illustrative scene — sample collection preparation. Not a photograph of an actual Avinya Diagnostics facility."
                />
                <div className="panel">
                  <div className="panel-head"><h3>What to expect</h3></div>
                  <div className="panel-body">
                    <div className="timeline">
                      {[
                        ['Choose tests', 'Pick tests or a package that supports home collection.'],
                        ['Pick date & time slot', 'Available slots are shown for your selected date.'],
                        ['Share your address', 'Enter the address and any instructions for the collector.'],
                        ['Track sample status', 'Follow collection, lab receipt and report progress online.'],
                      ].map(([title, meta]) => (
                        <div className="timeline-item" key={title}>
                          <span className="timeline-dot" />
                          <div className="timeline-title">{title}</div>
                          <div className="timeline-meta">{meta}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="section">
            <div className="container">
              <div className="section-head">
                <div>
                  <span className="section-eyebrow">How It Works</span>
                  <h2 className="section-title">Four simple steps</h2>
                </div>
              </div>
              <div className="grid-4">
                {[
                  { icon: FlaskConical, title: '1. Select tests', text: 'Browse individual tests or packages and choose what you need.' },
                  { icon: CalendarCheck, title: '2. Book a slot', text: 'Pick a date, available time slot and collection method.' },
                  { icon: Microscope, title: '3. Sample processing', text: 'Track collection, laboratory receipt and testing progress.' },
                  { icon: FileText, title: '4. Report delivery', text: 'Verified reports appear in your account for PDF download.' },
                ].map(({ icon: Icon, title, text }) => (
                  <div className="step-card" key={title}>
                    <span className="feature-icon"><Icon size={20} /></span>
                    <h3 className="card-title">{title}</h3>
                    <p className="card-desc">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="section alt">
            <div className="container grid-2" style={{ alignItems: 'center', gap: '2rem' }}>
              <div className="panel">
                <div className="panel-head"><h3>Quality &amp; reliability in our workflow</h3></div>
                <div className="panel-body">
                  <ul className="info-list">
                    {[
                      'Every appointment has a unique reference number (TPL-YYYY-000001) for tracking.',
                      'Sample collection status is recorded separately from laboratory processing status.',
                      'A quality check stage is completed before a report is published to the patient account.',
                      'Report files are stored privately and downloads are authorised per patient account.',
                    ].map((line) => (
                      <li key={line} style={{ display: 'flex', gap: '0.55rem', fontSize: '0.88rem', alignItems: 'flex-start' }}>
                        <CheckCircle2 size={16} color="#2f8f28" style={{ marginTop: 2, flex: 'none' }} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/about" className="btn btn-secondary btn-sm" style={{ marginTop: '1rem' }}>
                    About Avinya Diagnostics
                  </Link>
                </div>
              </div>
              <div>
                <span className="section-eyebrow">Contact Information</span>
                <h2 className="section-title">Questions before booking?</h2>
                <p className="section-sub">
                  Reach the laboratory team using the confirmed contact details below. You can
                  also send an enquiry through the contact page.
                </p>
                <div className="contact-strip" style={{ marginTop: '1.1rem', gridTemplateColumns: '1fr' }}>
                  <div className="contact-tile">
                    <span className="feature-icon"><Phone size={18} /></span>
                    <div>
                      <h3>Phone</h3>
                      <p><a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a></p>
                    </div>
                  </div>
                  <div className="contact-tile">
                    <span className="feature-icon"><Instagram size={18} /></span>
                    <div>
                      <h3>Instagram</h3>
                      <p><a href={settings.instagram_url || BRAND.instagram} target="_blank" rel="noopener noreferrer">@avinya.diagnostics</a></p>
                    </div>
                  </div>
                  <div className="contact-tile">
                    <span className="feature-icon"><Facebook size={18} /></span>
                    <div>
                      <h3>Facebook</h3>
                      <p><a href={settings.facebook_url || BRAND.facebook} target="_blank" rel="noopener noreferrer">Avinya Diagnostics</a></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {data.faqs.length > 0 && (
            <section className="section">
              <div className="container narrow">
                <div className="section-head">
                  <div>
                    <span className="section-eyebrow">FAQs</span>
                    <h2 className="section-title">Common questions</h2>
                  </div>
                  <Link to="/faqs" className="btn btn-secondary btn-sm">All FAQs</Link>
                </div>
                <div className="faq-list">
                  {data.faqs.slice(0, 5).map((faq) => (
                    <details className="faq-item" key={faq.id}>
                      <summary className="faq-q">{faq.question}</summary>
                      <div className="faq-a">{faq.answer}</div>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="section tight">
            <div className="container">
              <div className="cta-band">
                <div>
                  <h2>Ready to book your lab test?</h2>
                  <p>Choose from individual tests or health checkup packages and pick a time that works for you.</p>
                </div>
                <div className="form-actions">
                  <Link to="/book" className="btn btn-light">Book Appointment <ArrowRight size={15} /></Link>
                  <Link to="/track" className="btn btn-light">Track Appointment</Link>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
