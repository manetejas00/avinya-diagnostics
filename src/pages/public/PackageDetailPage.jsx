import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Check, Clock, FlaskConical, Home, ShoppingCart } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import PriceBlock from '../../components/common/PriceBlock';
import { useCart } from '../../context/CartContext';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, productNode, truncate, webPageNode } from '../../lib/seo';

export default function PackageDetailPage() {
  const { id } = useParams();
  const { data: pkg, loading, error, reload } = useApi(`/public/packages/${id}`);
  const { addItem, hasItem } = useCart();
  const inCart = pkg ? hasItem('package', pkg.id) : false;

  const pkgDescription = pkg
    ? truncate(
        pkg.description ||
          `${pkg.name} — a health checkup package with ${pkg.test_count ?? pkg.items?.length ?? 0} included tests at Avinya Diagnostics.`,
        155
      )
    : 'View the tests included, preparation guidance and pricing for health checkup packages at Avinya Diagnostics.';
  const pkgJsonLd = pkg
    ? [
        breadcrumbNode([
          { name: 'Home', path: '/' },
          { name: 'Test Packages', path: '/packages' },
          { name: pkg.name, path: `/packages/${pkg.id}` },
        ]),
        webPageNode({ path: `/packages/${pkg.id}`, name: pkg.name, description: pkgDescription, type: 'WebPage' }),
        productNode(pkg),
      ]
    : null;

  return (
    <div>
      <Seo
        title={pkg ? pkg.name : (error ? 'Test package not found' : 'Test package details')}
        description={pkgDescription}
        path={`/packages/${id}`}
        noindex={Boolean(error)}
        jsonLd={pkgJsonLd}
      />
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
                              <td style={{ textAlign: 'right' }}>
                                <PriceBlock
                                  price={item.price}
                                  standard_amount={item.standard_amount}
                                  discount_percent={item.discount_percent}
                                  discount_available={item.discount_available}
                                  size="sm"
                                />
                              </td>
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
                <PriceBlock price={pkg.price} size="lg" />
                <div className="info-list mb-2">
                  <div className="row"><dt><FlaskConical size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Included tests</dt><dd>{pkg.test_count}</dd></div>
                  <div className="row"><dt><Clock size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Turnaround</dt><dd>~{pkg.report_turnaround_hours} hours</dd></div>
                  <div className="row"><dt><Home size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Home collection</dt><dd>{Number(pkg.home_collection_available) === 1 ? 'Available' : 'Not available'}</dd></div>
                </div>
                <div className="stack" style={{ gap: '0.5rem' }}>
                  <button
                    type="button"
                    className={`btn btn-block ${inCart ? 'btn-secondary' : 'btn-ghost'}`}
                    onClick={() => {
                      if (inCart) {
                        toast.success('Already in your cart.');
                        return;
                      }
                      addItem({
                        type: 'package',
                        id: pkg.id,
                        name: pkg.name,
                        price: pkg.price,
                        sample_type: 'Multiple sample types',
                        report_turnaround_hours: pkg.report_turnaround_hours,
                        home_collection_available: pkg.home_collection_available,
                      });
                      toast.success(`${pkg.name} added to cart.`);
                    }}
                  >
                    {inCart ? <Check size={15} /> : <ShoppingCart size={15} />} {inCart ? 'In cart' : 'Add to cart'}
                  </button>
                  <Link to={`/book?package=${pkg.id}`} className="btn btn-primary btn-block">
                    Book this package <ArrowRight size={15} />
                  </Link>
                  <Link to="/packages" className="btn btn-ghost btn-block">All packages</Link>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
