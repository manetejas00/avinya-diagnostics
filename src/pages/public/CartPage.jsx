import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, FlaskConical, Home, ShoppingCart, Trash2 } from 'lucide-react';
import api, { formatCurrency } from '../../lib/api';
import { useCart } from '../../context/CartContext';
import PriceBlock from '../../components/common/PriceBlock';
import useApi from '../../hooks/useApi';
import { EmptyState, ErrorState } from '../../components/common/States';
import Seo from '../../components/common/Seo';

export default function CartPage() {
  const navigate = useNavigate();
  const { items, subtotal, testIds, packageIds, removeItem, replaceItems, count } = useCart();
  const { data: meta } = useApi('/public/meta');
  const [validating, setValidating] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const settings = meta?.settings || {};
  const homeCharge = Number(settings.home_collection_charge || 0);

  useEffect(() => {
    const key = `${testIds.join(',')}|${packageIds.join(',')}`;
    if (key === '|') return undefined;
    let active = true;
    setValidating(true);
    setError('');
    api
      .post('/public/cart/validate', { test_ids: testIds, package_ids: packageIds })
      .then((res) => {
        if (!active) return;
        const payload = res.data?.data;
        if (!payload) return;
        if (payload.missing && payload.missing.length > 0) {
          const removedNames = items
            .filter((item) => payload.missing.some((m) => m.type === item.type && Number(m.id) === Number(item.id)))
            .map((item) => item.name)
            .filter(Boolean);
          setNotice(
            `${removedNames.length > 0 ? removedNames.join(', ') : 'One or more items'} ${removedNames.length > 1 ? 'are' : 'is'} no longer available and ${removedNames.length > 1 ? 'were' : 'was'} removed from your cart.`
          );
        }
        replaceItems(payload.items || []);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'Could not refresh cart prices right now.');
      })
      .finally(() => {
        if (active) setValidating(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testIds.join(','), packageIds.join(',')]);

  const showHomeCharge = settings.home_collection_enabled !== false && homeCharge > 0 && !Number.isNaN(homeCharge);
  const estimatedTotal = useMemo(() => subtotal + (showHomeCharge ? homeCharge : 0), [subtotal, homeCharge, showHomeCharge]);

  return (
    <div>
      <Seo title="Your test selection" description="Review the lab tests and packages in your Avinya Diagnostics cart before choosing a collection date, time slot and payment method." path="/cart" noindex />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Cart</span></div>
          <h1>Your test selection</h1>
          <p>Review the tests and packages in your cart, then continue to choose your collection date, time slot and payment method.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {notice && <div className="alert alert-info" role="status">{notice}</div>}
          {error && <ErrorState error={error} />}

          {count === 0 ? (
            <EmptyState
              title="Your cart is empty"
              message="Browse diagnostic tests and packages to add them to your cart before booking."
              action={<Link to="/tests" className="btn btn-primary">Explore tests <ArrowRight size={15} /></Link>}
            />
          ) : (
            <div className="cart-layout">
              <div className="panel">
                <div className="panel-head">
                  <h2><ShoppingCart size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />Cart items ({count})</h2>
                  {validating && <span className="small-muted">Refreshing prices…</span>}
                </div>
                <div className="panel-body">
                  <div className="cart-list">
                    {items.map((item) => (
                      <div className="cart-item" key={`${item.type}-${item.id}`}>
                        <div className="cart-item-main">
                          <div className="card-meta">
                            <span className="badge badge-teal">{item.type === 'package' ? 'Package' : (item.category_name || 'Test')}</span>
                            {Number(item.home_collection_available) === 1 ? (
                              <span className="badge badge-success">Home collection</span>
                            ) : (
                              <span className="badge badge-muted">Home visit unavailable</span>
                            )}
                          </div>
                          <h3 className="cart-item-title">{item.name}</h3>
                          <div className="small-muted">
                            {item.code ? `Code: ${item.code} · ` : ''}
                            {item.sample_type || 'Multiple sample types'}
                            {item.report_turnaround_hours ? ` · Report in ~${item.report_turnaround_hours}h` : ''}
                          </div>
                        </div>
                        <div className="cart-item-side">
                          <PriceBlock
                            price={item.price}
                            standard_amount={item.standard_amount}
                            discount_percent={item.discount_percent}
                            discount_available={item.discount_available}
                            size="sm"
                          />
                          <div className="card-actions" style={{ marginTop: '0.45rem' }}>
                            {item.type === 'test' ? (
                              <Link to={`/tests/${item.id}`} className="btn btn-ghost btn-sm">
                                <FileText size={13} /> Details
                              </Link>
                            ) : (
                              <Link to={`/packages/${item.id}`} className="btn btn-ghost btn-sm">
                                <FileText size={13} /> Details
                              </Link>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => removeItem(item.type, item.id)}
                              aria-label={`Remove ${item.name} from cart`}
                            >
                              <Trash2 size={13} /> Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="cart-actions">
                    <Link to="/tests" className="btn btn-ghost"><FlaskConical size={15} /> Add more tests</Link>
                    <Link to="/packages" className="btn btn-ghost"><Home size={15} /> Browse packages</Link>
                  </div>
                </div>
              </div>

              <aside className="summary-panel">
                <div className="section-label">Summary</div>
                <div className="summary-row">
                  <span>Items ({count})</span>
                  <strong>{formatCurrency(subtotal)}</strong>
                </div>
                {showHomeCharge && (
                  <div className="summary-row">
                    <span>Home sample collection fee <small className="small-muted">(if home collection selected)</small></span>
                    <strong>{formatCurrency(homeCharge)}</strong>
                  </div>
                )}
                <div className="summary-row summary-total">
                  <span>{showHomeCharge ? 'Estimated total' : 'Total'}</span>
                  <strong>{formatCurrency(estimatedTotal)}</strong>
                </div>
                <p className="small-muted" style={{ margin: '0.5rem 0 0.9rem' }}>
                  Final amounts are confirmed on the booking page and in your booking confirmation.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={() => navigate('/book')}
                  disabled={validating}
                >
                  Continue to booking <ArrowRight size={15} />
                </button>
                <Link to="/tests" className="btn btn-ghost btn-block" style={{ marginTop: '0.5rem' }}>
                  Browse all tests
                </Link>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
