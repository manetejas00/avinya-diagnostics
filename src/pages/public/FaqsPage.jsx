import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, faqPageNode, webPageNode } from '../../lib/seo';

export default function FaqsPage() {
  const { data: faqs, loading, error, reload } = useApi('/public/faqs');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(() => {
    const set = new Set((faqs || []).map((f) => f.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [faqs]);

  const filtered = useMemo(() => {
    return (faqs || []).filter((faq) => {
      const matchCategory = category === 'all' || faq.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch = !q || faq.question.toLowerCase().includes(q) || faq.answer.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [faqs, search, category]);

  const faqJsonLd = [
    breadcrumbNode([
      { name: 'Home', path: '/' },
      { name: 'FAQs', path: '/faqs' },
    ]),
    webPageNode({
      path: '/faqs',
      name: 'Frequently asked questions',
      description: 'Answers to common questions about booking lab tests, home sample collection, reports, payments and accounts at Avinya Diagnostics.',
      type: 'WebPage',
    }),
  ];
  // FAQPage markup describes the visible Q&A; Google no longer shows FAQ rich results
  // (retired May 2026) — this is for schema.org / answer-engine understanding.
  if (Array.isArray(faqs) && faqs.length > 0) {
    faqJsonLd.push(faqPageNode(faqs));
  }

  return (
    <div>
      <Seo
        title="Frequently Asked Questions (FAQs)"
        description="Answers to common questions about booking lab tests, home sample collection, reports, payments, accounts and appointment tracking at Avinya Diagnostics."
        path="/faqs"
        jsonLd={faqJsonLd}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>FAQs</span></div>
          <h1>Frequently asked questions</h1>
          <p>Answers about booking, sample collection, tracking, reports, preparation and payments.</p>
        </div>
      </section>

      <section className="section">
        <div className="container narrow">
          <div className="filters-row mb-2">
            <div className="search-box" style={{ flex: '1 1 260px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search FAQs…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search FAQs"
              />
            </div>
            <div className="field" style={{ minWidth: 180 }}>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
                {categories.map((c) => (
                  <option key={c} value={c}>{c === 'all' ? 'All categories' : c}</option>
                ))}
              </select>
            </div>
          </div>

          {loading && <LoadingState label="Loading FAQs…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && filtered.length === 0 && (
            <EmptyState
              title="No matching questions"
              message="Try a different search term, or contact the laboratory team for help."
              action={<Link to="/contact" className="btn btn-secondary btn-sm">Contact us</Link>}
            />
          )}
          {filtered.length > 0 && (
            <div className="faq-list">
              {filtered.map((faq) => (
                <details className="faq-item" key={faq.id}>
                  <summary className="faq-q">
                    <span>{faq.question}</span>
                    {faq.category && <span className="badge badge-teal">{faq.category}</span>}
                  </summary>
                  <div className="faq-a">{faq.answer}</div>
                </details>
              ))}
            </div>
          )}

          <div className="cta-band" style={{ marginTop: '2rem' }}>
            <div>
              <h2>Still have a question?</h2>
              <p>Send an enquiry through the contact page or call the laboratory during working hours.</p>
            </div>
            <Link to="/contact" className="btn btn-light">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
