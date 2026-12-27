import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Clock, FlaskConical, Search, ShoppingCart } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import Pagination from '../../components/common/Pagination';
import PriceBlock from '../../components/common/PriceBlock';
import { useCart } from '../../context/CartContext';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, itemListNode, webPageNode } from '../../lib/seo';

export default function TestsPage() {
  const { addItem, hasItem, count } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParam = searchParams.get('search') || '';
  const categoryParam = searchParams.get('category') || '';
  const sortParam = searchParams.get('sort') || 'popular';
  const pageParam = Math.max(1, Number(searchParams.get('page') || 1));

  const [searchInput, setSearchInput] = useState(searchParam);

  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  const { data: categories } = useApi('/public/categories');
  const { data, loading, error, reload } = useApi('/public/tests', {
    search: searchParam,
    category: categoryParam,
    sort: sortParam,
    page: pageParam,
    per_page: 9,
  });

  const setParam = (key, value) => {
    // Read the live URL rather than the render closure so a filter change immediately after
    // "Clear filters" cannot re-introduce the previous search/category params.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setParam('search', searchInput.trim());
  };

  const seoJsonLd = [
    breadcrumbNode([
      { name: 'Home', path: '/' },
      { name: 'Individual Lab Tests', path: '/tests' },
    ]),
    webPageNode({
      path: '/tests',
      name: 'Individual lab tests',
      description: 'Search pathology lab tests by name or category and review sample type, preparation instructions, test details and pricing.',
      type: 'CollectionPage',
    }),
  ];
  if (data?.items?.length) {
    seoJsonLd.push(
      itemListNode({
        path: '/tests',
        name: 'Individual lab tests',
        items: data.items.map((test) => ({ id: test.id, name: test.name })),
      })
    );
  }

  return (
    <div>
      <Seo
        title="Individual Lab Tests & Price List"
        description="Browse pathology lab tests at Avinya Diagnostics. Search by name or category, compare prices and discounts, and review sample type and preparation instructions."
        path="/tests"
        jsonLd={seoJsonLd}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Individual Lab Tests</span></div>
          <h1>Individual lab tests</h1>
          <p>Search pathology tests by name or category, review sample and preparation details, and book an appointment online.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="panel mb-2">
            <div className="panel-body">
              <form className="filters-row" onSubmit={onSearchSubmit}>
                <div className="search-box" style={{ flex: '1 1 280px' }}>
                  <Search size={16} />
                  <input
                    className="input"
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by test name, code or description…"
                    aria-label="Search tests"
                  />
                </div>
                <div className="field">
                  <label htmlFor="tests-category" className="field-label">Category</label>
                  <select
                    id="tests-category"
                    className="select"
                    value={categoryParam}
                    onChange={(e) => setParam('category', e.target.value)}
                  >
                    <option value="">All categories</option>
                    {(categories || []).map((cat) => (
                      <option key={cat.id} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="tests-sort" className="field-label">Sort by</label>
                  <select id="tests-sort" className="select" value={sortParam} onChange={(e) => setParam('sort', e.target.value === 'popular' ? '' : e.target.value)}>
                    <option value="popular">Popular first</option>
                    <option value="name">Name (A–Z)</option>
                    <option value="price_asc">Price: low to high</option>
                    <option value="price_desc">Price: high to low</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary">Search</button>
                {(searchParam || categoryParam) && (
                  <button type="button" className="btn btn-ghost" onClick={() => setSearchParams({}, { replace: true })}>
                    Clear filters
                  </button>
                )}
              </form>
            </div>
          </div>

          {loading && <LoadingState label="Loading tests…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && data && (
            <>
              <div className="toolbar">
                <span className="result-count">
                  {data.pagination.total} {data.pagination.total === 1 ? 'test' : 'tests'} found
                  {searchParam ? ` for “${searchParam}”` : ''}.
                </span>
              </div>
              {data.items.length === 0 ? (
                <EmptyState
                  title="No tests match your filters"
                  message="Try a different search term, clear the category filter, or browse all available tests."
                  action={<button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchParams({}, { replace: true })}>Clear filters</button>}
                />
              ) : (
                <>
                {count > 0 && (
                  <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
                    <span>
                      You have {count} {count === 1 ? 'item' : 'items'} in your cart.{' '}
                      <Link to="/cart" className="ref-link">Review your cart</Link>
                    </span>
                  </div>
                )}
                <div className="grid-3">
                  {data.items.map((test) => {
                    const inCart = hasItem('test', test.id);
                    return (
                      <article className="test-card" key={test.id}>
                        <div className="card-meta">
                          <span className="badge badge-teal">{test.category_name}</span>
                          {Number(test.home_collection_available) === 1 && (
                            <span className="badge badge-success">Home collection</span>
                          )}
                        </div>
                        <h3 className="card-title"><Link to={`/tests/${test.id}`}>{test.name}</Link></h3>
                        <div className="small-muted">Code: {test.code}</div>
                        <p className="card-desc">{test.description}</p>
                        <div className="card-meta">
                          <span><FlaskConical size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />{test.sample_type}</span>
                          <span><Clock size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />~{test.report_turnaround_hours}h</span>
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
                              {inCart ? <Check size={13} /> : <ShoppingCart size={13} />} {inCart ? 'In cart' : 'Add to cart'}
                            </button>
                            <Link to={`/book?test=${test.id}`} className="btn btn-primary btn-sm">Book now</Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                </>
              )}
              <Pagination pagination={data.pagination} onPageChange={(page) => setParam('page', String(page))} />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
