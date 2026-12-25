import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, FlaskConical, Home } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency } from '../../lib/api';

export default function PackageDetailPage() {
  const { id } = useParams();
  const { data: pkg, loading, error, reload } = useApi(`/public/packages/${id}`);

  return (
    <div>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <Link to="/packages">Test Packages</Link> / <span>{pkg?.name || 'Package details'}</span></div>
          <h1>{pkg?.name || 'Test package'}</h1>
          {pkg && <p>{pkg.test_count} tests included · Report in ~{pkg.report_turnaround_hours} hours</p>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          {loading && <LoadingState label="Loading package…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {pkg && (
            <div className="detail-grid">
              <div className="stack">
                <div className="panel">
                  <div className="panel-head"><h2>About this package</h2></div>
                  <div className="panel-body">
                    <p style={{ fontSize: '0.93rem', color: '#34535d' }}>{pkg.description || 'Package details are not available yet.'}</p>
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-head">
                    <h3>Tests included</h3>
                    <span className="badge badge-teal">{pkg.test_count} tests</span>
                  </div>
                  <div className="panel-body" style={{ padding: 0 }}>
                    <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                      <table className="data-table" style={{ minWidth: 560 }}>
                        <thead>
                          <tr>
                            <th>Test</th>
                            <th>Category</th>
                            <th>Sample type</th>
                            <th style={{ textAlign: 'right' }}>Individual price</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(pkg.items || []).map((item) => (
                            <tr key={item.id}>
                              <td>
                                <Link to={`/tests/${item.id}`} className="ref-link">{item.name}</Link>
                                <div className="cell-sub">{item.code}</div>
                              </td>
                              <td>{item.category_name}</td>
                              <td>{item.sample_type}</td>
                              <td style={{ textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              <aside className="summary-panel">
                <div className="section-label">Package summary</div>
                <div className="price" style={{ fontSize: '1.5rem' }}>{formatCurrency(pkg.price)}</div>
                <div className="price-note mb-2">Package price (demo catalogue)</div>
                <div className="info-list mb-2">
                  <div className="row"><dt><FlaskConical size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Included tests</dt><dd>{pkg.test_count}</dd></div>
                  <div className="row"><dt><Clock size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Turnaround</dt><dd>~{pkg.report_turnaround_hours} hours</dd></div>
                  <div className="row"><dt><Home size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Home collection</dt><dd>{Number(pkg.home_collection_available) === 1 ? 'Available' : 'Not available'}</dd></div>
                </div>
                <Link to={`/book?package=${pkg.id}`} className="btn btn-primary btn-block">
                  Book this package <ArrowRight size={15} />
                </Link>
                <Link to="/packages" className="btn btn-ghost btn-block" style={{ marginTop: '0.5rem' }}>All packages</Link>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
