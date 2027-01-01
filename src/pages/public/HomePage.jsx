import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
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
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState, SkeletonCards } from '../../components/common/States';
import IllustrativeImage from '../../components/common/IllustrativeImage';
import PriceBlock from '../../components/common/PriceBlock';
import { useCart } from '../../context/CartContext';
import { BRAND } from '../../lib/brand';
import { formatCurrency } from '../../lib/api';
import Seo from '../../components/common/Seo';
import { DEFAULT_DESCRIPTION, webPageNode } from '../../lib/seo';

const partnerSites = [
  {
    name: 'Suburban Diagnostics',
    url: 'https://www.suburbandiagnostics.com/',
    logo: '/images/partners/suburban-diagnostics-official.webp',
    width: 226,
    height: 63,
  },
  {
    name: "Dr Agarwal's Eye Hospital",
    url: 'https://www.dragarwal.com/eye-hospital/virar/',
    logo: '/images/partners/dr-agarwals-eye-hospital.svg',
    width: 168,
    height: 68,
  },
  {
    name: 'AVC Dhanam Solutions',
    url: 'https://avcdhanam.com/',
    logo: '/images/partners/avc-dhanam-cropped.jpg',
    width: 957,
    height: 436,
  },
];

function TestCard({ test }) {
  const { addItem, hasItem } = useCart();
  const inCart = hasItem('test', test.id);
  return (
    <article className="test-card">
      <div className="card-meta">
        <span className="badge badge-teal">{test.category_name}</span>
        {Number(test.home_collection_available) === 1 && (
          <span className="badge badge-success">Home collection</span>
        )}
      </div>
      <h3 className="card-title"><Link to={`/tests/${test.id}`}>{test.name}</Link></h3>
      <p className="card-desc">{test.description}</p>
      <div className="card-meta">
        <span><FlaskConical size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />{test.sample_type}</span>
        <span><Clock size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />Report in ~{test.report_turnaround_hours}h</span>
      </div>
      <div className="card-price-row">
        <div>
          <PriceBlock
            price={test.price}
            standard_amount={test.standard_amount}
            discount_percent={test.discount_percent}
            discount_available={test.discount_available}
          />
          <div className="price-note">
            {Number(test.home_collection_available) === 1 ? 'Home collection available' : 'Lab collection only'}
          </div>
        </div>
        <div className="card-actions">
          <Link to={`/tests/${test.id}`} className="btn btn-ghost btn-sm">Details</Link>
          <button
            type="button"
            className={`btn btn-sm ${inCart ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => {
              if (inCart) {
                toast.success('Already in your cart.');
                return;
              }
              addItem({ ...test, type: 'test' });
              toast.success(`${test.name} added to cart.`);
            }}
          >
            <ShoppingCart size={13} /> {inCart ? 'In cart' : 'Add to cart'}
          </button>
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
  const { count } = useCart();

  const phone = BRAND.phone;

  return (
    <div>
      <Seo
        title="Avinya Diagnostics | Precision in Every Diagnosis."
        description="Book pathology lab tests and health checkup packages with Avinya Diagnostics. Browse lab tests, choose home sample collection where available, and access reports from your patient account."
        path="/"
        jsonLd={[
          webPageNode({
            path: '/',
            name: 'Avinya Diagnostics — Precision in Every Diagnosis.',
            description: DEFAULT_DESCRIPTION,
            type: 'WebPage',
          }),
        ]}
      />
      <section className="hero-lab" aria-labelledby="hero-title">
        <div className="container">
          <div className="hero-lab-grid">
            <div className="hero-lab-copy">
              <span className="hero-lab-eyebrow">
                <span className="hero-lab-dot" aria-hidden="true" /> Pathology &amp; Diagnostic Laboratory
              </span>
              <h1 id="hero-title" className="hero-lab-title">
                Precision in <span className="hero-lab-title-accent">Every Diagnosis.</span>
              </h1>
              <p className="hero-lab-lead">
                Book pathology lab tests and health checkup packages online with Avinya Diagnostics.
                Choose home sample collection where available and access your reports from your account.
              </p>
              <div className="hero-lab-ctas">
                <Link to="/book" className="hero-lab-btn hero-lab-btn-primary">
                  Book a Test <ArrowRight size={17} />
                </Link>
                <Link to="/tests" className="hero-lab-btn hero-lab-btn-outline">
                  Explore Tests
                </Link>
              </div>

              <ul className="hero-lab-checks" aria-label="What you can do online">
                <li className="hero-lab-check">
                  <span className="hero-lab-check-icon" aria-hidden="true"><FlaskConical size={17} /></span>
                  <span>
                    <strong>Lab tests &amp; health packages</strong>
                    <small>Browse the catalogue and choose what you need</small>
                  </span>
                </li>
                <li className="hero-lab-check">
                  <span className="hero-lab-check-icon" aria-hidden="true"><Home size={17} /></span>
                  <span>
                    <strong>Home sample collection</strong>
                    <small>Where available, choose your preferred slot online</small>
                  </span>
                </li>
                <li className="hero-lab-check">
                  <span className="hero-lab-check-icon" aria-hidden="true"><FileText size={17} /></span>
                  <span>
                    <strong>Reports in your account</strong>
                    <small>Sign in to view reports and booking details</small>
                  </span>
                </li>
              </ul>

              <a className="hero-lab-contact" href={`tel:${phone.replace(/\s+/g, '')}`}>
                <span className="hero-lab-contact-icon" aria-hidden="true"><Phone size={15} /></span>
                Need help choosing a test? <strong>{BRAND.phone}</strong>
              </a>
            </div>

            <div className="hero-lab-visual">
              <div className="hero-lab-frame-accent" aria-hidden="true" />
              <div className="hero-lab-frame-ring" aria-hidden="true" />
              <figure className="hero-lab-image-frame">
                <img
                  className="hero-lab-image"
                  src="/images/hero/home-sample-collection-hero.jpg"
                  alt="Illustrative image: a trained phlebotomist in scrubs and gloves collecting a blood sample from a seated patient at home."
                  width="1145"
                  height="827"
                  loading="eager"
                  decoding="async"
                  fetchpriority="high"
                />
                <figcaption className="hero-lab-visual-tag">Illustrative visual</figcaption>
              </figure>

              <div className="hero-lab-float hero-lab-float-top">
                <span className="hero-lab-float-icon hero-lab-float-icon-orange" aria-hidden="true">
                  <CalendarCheck size={18} />
                </span>
                <div>
                  <strong>Book online, collect at home</strong>
                  <small>Pick a date &amp; time slot where home collection is available</small>
                </div>
              </div>

              <div className="hero-lab-float hero-lab-float-bottom">
                <span className="hero-lab-float-icon hero-lab-float-icon-blue" aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <strong>Start with a test or package</strong>
                  <small>Lab tests, health checkups and home collection</small>
                </div>
                <Link to="/packages" className="hero-lab-mini-link">
                  Packages <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          <div className="hero-lab-rail" aria-label="Quick actions">
            <span className="hero-lab-rail-label">Explore Avinya</span>
            <div className="hero-lab-rail-links">
              <Link to="/tests"><Microscope size={15} aria-hidden="true" /> Lab tests</Link>
              <Link to="/packages"><ClipboardList size={15} aria-hidden="true" /> Health packages</Link>
              <Link to="/home-collection"><Home size={15} aria-hidden="true" /> Home collection</Link>
              <Link to="/book"><CalendarCheck size={15} aria-hidden="true" /> Book a test</Link>
            </div>
            <a className="hero-lab-rail-call" href={`tel:${phone.replace(/\s+/g, '')}`}>
              <Phone size={15} aria-hidden="true" /> {BRAND.phone}
            </a>
          </div>
        </div>
      </section>

      {count > 0 && (
        <div className="container" style={{ paddingTop: '0.9rem' }}>
          <div className="alert alert-info">
            <span>
              You have {count} {count === 1 ? 'item' : 'items'} in your cart.{' '}
              <Link to="/cart" className="ref-link">Review your cart</Link>
            </span>
          </div>
        </div>
      )}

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
          <section className="home-stat-strip" aria-label="What you can do online">
            <div className="container">
              <div className="home-stat-grid">
                {[
                  { icon: FlaskConical, title: 'Lab tests & health packages', text: 'Browse the catalogue and choose what you need', to: '/tests' },
                  { icon: Home, title: 'Home sample collection', text: 'Where available, choose your preferred slot online', to: '/home-collection' },
                  { icon: Microscope, title: 'Sample processing stages', text: 'Follow collection, lab receipt and testing progress', to: '/track' },
                  { icon: FileText, title: 'Reports in your account', text: 'Verified reports as downloadable PDFs', to: '/faqs' },
                ].map(({ icon: Icon, title, text, to }) => (
                  <Link className="home-stat" to={to} key={title}>
                    <span className="home-stat-icon" aria-hidden="true"><Icon size={19} /></span>
                    <span>
                      <strong>{title}</strong>
                      <small>{text}</small>
                    </span>
                    <ArrowRight className="home-stat-arrow" size={15} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="home-section home-catalogue" aria-labelledby="popular-tests-title">
            <div className="container">
              <div className="home-head">
                <div>
                  <span className="section-eyebrow">Popular Investigations</span>
                  <h2 className="section-title" id="popular-tests-title">Popular lab tests</h2>
                  <p className="section-sub">Frequently booked pathology tests. View preparation instructions and book a slot that suits you.</p>
                </div>
                <Link to="/tests" className="btn btn-secondary btn-sm">View all tests <ArrowRight size={14} /></Link>
              </div>
              {data.popular_tests.length > 0 ? (
                <div className="grid-3 home-grid">
                  {data.popular_tests.slice(0, 6).map((test) => <TestCard key={test.id} test={test} />)}
                </div>
              ) : (
                <SkeletonCards count={3} />
              )}
            </div>
          </section>

          <section className="home-section alt home-packages-band" aria-labelledby="packages-title">
            <div className="container">
              <div className="home-head">
                <div>
                  <span className="section-eyebrow">Health Checkup Packages</span>
                  <h2 className="section-title" id="packages-title">Packages that cover more at once</h2>
                  <p className="section-sub">Combine commonly requested investigations into a single appointment.</p>
                </div>
                <Link to="/packages" className="btn btn-secondary btn-sm">All packages <ArrowRight size={14} /></Link>
              </div>
              {data.packages.length > 0 ? (
                <div className="grid-3 home-grid">
                  {data.packages.slice(0, 3).map((pkg) => <PackageCard key={pkg.id} pkg={pkg} />)}
                </div>
              ) : (
                <div className="state-box">No packages are published yet.</div>
              )}
            </div>
          </section>

          <section className="home-steps-band" aria-labelledby="how-it-works-title">
            <div className="container">
              <div className="home-head home-head-dark">
                <div>
                  <span className="section-eyebrow">How It Works</span>
                  <h2 className="section-title" id="how-it-works-title">Four simple steps</h2>
                  <p className="section-sub">Every appointment follows one clear process — from selecting a test to receiving your report.</p>
                </div>
                <Link to="/book" className="btn btn-primary btn-sm">Start booking <ArrowRight size={14} /></Link>
              </div>
              <div className="home-step-grid">
                {[
                  { icon: FlaskConical, title: 'Select tests', text: 'Browse individual tests or packages and choose what you need.' },
                  { icon: CalendarCheck, title: 'Book a slot', text: 'Pick a date, available time slot and collection method.' },
                  { icon: Microscope, title: 'Sample processing', text: 'Track collection, laboratory receipt and testing progress.' },
                  { icon: FileText, title: 'Report delivery', text: 'Verified reports appear in your account for PDF download.' },
                ].map(({ icon: Icon, title, text }, index) => (
                  <article className="home-step" key={title}>
                    <span className="home-step-top">
                      <span className="home-step-icon" aria-hidden="true"><Icon size={19} /></span>
                      <span className="home-step-number">0{index + 1}</span>
                    </span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="home-section home-collection-band" aria-labelledby="home-collection-title">
            <div className="container home-collection-grid">
              <div className="home-collection-visual">
                <IllustrativeImage
                  src="/images/diagnostics/sample-collection-prep.jpg"
                  alt="Illustrative scene: a laboratory professional preparing a seated patient for blood sample collection."
                  caption="Illustrative scene — sample collection preparation. Not a photograph of an actual Avinya Diagnostics facility."
                />
                <div className="home-collection-steps">
                  {[
                    ['Choose tests', 'Pick tests or a package that supports home collection.'],
                    ['Pick date & time slot', 'Available slots are shown for your selected date.'],
                    ['Share your address', 'Enter the address and any instructions for the collector.'],
                    ['Track sample status', 'Follow collection, lab receipt and report progress online.'],
                  ].map(([title, text], index) => (
                    <div className="home-collection-step" key={title}>
                      <span className="home-collection-num" aria-hidden="true">{index + 1}</span>
                      <div>
                        <strong>{title}</strong>
                        <small>{text}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="home-collection-copy">
                <span className="section-eyebrow">Home Sample Collection</span>
                <h2 className="section-title" id="home-collection-title">Sample collection from your doorstep</h2>
                <p className="section-sub">Select a test or package marked for home collection, choose a convenient time slot and share your collection address. A sample collection agent can be assigned to your appointment.</p>
                <ul className="home-collection-points">
                  {[
                    'Choose an eligible test or package online',
                    'Pick your preferred date and available slot',
                    'Share your address and collection instructions',
                    'Follow every stage from collection to report',
                  ].map((item) => (
                    <li key={item}><CheckCircle2 size={16} aria-hidden="true" />{item}</li>
                  ))}
                </ul>
                <div className="form-actions" style={{ marginTop: '1.4rem' }}>
                  <Link to="/book" className="btn btn-primary">Book with home collection</Link>
                  <Link to="/home-collection" className="btn btn-secondary">Home collection details</Link>
                </div>
              </div>
            </div>
          </section>

          <section className="home-section alt home-trust-band" aria-labelledby="quality-title">
            <div className="container">
              <div className="home-trust-grid">
                <div className="home-trust-card">
                  <span className="section-eyebrow">Why Avinya Diagnostics</span>
                  <h2 className="section-title" id="quality-title">Built around laboratory workflows</h2>
                  <p className="section-sub">Every booking, sample and report is tracked as part of one clear process.</p>
                  <ul className="home-trust-list">
                    {[
                      'Every appointment has a unique reference number (TPL-YYYY-000001) for tracking.',
                      'Sample collection status is recorded separately from laboratory processing status.',
                      'A quality check stage is completed before a report is published to the patient account.',
                      'Report files are stored privately and downloads are authorised per patient account.',
                    ].map((line) => (
                      <li key={line}><CheckCircle2 size={17} aria-hidden="true" /><span>{line}</span></li>
                    ))}
                  </ul>
                  <Link to="/about" className="btn btn-secondary btn-sm" style={{ marginTop: '1.1rem' }}>About Avinya Diagnostics</Link>
                </div>

                <div className="home-trust-card home-trust-contact">
                  <span className="section-eyebrow">Contact Information</span>
                  <h2 className="section-title">Questions before booking?</h2>
                  <p className="section-sub">Reach the laboratory team using the confirmed contact details below. You can also send an enquiry through the contact page.</p>
                  <div className="contact-strip" style={{ marginTop: '1.1rem', gridTemplateColumns: '1fr' }}>
                    <div className="contact-tile">
                      <span className="feature-icon"><Phone size={18} /></span>
                      <div><h3>Phone</h3><p><a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a></p></div>
                    </div>
                    <div className="contact-tile">
                      <span className="feature-icon"><Instagram size={18} /></span>
                      <div><h3>Instagram</h3><p><a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">@avinya.diagnostics</a></p></div>
                    </div>
                    <div className="contact-tile">
                      <span className="feature-icon"><Facebook size={18} /></span>
                      <div><h3>Facebook</h3><p><a href={BRAND.facebook} target="_blank" rel="noopener noreferrer">Avinya Diagnostics</a></p></div>
                    </div>
                  </div>
                </div>
              </div>

              {data.faqs.length > 0 && (
                <div className="home-faq">
                  <div className="home-head">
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
              )}
            </div>
          </section>

          <section className="home-section tight home-cta-section">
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

          <section className="partner-strip" aria-labelledby="partners-title">
            <div className="container">
              <h2 className="partners-kicker" id="partners-title">Our partners</h2>
              <div className="partners-carousel">
                <div className="partners-carousel-track">
                  {[0, 1].map((copy) => (
                    <div className="partners-carousel-group" key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
                      {partnerSites.map((site) => (
                        <a
                          className="partner-card"
                          href={site.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          tabIndex={copy === 1 ? -1 : undefined}
                          aria-label={`Visit ${site.name} partner website (opens in a new tab)`}
                          key={site.name}
                        >
                          <span className="partner-logo-frame">
                            <img src={site.logo} alt="" width={site.width} height={site.height} loading={copy === 0 ? 'eager' : 'lazy'} decoding="async" />
                          </span>
                          <span className="partner-name">{site.name}</span>
                          <span className="partner-arrow" aria-hidden="true">↗</span>
                        </a>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
