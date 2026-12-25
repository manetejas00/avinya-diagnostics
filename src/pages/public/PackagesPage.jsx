import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Home } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency } from '../../lib/api';

export default function PackagesPage() {
  const { data: packages, loading, error, reload } = useApi('/public/packages');

  return (
    <div>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Test Packages</span></div>
          <h1>Health checkup packages</h1>
          <p>Bundled pathology investigations covering commonly requested blood and urine tests in a single appointment.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {loading && <LoadingState label="Loading packages…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && packages && (
            <>
              {packages.length === 0 ? (
                <EmptyState title="No packages available yet" message="Please check back soon or browse individual lab tests." action={<Link to="/tests" className="btn btn-secondary btn-sm">Browse tests</Link>} />
              ) : (
                <div className="grid-3">
                  {packages.map((pkg) => (
                    <article className="package-card" key={pkg.id}>
                      <div className="card-meta">
                        <span className="badge badge-teal">{pkg.test_count} tests included</span>
                        {Number(pkg.home_collection_available) === 1 && <span className="badge badge-success">Home collection</span>}
                      </div>
                      <h3 className="card-title">{pkg.name}</h3>
                      <p className="card-desc">{pkg.description}</p>
                      <div className="package-items">
                        {(pkg.items || []).map((item) => (
                          <span key={item.id}>{item.name}</span>
                        ))}
                      </div>
                      <div className="card-meta" style={{ marginTop: '0.4rem' }}>
                        <span><Clock size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />Report in ~{pkg.report_turnaround_hours}h</span>
                        {Number(pkg.home_collection_available) === 1 && (
                          <span><Home size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />Home collection</span>
                        )}
                      </div>
                      <div className="card-price-row">
                        <div>
                          <div className="price">{formatCurrency(pkg.price)}</div>
                          <div className="price-note">Package price (demo catalogue)</div>
                        </div>
                        <div className="card-actions">
                          <Link to={`/packages/${pkg.id}`} className="btn btn-ghost btn-sm">View details</Link>
                          <Link to={`/book?package=${pkg.id}`} className="btn btn-primary btn-sm">Book package</Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              <div className="cta-band" style={{ marginTop: '2rem' }}>
                <div>
                  <h2>Not sure which package fits?</h2>
                  <p>Browse individual tests or contact the laboratory team for guidance on booking.</p>
                </div>
                <div className="form-actions">
                  <Link to="/tests" className="btn btn-light">Browse lab tests <ArrowRight size={15} /></Link>
                  <Link to="/contact" className="btn btn-light">Contact us</Link>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
