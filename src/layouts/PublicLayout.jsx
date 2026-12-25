import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Facebook, Instagram, LogOut, Menu, Phone, ShoppingCart } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { BRAND } from '../lib/brand';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/tests', label: 'Tests' },
  { to: '/packages', label: 'Packages' },
  { to: '/home-collection', label: 'Home Collection' },
  { to: '/track', label: 'Track' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
];

function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { count } = useCart();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const dashboardPath = user?.role_name === 'patient' ? '/account' : '/admin';

  return (
    <header className="site-header">
      <div className="header-topline">
        <div className="container">
          <span>{BRAND.slogan}</span>
          <div className="topline-links">
            <a href={`tel:${BRAND.phone.replace(/\s+/g, '')}`}>
              <Phone size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              {BRAND.phone}
            </a>
            <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <Instagram size={13} />
            </a>
            <a href={BRAND.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <Facebook size={13} />
            </a>
          </div>
        </div>
      </div>
      <div className="container">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="Avinya Diagnostics home">
            <BrandLogo />
          </Link>

          <nav className="nav" aria-label="Primary navigation">
            <div className="nav-links">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end}>
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="nav-actions">
              <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
                <ShoppingCart size={17} />
                {count > 0 && <span className="cart-count">{count}</span>}
              </Link>
              {user ? (
                <>
                  <Link to={dashboardPath} className="btn btn-secondary btn-sm">
                    {user.role_name === 'patient' ? 'My Account' : 'Dashboard'}
                  </Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                    <LogOut size={14} /> Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                  <Link to="/register" className="btn btn-secondary btn-sm">Register</Link>
                </>
              )}
              <Link to="/book" className="btn btn-primary btn-sm">Book Appointment</Link>
            </div>
            <button
              type="button"
              className="mobile-toggle"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <Menu size={20} /> : <Menu size={20} />}
            </button>
          </nav>
        </div>
        <div className={`mobile-nav ${open ? 'open' : ''}`}>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
              {item.label}
            </NavLink>
          ))}
          <div className="mobile-actions">
            <Link to="/cart" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
              <ShoppingCart size={15} /> Cart{count > 0 ? ` (${count})` : ''}
            </Link>
            {user ? (
              <>
                <Link to={dashboardPath} className="btn btn-secondary btn-sm">{user.role_name === 'patient' ? 'My Account' : 'Dashboard'}</Link>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                <Link to="/register" className="btn btn-secondary btn-sm">Register</Link>
              </>
            )}
            <Link to="/book" className="btn btn-primary btn-sm">Book Appointment</Link>
          </div>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <BrandLogo variant="light" compact />
            <p className="footer-brand-note">
              {BRAND.slogan} Book pathology tests, track sample collection and manage reports
              from one secure patient account.
            </p>
            <div className="footer-socials" style={{ marginTop: '0.9rem' }}>
              <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <Instagram size={16} />
              </a>
              <a href={BRAND.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <Facebook size={16} />
              </a>
            </div>
          </div>
          <div>
            <h3 className="footer-heading">Quick Links</h3>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/services">Our Services</Link></li>
              <li><Link to="/packages">Test Packages</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="footer-heading">Patient Services</h3>
            <ul className="footer-links">
              <li><Link to="/tests">Individual Lab Tests</Link></li>
              <li><Link to="/book">Book Appointment</Link></li>
              <li><Link to="/track">Appointment Tracking</Link></li>
              <li><Link to="/home-collection">Home Sample Collection</Link></li>
              <li><Link to="/faqs">FAQs</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="footer-heading">Contact</h3>
            <ul className="footer-links">
              <li>
                <a href={`tel:${BRAND.phone.replace(/\s+/g, '')}`}>{BRAND.phone}</a>
              </li>
              <li>Instagram: @avinya.diagnostics</li>
              <li>Facebook: Avinya Diagnostics</li>
            </ul>
            <p style={{ marginTop: '0.8rem', fontSize: '0.78rem', color: '#8fbcc4' }}>
              For appointment and general information only — not a medical diagnosis. Always consult a
              qualified healthcare professional about your health.
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</span>
          <span>{BRAND.slogan}</span>
        </div>
      </div>
    </footer>
  );
}

export default function PublicLayout() {
  return (
    <>
      <Header />
      <main id="main-content">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
