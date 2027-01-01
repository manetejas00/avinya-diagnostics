'use client';

import { Link } from '@/lib/router-compat';
import {
  ArrowRight,
  CalendarClock,
  FileCheck2,
  Home,
  Info,
  Phone,
  Radar,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';

/**
 * Temporary customer-facing "Tracking System Coming Soon" page.
 * Shown at /track while TRACKING_COMING_SOON is enabled. Contains no lookup form,
 * no sample status data and no progress indicators â€” only what is genuinely planned.
 */
export default function TrackingComingSoon() {
  const phoneHref = `tel:${BRAND.phone.replace(/\s+/g, '')}`;

  return (
    <div className="tracking-cs">
      <section className="page-hero tracking-cs-hero">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Appointment Tracking</span>
          </div>
          <div className="tracking-cs-status-row">
            <span className="tracking-cs-pill">
              <span className="tracking-cs-dot" aria-hidden="true" />
              Coming Soon
            </span>
          </div>
          <h1>Tracking System Coming Soon</h1>
          <p>
            We are working on bringing you real-time updates on your diagnostic bookings, home sample
            collection and report status. Our tracking experience will be available soon.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container narrow">
          <div className="panel tracking-cs-panel">
            <div className="panel-head">
              <h2>
                <Radar size={18} style={{ verticalAlign: '-3px', marginRight: 7 }} />
                What&rsquo;s coming
              </h2>
              <span className="badge badge-teal">Coming Soon</span>
            </div>
            <div className="panel-body">
              <p className="tracking-cs-lead">
                We are building a dedicated tracking experience so you can follow your diagnostic
                journey clearly, without needing to call the laboratory. Here is what it will cover:
              </p>
              <div className="tracking-cs-grid">
                <div className="tracking-cs-card">
                  <span className="feature-icon"><CalendarClock size={20} /></span>
                  <h3 className="card-title">Diagnostic bookings</h3>
                  <p className="card-desc">
                    Real-time updates on your diagnostic bookings, from confirmation through the
                    laboratory workflow.
                  </p>
                </div>
                <div className="tracking-cs-card">
                  <span className="feature-icon"><Home size={20} /></span>
                  <h3 className="card-title">Home sample collection</h3>
                  <p className="card-desc">
                    Stay informed about your home sample collection and when your sample reaches the
                    laboratory.
                  </p>
                </div>
                <div className="tracking-cs-card">
                  <span className="feature-icon"><FileCheck2 size={20} /></span>
                  <h3 className="card-title">Report status</h3>
                  <p className="card-desc">
                    Know when your report is being processed, verified and ready in your patient
                    account.
                  </p>
                </div>
              </div>
              <div className="alert alert-info tracking-cs-note">
                <Info size={16} style={{ flex: 'none', marginTop: 2 }} />
                <span>
                  Live tracking information is not available on this page yet. We will update this
                  page as soon as the tracking experience is ready.
                </span>
              </div>
            </div>
          </div>

          <div className="panel tracking-cs-help">
            <div className="panel-head">
              <h2>While you wait</h2>
            </div>
            <div className="panel-body">
              <p className="small-muted" style={{ marginTop: 0 }}>
                You can still book tests, explore our catalogue, or reach our team for help with an
                existing booking.
              </p>
              <div className="tracking-cs-actions">
                <Link to="/book" className="btn btn-primary">
                  Book a Test <ArrowRight size={15} />
                </Link>
                <Link to="/tests" className="btn btn-secondary">Explore Tests</Link>
                <Link to="/contact" className="btn btn-ghost">Contact Us</Link>
              </div>
              <div className="tracking-cs-contact">
                <Phone size={15} />
                <span>
                  Need help with an existing booking? Call{' '}
                  <a href={phoneHref}>{BRAND.phone}</a> or{' '}
                  <Link to="/contact">send us a message</Link>.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
