import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CheckCircle2, Clock, Home, MapPin, UserCheck } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency } from '../../lib/api';
import PriceBlock from '../../components/common/PriceBlock';
import IllustrativeImage from '../../components/common/IllustrativeImage';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, webPageNode } from '../../lib/seo';

export default function HomeCollectionPage() {
  const { data: meta } = useApi('/public/meta');
  const { data: tests, loading, error, reload } = useApi('/public/tests', { home_collection: 1, per_page: 6, sort: 'popular' });
  const settings = meta?.settings || {};
  const enabled = settings.home_collection_enabled !== false;
  const charge = Number(settings.home_collection_charge || 0);

  return (
    <div>
      <Seo
        title="Home Sample Collection"
        description="Choose home sample collection where available on each test page. See how home sample collection works, pick a time slot and share your address during booking."
        path="/home-collection"
        jsonLd={[
          breadcrumbNode([
            { name: 'Home', path: '/' },
            { name: 'Home Sample Collection', path: '/home-collection' },
          ]),
          webPageNode({
            path: '/home-collection',
            name: 'Home sample collection',
            description: 'How home sample collection works at Avinya Diagnostics and which tests can be collected at home.',
            type: 'WebPage',
          }),
        ]}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Home Sample Collection</span></div>
          <h1>Home sample collection</h1>
          <p>Choose an eligible test or package, book a convenient slot and share your address for sample collection.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {!enabled && (
            <div className="alert alert-warn">
              Home sample collection is currently marked unavailable by the laboratory. You can still book a lab visit appointment.
            </div>
          )}
          <div className="grid-2" style={{ alignItems: 'start', gap: '2rem' }}>
            <div>
              <span className="section-eyebrow">How It Works</span>
              <h2 className="section-title">Four steps from booking to collection</h2>
              <div className="grid-2" style={{ marginTop: '1.1rem' }}>
                {[
                  { icon: Home, title: '1. Choose eligible tests', text: 'Look for tests or packages marked “Home collection”.' },
                  { icon: CalendarCheck, title: '2. Pick a slot', text: 'Choose available date and time slot during booking.' },
                  { icon: MapPin, title: '3. Share your address', text: 'Select Home Collection and enter your full collection address.' },
                  { icon: UserCheck, title: '4. Track collection', text: 'A collection agent is assigned and you follow status online.' },
                ].map(({ icon: Icon, title, text }) => (
                  <div className="step-card" key={title}>
                    <span className="feature-icon"><Icon size={19} /></span>
                    <h3 className="card-title">{title}</h3>
                    <p className="card-desc">{text}</p>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '1.2rem' }}>
                <IllustrativeImage
                  src="/images/diagnostics/sample-collection-tube.jpg"
                  alt="Illustrative scene: a laboratory professional holding a blood sample tube after collection."
                  caption="Illustrative scene — blood sample collection. Not a photograph of an actual Avinya Diagnostics facility."
                />
              </div>
              <div className="panel" style={{ marginTop: '1.2rem' }}>
                <div className="panel-head"><h3>Things to know</h3></div>
                <div className="panel-body">
                  <ul className="info-list">
                    <li style={{ display: 'flex', gap: '0.55rem', fontSize: '0.88rem' }}><CheckCircle2 size={16} color="#2f8f28" style={{ marginTop: 2, flex: 'none' }} /><span>Home collection availability is shown on each test and package page.</span></li>
                    <li style={{ display: 'flex', gap: '0.55rem', fontSize: '0.88rem' }}><CheckCircle2 size={16} color="#2f8f28" style={{ marginTop: 2, flex: 'none' }} /><span>Follow the preparation instructions shown for your selected tests.</span></li>
                    <li style={{ display: 'flex', gap: '0.55rem', fontSize: '0.88rem' }}><CheckCircle2 size={16} color="#2f8f28" style={{ marginTop: 2, flex: 'none' }} /><span>If a collection is missed or needs changing, contact the laboratory to reschedule.</span></li>
                    <li style={{ display: 'flex', gap: '0.55rem', fontSize: '0.88rem' }}><CheckCircle2 size={16} color="#2f8f28" style={{ marginTop: 2, flex: 'none' }} /><span>{charge > 0 ? `A home collection charge of ${formatCurrency(charge)} applies.` : 'No extra home collection charge is currently configured.'}</span></li>
                  </ul>
                </div>
              </div>
              <div className="form-actions" style={{ marginTop: '1.2rem' }}>
                <Link to="/book" className="btn btn-primary">Book with home collection <ArrowRight size={15} /></Link>
                <Link to="/faqs" className="btn btn-secondary">Read FAQs</Link>
              </div>
            </div>

            <div>
              <span className="section-eyebrow">Available for Home Collection</span>
              <h2 className="section-title">Tests you can book at home</h2>
              {loading && <LoadingState label="Loading home collection tests…" />}
              {error && <ErrorState error={error} onRetry={reload} />}
              {tests && (
                <div className="stack" style={{ marginTop: '1rem' }}>
                  {tests.items.length === 0 && (
                    <div className="state-box">No tests are currently marked for home collection.</div>
                  )}
                  {tests.items.map((test) => (
                    <div className="card" key={test.id} style={{ padding: '1rem 1.1rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div>
                        <div className="badge badge-teal mb-1">{test.category_name}</div>
                        <div className="card-title">{test.name}</div>
                        <div className="small-muted">
                          {test.sample_type} · Report in ~{test.report_turnaround_hours}h
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-block', textAlign: 'left' }}>
                          <PriceBlock
                            price={test.price}
                            standard_amount={test.standard_amount}
                            discount_percent={test.discount_percent}
                            discount_available={test.discount_available}
                            size="sm"
                          />
                        </div>
                        <div className="card-actions" style={{ justifyContent: 'flex-end', marginTop: '0.4rem' }}>
                          <Link to={`/tests/${test.id}`} className="btn btn-ghost btn-sm">Details</Link>
                          <Link to={`/book?test=${test.id}`} className="btn btn-primary btn-sm">Book</Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
