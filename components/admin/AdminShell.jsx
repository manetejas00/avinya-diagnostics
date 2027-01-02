'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from '@/lib/router-compat';
import Seo from '@/components/common/Seo';
import {
  CalendarDays,
  FlaskConical,
  FolderTree,
  HelpCircle,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  ScrollText,
  Database,
  Settings,
  ShieldCheck,
  Target,
  ListChecks,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  FileText,
  ClipboardList,
} from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';

function buildGroups(hasPermission) {
  return [
    {
      title: 'Overview',
      items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, permission: 'dashboard.view' }],
    },
    {
      title: 'Operations',
      items: [
        { to: '/admin/appointments', label: 'Appointments', icon: CalendarDays, permission: 'appointments.view' },
        { to: '/admin/home-collections', label: 'Home Collections', icon: Truck, permission: 'appointments.view' },
        { to: '/admin/samples', label: 'Sample Collections', icon: ClipboardList, permission: 'samples.view' },
        { to: '/admin/reports', label: 'Reports', icon: FileText, permission: 'reports.view' },
        { to: '/admin/payments', label: 'Payments & Invoices', icon: Wallet, permission: 'payments.view' },
      ],
    },
    {
      title: 'Enquiries & CRM',
      items: [
        { to: '/admin/crm', label: 'Enquiry Overview', icon: Target, permission: 'crm.view', end: true },
        { to: '/admin/crm/leads', label: 'Leads', icon: UserPlus, permission: 'crm.view' },
        { to: '/admin/crm/activities', label: 'Follow-ups & Tasks', icon: ListChecks, permission: 'crm.view' },
      ],
    },
    {
      title: 'Catalogue & Patients',
      items: [
        { to: '/admin/tests', label: 'Lab Tests', icon: FlaskConical, permission: 'tests.view' },
        { to: '/admin/pricing', label: 'Pricing', icon: IndianRupee, permission: 'pricing.view' },
        { to: '/admin/packages', label: 'Test Packages', icon: Package, permission: 'tests.view' },
        { to: '/admin/categories', label: 'Test Categories', icon: FolderTree, permission: 'tests.view' },
        { to: '/admin/patients', label: 'Patients', icon: Users, permission: 'patients.view' },
      ],
    },
    {
      title: 'Administration',
      items: [
        { to: '/admin/collectors', label: 'Sample Collectors', icon: UserCheck, permission: 'users.view' },
        { to: '/admin/users', label: 'Staff & Users', icon: ShieldCheck, permission: 'users.view' },
        { to: '/admin/settings', label: 'Settings & Slots', icon: Settings, permission: 'settings.view' },
        { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle, permission: 'settings.view' },
        { to: '/admin/contact-messages', label: 'Contact Messages (legacy)', icon: MessageSquare, permission: 'contact.view' },
        { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText, permission: 'audit.view' },
        { to: '/admin/seeders', label: 'Seeders', icon: Database, role: 'super_admin' },
      ],
    },
    {
      title: 'Avinya Care Foundation (separate domain)',
      items: [
        { to: 'https://avinyacarefoundation.org/admin', label: 'NGO admin overview', icon: ShieldCheck, external: true, permission: 'dashboard.view' },
        { to: 'https://avinyacarefoundation.org/admin/submissions', label: 'Donations & submissions', icon: ClipboardList, external: true, permission: 'dashboard.view' },
        { to: 'https://avinyacarefoundation.org/admin/camps', label: 'Health camps', icon: CalendarDays, external: true, permission: 'dashboard.view' },
      ],
    },
  ];
}

const routeTitles = [
  ['/admin/crm/leads/', 'Lead Details'],
  ['/admin/crm/leads', 'Leads'],
  ['/admin/crm/activities', 'Follow-ups & Tasks'],
  ['/admin/crm', 'Enquiry Overview'],
  ['/admin/appointments/new', 'Create Appointment'],
  ['/admin/appointments/', 'Appointment Details'],
  ['/admin/appointments', 'Appointments'],
  ['/admin/tests/import', 'Import Tests'],
  ['/admin/home-collections', 'Home Collections'],
  ['/admin/samples', 'Sample Collections'],
  ['/admin/reports', 'Reports'],
  ['/admin/payments', 'Payments & Invoices'],
  ['/admin/tests', 'Lab Tests'],
  ['/admin/pricing', 'Test Pricing & Margin Report'],
  ['/admin/packages', 'Test Packages'],
  ['/admin/categories', 'Test Categories'],
  ['/admin/patients', 'Patients'],
  ['/admin/users', 'Staff & Users'],
  ['/admin/collectors', 'Sample Collectors'],
  ['/admin/settings', 'Settings & Slots'],
  ['/admin/faqs', 'FAQs'],
  ['/admin/contact-messages', 'Contact Messages (legacy)'],
  ['/admin/seeders', 'Seeders'],
  ['/admin/audit-logs', 'Audit Logs'],
];

export default function AdminShell({ children }) {
  const { user, hasPermission, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  const groups = useMemo(
    () =>
      buildGroups(hasPermission)
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => {
            if (item.role && user?.role_name !== item.role) return false;
            if (item.permission) return hasPermission(item.permission);
            return true;
          }),
        }))
        .filter((group) => group.items.length > 0),
    [hasPermission, user?.role_name]
  );

  const title =
    routeTitles.find(([prefix]) => location.pathname === prefix || location.pathname.startsWith(prefix))?.[1] ||
    'Laboratory Management';

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="dashboard-shell">
      <Seo title="Laboratory Management" description="Avinya Diagnostics laboratory administration." noindex />
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Admin navigation">
        <button
          type="button"
          className="sidebar-close"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
        <div className="sidebar-brand">
          <Link to="/admin" className="sidebar-brand-link" aria-label="Avinya Diagnostics admin home">
            <BrandLogo variant="light" compact />
            <span className="sidebar-brand-name">Laboratory<br />Portal</span>
          </Link>
        </div>
        <div className="sidebar-user">
          <span className="sidebar-avatar" aria-hidden="true">
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </span>
          <div>
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.role_label}</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="sidebar-section-title">{group.title}</div>
              {group.items.map(({ to, label, icon: Icon, end, external }) =>
                external ? (
                  <a key={to} href={to} target="_blank" rel="noopener noreferrer" className="sidebar-link">
                    <Icon size={16} /> {label}
                  </a>
                ) : (
                  <NavLink key={to} to={to} end={end} className="sidebar-link">
                    <Icon size={16} /> {label}
                  </NavLink>
                ),
              )}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Link to="/" className="sidebar-link" style={{ marginBottom: '0.2rem' }}>
            View public website
          </Link>
          <button type="button" className="sidebar-link" onClick={handleLogout} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'show' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />
      <div className="dashboard-main">
        <div className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <span className="dash-topbar-title">{title}</span>
          </div>
          <div className="dash-topbar-right">
            <span className="small" style={{ display: 'none' }} />
            <span className="badge badge-teal">{user?.role_label}</span>
          </div>
        </div>
        <div className="dashboard-content">
          {children}
        </div>
      </div>
    </div>
  );
}
