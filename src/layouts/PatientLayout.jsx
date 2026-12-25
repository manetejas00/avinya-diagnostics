import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, FileText, Home, LogOut, ReceiptText, UserRound, Users } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import Seo from '../components/common/Seo';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/account', label: 'Overview', end: true, icon: Home },
  { to: '/account/appointments', label: 'Appointments', icon: BookOpen },
  { to: '/account/family', label: 'Family Members', icon: Users },
  { to: '/account/reports', label: 'Reports', icon: FileText },
  { to: '/account/invoices', label: 'Invoices', icon: ReceiptText },
  { to: '/account/notifications', label: 'Notifications', icon: Bell },
  { to: '/account/profile', label: 'Profile', icon: UserRound },
];

export default function PatientLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Seo title="Patient Account" description="Manage your Avinya Diagnostics appointments, reports, invoices and profile." noindex />
      <div className="portal-top">
        <div className="container portal-top-inner">
          <Link to="/" className="brand" aria-label="Avinya Diagnostics home">
            <BrandLogo compact />
          </Link>
          <div className="portal-nav portal-scroll" aria-label="Patient account navigation">
            {links.map(({ to, label, end, icon: Icon }) => (
              <NavLink key={to} to={to} end={end}>
                <Icon size={15} /> {label}
              </NavLink>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Link to="/book" className="btn btn-primary btn-sm">Book Appointment</Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </div>
      <main className="portal-content container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap' }}>
          <span className="small">Signed in as <strong>{user?.name}</strong> ({user?.email})</span>
          <Link to="/track" className="small">Public appointment tracker →</Link>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
