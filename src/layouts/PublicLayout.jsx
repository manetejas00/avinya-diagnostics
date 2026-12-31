import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Facebook, Instagram, LogOut, Menu, Phone, ShoppingCart, X } from 'lucide-react';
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
  { to: '/ngo-support', label: 'NGO Support' },
];

function Header() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const mobileNavRef = useRef(null);
  const headerRef = useRef(null);
  const focusMainOnRouteRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { count } = useCart();

  useEffect(() => {
    setOpen(false);
    if (focusMainOnRouteRef.current) {
      focusMainOnRouteRef.current = false;
      requestAnimationFrame(() => document.getElementById('main-content')?.focus());
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event) => {
      if (!headerRef.current?.contains(event.target)) setOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 1280px)');
    const onResize = () => {
      if (!desktop.matches) return;
      const focused = document.activeElement;
      const focusedInMenu = mobileNavRef.current?.contains(focused);
      if (focusedInMenu || focused === menuButtonRef.current) {
        const href = focusedInMenu ? focused.getAttribute('href') : null;
        requestAnimationFrame(() => {
          const equivalent = [...document.querySelectorAll('.nav-links a')].find((link) => link.getAttribute('href') === href);
          (equivalent || headerRef.current?.querySelector('.brand'))?.focus();
        });
      }
      setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    desktop.addEventListener('change', onResize);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      desktop.removeEventListener('change', onResize);
    };
  }, [open]);

  const closeOnNavigation = (destination) => {
    focusMainOnRouteRef.current = destination !== location.pathname;
    setOpen(false);
    if (!focusMainOnRouteRef.current) menuButtonRef.current?.focus();
  };

  const handleLogout = async () => {
    focusMainOnRouteRef.current = true;
    setOpen(false);
    await logout();
    navigate('/');
  };

  const dashboardPath = user?.role_name === 'patient' ? '/account' : '/admin';

  return (
    <header
      className="site-header"
      ref={headerRef}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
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
              className={`mobile-toggle${open ? ' is-open' : ''}`}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-controls="mobile-primary-menu"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              ref={menuButtonRef}
            >
              {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
              <span className="mobile-toggle-label">{open ? 'Close' : 'Menu'}</span>
            </button>
          </nav>
        </div>
        <nav className={`mobile-nav ${open ? 'open' : ''}`} id="mobile-primary-menu" aria-label="Mobile navigation" hidden={!open} ref={mobileNavRef}>
          <div className="mobile-nav-inner">
            <p className="mobile-nav-heading">Explore</p>
            <div className="mobile-nav-grid">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className="mobile-nav-link" onClick={() => closeOnNavigation(item.to)}>
                  <span>{item.label}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </NavLink>
              ))}
            </div>
            <p className="mobile-nav-heading mobile-nav-heading-actions">Quick access</p>
            <div className="mobile-nav-quick">
              <Link to="/cart" onClick={() => closeOnNavigation('/cart')}>
                <ShoppingCart size={18} aria-hidden="true" /> Cart{count > 0 ? ` (${count})` : ''}
              </Link>
              <a href={`tel:${BRAND.phone.replace(/\s+/g, '')}`} onClick={() => setOpen(false)}>
                <Phone size={18} aria-hidden="true" /> Call us
              </a>
            </div>
            <div className="mobile-nav-account">
              {user ? (
                <>
                  <Link to={dashboardPath} onClick={() => closeOnNavigation(dashboardPath)}>{user.role_name === 'patient' ? 'My Account' : 'Dashboard'}</Link>
                  <button type="button" onClick={handleLogout}><LogOut size={16} aria-hidden="true" /> Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => closeOnNavigation('/login')}>Login</Link>
                  <Link to="/register" onClick={() => closeOnNavigation('/register')}>Register</Link>
                </>
              )}
            </div>
            <Link to="/book" className="mobile-nav-cta" onClick={() => closeOnNavigation('/book')}>
              Book Appointment <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </nav>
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
              <li><Link to="/ngo-support">Avinya Care Foundation ↗</Link></li>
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
              <li><a href={BRAND.foundation.assistance} target="_blank" rel="noopener noreferrer">Patient Financial Assistance ↗</a></li>
              <li><a href={BRAND.foundation.donate} target="_blank" rel="noopener noreferrer">Donate to Foundation ↗</a></li>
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
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
