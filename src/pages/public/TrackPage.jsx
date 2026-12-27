import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, FileText, Home, Phone, Search, UserRound } from 'lucide-react';
import api, { getErrorMessage, formatDate, formatDateTime } from '../../lib/api';
import ProgressTracker from '../../components/common/ProgressTracker';
import { LoadingState } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';
import TrackingComingSoon from '../../components/common/TrackingComingSoon';
import Seo from '../../components/common/Seo';
import { TRACKING_COMING_SOON } from '../../lib/features';
import { breadcrumbNode, webPageNode } from '../../lib/seo';
import { BRAND } from '../../lib/brand';

/**
 * Original customer-facing appointment tracking interface (lookup + progress).
 * Kept intact — re-enable by turning TRACKING_COMING_SOON off in src/lib/features.js
 * (or VITE_TRACKING_COMING_SOON=false).
 */
export function TrackLookupInterface() {
  const { user } = useAuth();
  const [appointmentRef, setAppointmentRef] = useState('');
  const [mobile, setMobile] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!appointmentRef.trim()) {
      setError('Please enter your appointment ID.');
      return;
    }
    if (!/^[0-9+\-\s]{7,20}$/.test(mobile.trim())) {
      setError('Please enter the registered mobile number used at booking.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/public/track/${encodeURIComponent(appointmentRef.trim().toUpperCase())}`, {
        params: { mobile: mobile.trim() },
      });
      setResult(data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not find an appointment for those details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Appointment Tracking</span></div>
          <h1>Track your appointment</h1>
          <p>Enter your appointment reference number and registered mobile number to see the latest status and progress.</p>
        </div>
      </section>

      <section className="section">
        <div className="container narrow">
          <div className="panel">
            <div className="panel-head">
              <h2>Appointment lookup</h2>
              {user?.role_name === 'patient' && (
                <Link to="/account/appointments" className="btn btn-ghost btn-sm">View my bookings</Link>
              )}
            </div>
            <div className="panel-body">
              <form onSubmit={onSubmit} noValidate>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="track-ref">Appointment ID *</label>
                    <input
                      id="track-ref"
                      className="input"
                      value={appointmentRef}
                      onChange={(e) => setAppointmentRef(e.target.value)}
                      placeholder="Example: TPL-2026-000001"
                      autoComplete="off"
                      maxLength={30}
                    />
                    <span className="hint">Shown on your booking confirmation and receipt.</span>
                  </div>
                  <div className="field">
                    <label htmlFor="track-mobile">Registered mobile number *</label>
                    <input
                      id="track-mobile"
                      className="input"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit mobile number"
                      inputMode="tel"
                      maxLength={20}
                    />
                    <span className="hint">Use the mobile number provided at the time of booking.</span>
                  </div>
                </div>
                {error && <div className="alert alert-error" role="alert">{error}</div>}
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    <Search size={15} /> {loading ? 'Checking…' : 'Track appointment'}
                  </button>
                  <Link to="/contact" className="btn btn-ghost">Need help?</Link>
                </div>
              </form>
            </div>
          </div>

          {loading && (
            <div className="mt-2"><LoadingState label="Looking up your appointment…" /></div>
          )}

          {result && (
            <div className="stack mt-2">
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <div className="small-muted">Appointment</div>
                    <h2 className="ref-link" style={{ fontSize: '1.05rem' }}>{result.appointment_ref}</h2>
                  </div>
                  <span className={`badge ${result.status === 'cancelled' ? 'badge-danger' : result.status === 'report_delivered' ? 'badge-success' : 'badge-teal'}`}>
                    {result.status_label}
                  </span>
                </div>
                <div className="panel-body">
                  <ProgressTracker progress={result.progress} status={result.status} cancelledReason={result.cancelled_reason} />
                  <div className="divider" />
                  <div className="info-list">
                    <div className="row"><dt><UserRound size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Patient</dt><dd>{result.patient_name}</dd></div>
                    <div className="row"><dt>Appointment date</dt><dd>{formatDate(result.appointment_date)}</dd></div>
                    <div className="row"><dt><Clock size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Time slot</dt><dd>{result.time_slot}</dd></div>
                    {result.laboratory?.name && (
                      <div className="row">
                        <dt><Building2 size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Laboratory</dt>
                        <dd>{result.laboratory.name}{result.laboratory.address ? ` · ${result.laboratory.address}` : ''}</dd>
                      </div>
                    )}
                    <div className="row"><dt><Home size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Collection method</dt><dd>{result.collection_method_label}</dd></div>
                    <div className="row"><dt>Last updated</dt><dd>{formatDateTime(result.status_updated_at)}</dd></div>
                    {result.expected_report_at && (
                      <div className="row"><dt>Expected report availability</dt><dd>{formatDateTime(result.expected_report_at)}</dd></div>
                    )}
                    {result.sample_status_label && (
                      <div className="row"><dt>Sample collection status</dt><dd>{result.sample_status_label}</dd></div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <div className="panel">
                  <div className="panel-head"><h3>Selected tests</h3></div>
                  <div className="panel-body">
                    <ul className="info-list">
                      {result.tests.map((test, idx) => (
                        <li key={idx} style={{ padding: '0.5rem 0', borderBottom: '1px dashed var(--line-soft)' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{test.name}</div>
                          <div className="small-muted">{test.type === 'package' ? 'Test package' : 'Lab test'} · {test.sample_type || 'Sample type as advised'}</div>
                        </li>
                      ))}
                    </ul>
                    <div className="alert alert-info mt-2">
                      <FileText size={16} style={{ flex: 'none', marginTop: 2 }} />
                      <span>
                        {result.report_available
                          ? 'Your report is available. Sign in to your patient account to download it.'
                          : 'Your report will appear in your patient account once it is verified and published.'}
                      </span>
                    </div>
                    {user?.role_name === 'patient' ? (
                      <Link to="/account/reports" className="btn btn-secondary btn-sm">Go to my reports</Link>
                    ) : (
                      <Link to="/login" className="btn btn-secondary btn-sm">Sign in to download reports</Link>
                    )}
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-head"><h3>Status history</h3></div>
                  <div className="panel-body">
                    <div className="timeline">
                      {[...result.history].reverse().map((row, idx) => (
                        <div className="timeline-item" key={idx}>
                          <span className="timeline-dot" />
                          <div className="timeline-title">{row.status_label}</div>
                          <div className="timeline-meta">{formatDateTime(row.created_at)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="panel-body flex-row" style={{ justifyContent: 'space-between' }}>
                  <span className="small-muted">
                    For assistance with this appointment, contact the laboratory at {BRAND.phone}.
                  </span>
                  <a href={`tel:${BRAND.phone.replace(/\s+/g, '')}`} className="btn btn-secondary btn-sm"><Phone size={14} /> Call laboratory</a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function TrackPage() {
  const trackJsonLd = [
    breadcrumbNode([
      { name: 'Home', path: '/' },
      { name: 'Appointment Tracking', path: '/track' },
    ]),
    webPageNode({
      path: '/track',
      name: TRACKING_COMING_SOON ? 'Tracking System Coming Soon' : 'Track your appointment',
      description: TRACKING_COMING_SOON
        ? 'Appointment progress tracking is coming soon at Avinya Diagnostics.'
        : 'Check your Avinya Diagnostics appointment status with your appointment reference and registered mobile number.',
      type: 'WebPage',
    }),
  ];

  if (TRACKING_COMING_SOON) {
    return (
      <>
        <Seo
          title="Appointment Tracking — Coming Soon"
          description="Appointment progress tracking is coming soon at Avinya Diagnostics. You can still view your booking status, reports and invoices in your patient account."
          path="/track"
          noindex
          jsonLd={trackJsonLd}
        />
        <TrackingComingSoon />
      </>
    );
  }
  return (
    <>
      <Seo
        title="Track your appointment"
        description="Track your Avinya Diagnostics appointment status with your appointment reference number and registered mobile number."
        path="/track"
        jsonLd={trackJsonLd}
      />
      <TrackLookupInterface />
    </>
  );
}
