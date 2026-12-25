import { Link } from 'react-router-dom';
import Seo from '../../components/common/Seo';

export default function NotFoundPage() {
  return (
    <section className="section">
      <Seo title="Page not found" description="The page you are looking for may have moved or no longer exists." noindex />
      <div className="container narrow">
        <div className="state-box" style={{ padding: '4rem 1.5rem' }}>
          <div style={{ fontSize: '2.6rem', fontWeight: 800, color: 'var(--teal-800)' }}>404</div>
          <h1 className="state-title">Page not found</h1>
          <p>The page you are looking for may have moved or no longer exists.</p>
          <div className="form-actions">
            <Link to="/" className="btn btn-primary">Back to home</Link>
            <Link to="/contact" className="btn btn-secondary">Contact us</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
