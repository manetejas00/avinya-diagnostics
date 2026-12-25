import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Check, Clock, FileText, FlaskConical, Home, Info, Package, ShoppingCart } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import PriceBlock from '../../components/common/PriceBlock';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../lib/api';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, medicalTestNode, truncate, webPageNode } from '../../lib/seo';

export default function TestDetailPage() {
  const { id } = useParams();
  const { data: test, loading, error, reload } = useApi(`/public/tests/${id}`);
  const { addItem, hasItem } = useCart();
  const inCart = test ? hasItem('test', test.id) : false;

  const testDescription = test
    ? truncate(
        test.what_it_does ||
          test.description ||
          `${test.name} — sample type ${test.sample_type}, preparation instructions, turnaround and pricing at Avinya Diagnostics.`,
        155
      )
    : 'View sample type, preparation instructions and pricing for diagnostic lab tests at Avinya Diagnostics.';
  const testJsonLd = test
    ? [
        breadcrumbNode([
          { name: 'Home', path: '/' },
          { name: 'Individual Lab Tests', path: '/tests' },
          { name: test.name, path: `/tests/${test.id}` },
        ]),
        webPageNode({
          path: `/tests/${test.id}`,
          name: test.name,
          description: testDescription,
          type: 'WebPage',
        }),
        medicalTestNode(test),
      ]
    : null;

  return (
    <div>
      <Seo
        title={test ? test.name : (error ? 'Lab test not found' : 'Lab test details')}
        description={testDescription}
        path={`/tests/${id}`}
        noindex={Boolean(error)}
        jsonLd={testJsonLd}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <Link to="/tests">Lab Tests</Link> / <span>{test?.name || 'Test details'}</span></div>
          <h1>{test?.name || 'Lab test details'}</h1>
          {test && (
            <p>{test.category_name} · Code {test.code} · Report in ~{test.report_turnaround_hours} hours</p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          {loading && <LoadingState label="Loading test details…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {test && (
            <div className="detail-grid">
              <div className="stack">
                <div className="panel">
                  <div className="panel-head">
                    <h2>About this test</h2>
                    <span className="badge badge-teal">{test.category_name}</span>
                  </div>
                  <div className="panel-body">
                    <p style={{ fontSize: '0.93rem', color: '#34535d' }}>
                      {test.description || 'Catalogue description is not available for this test yet.'}
                    </p>
                    <div className="divider" />
                    <div className="form-grid">
                      <div className="card" style={{ padding: '0.9rem 1rem' }}>
                        <div className="small-muted"><FlaskConical size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Sample type</div>
                        <div style={{ fontWeight: 700, marginTop: 3 }}>{test.sample_type}</div>
                        {test.sample_requirements && (
                          <div className="small-muted" style={{ marginTop: 4 }}>{test.sample_requirements}</div>
                        )}
                      </div>
                      <div className="card" style={{ padding: '0.9rem 1rem' }}>
                        <div className="small-muted"><Clock size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Expected turnaround</div>
                        <div style={{ fontWeight: 700, marginTop: 3 }}>Approximately {test.report_turnaround_hours} hours</div>
                      </div>
                      <div className="card" style={{ padding: '0.9rem 1rem' }}>
                        <div className="small-muted"><Home size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Home collection</div>
                        <div style={{ fontWeight: 700, marginTop: 3 }}>
                          {Number(test.home_collection_available) === 1 ? 'Available for home collection' : 'Not available for home collection'}
                        </div>
                      </div>
                      <div className="card" style={{ padding: '0.9rem 1rem' }}>
                        <div className="small-muted"><FileText size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Result delivery</div>
                        <div style={{ fontWeight: 700, marginTop: 3 }}>PDF report in your patient account</div>
                      </div>
                    </div>
                  </div>
                </div>

                {(test.what_it_does || test.why_it_is_done || test.how_it_is_done) && (
                  <div className="panel">
                    <div className="panel-head"><h3>Test details</h3></div>
                    <div className="panel-body">
                      <div className="stack" style={{ gap: '0.9rem' }}>
                        {test.what_it_does && (
                          <div>
                            <div className="section-label">What this test does</div>
                            <p style={{ fontSize: '0.9rem', color: '#34535d', whiteSpace: 'pre-line', marginTop: '0.2rem' }}>{test.what_it_does}</p>
                          </div>
                        )}
                        {test.why_it_is_done && (
                          <div>
                            <div className="section-label">Why this test is done</div>
                            <p style={{ fontSize: '0.9rem', color: '#34535d', whiteSpace: 'pre-line', marginTop: '0.2rem' }}>{test.why_it_is_done}</p>
                          </div>
                        )}
                        {test.how_it_is_done && (
                          <div>
                            <div className="section-label">How this test is done</div>
                            <p style={{ fontSize: '0.9rem', color: '#34535d', whiteSpace: 'pre-line', marginTop: '0.2rem' }}>{test.how_it_is_done}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="panel">
                  <div className="panel-head"><h3>Preparation instructions</h3></div>
                  <div className="panel-body">
                    <div className="alert alert-info">
                      <Info size={17} style={{ flex: 'none', marginTop: 2 }} />
                      <span>{test.preparation_instructions || 'No specific preparation instructions are listed for this test. Please follow advice from your clinician.'}</span>
                    </div>
                    <p className="small-muted">
                      Preparation information shown here is catalogue guidance. Always follow instructions
                      given by your clinician or the laboratory team.
                    </p>
                  </div>
                </div>

                {test.packages && test.packages.length > 0 && (
                  <div className="panel">
                    <div className="panel-head"><h3>Included in these packages</h3></div>
                    <div className="panel-body">
                      <div className="stack" style={{ gap: '0.55rem' }}>
                        {test.packages.map((pkg) => (
                          <div key={pkg.id} className="flex-row" style={{ justifyContent: 'space-between', borderBottom: '1px dashed var(--line-soft)', paddingBottom: '0.5rem' }}>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{pkg.name}</div>
                              <div className="small-muted">{formatCurrency(pkg.price)}</div>
                            </div>
                            <div className="card-actions">
                              <Link to={`/packages/${pkg.id}`} className="btn btn-ghost btn-sm">Details</Link>
                              <Link to={`/book?package=${pkg.id}`} className="btn btn-primary btn-sm">Book package</Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <aside className="summary-panel">
                <div className="section-label">Booking summary</div>
                <PriceBlock
                  price={test.price}
                  standard_amount={test.standard_amount}
                  discount_percent={test.discount_percent}
                  discount_available={test.discount_available}
                  size="lg"
                />
                <div className="info-list mb-2">
                  <div className="row"><dt>Code</dt><dd>{test.code}</dd></div>
                  <div className="row"><dt>Category</dt><dd>{test.category_name}</dd></div>
                  <div className="row"><dt>Turnaround</dt><dd>~{test.report_turnaround_hours} hours</dd></div>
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
                      addItem({ ...test, type: 'test' });
                      toast.success(`${test.name} added to cart.`);
                    }}
                  >
                    {inCart ? <Check size={15} /> : <ShoppingCart size={15} />} {inCart ? 'In cart' : 'Add to cart'}
                  </button>
                  <Link to={`/book?test=${test.id}`} className="btn btn-primary btn-block">
                    Book this test <ArrowRight size={15} />
                  </Link>
                  <Link to="/tests" className="btn btn-ghost btn-block">
                    Browse more tests
                  </Link>
                </div>
                <p className="small-muted" style={{ marginTop: '0.9rem' }}>
                  <Package size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Add more tests or a package to your cart before booking.
                </p>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
