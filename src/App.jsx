import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import PatientLayout from './layouts/PatientLayout';
import AdminLayout from './layouts/AdminLayout';
import RequireAuth from './components/common/RequireAuth';
import { STAFF_ROLES } from './lib/brand';
import { useAuth } from './context/AuthContext';

// Public pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ServicesPage from './pages/public/ServicesPage';
import TestsPage from './pages/public/TestsPage';
import TestDetailPage from './pages/public/TestDetailPage';
import PackagesPage from './pages/public/PackagesPage';
import PackageDetailPage from './pages/public/PackageDetailPage';
import BookAppointmentPage from './pages/public/BookAppointmentPage';
import HomeCollectionPage from './pages/public/HomeCollectionPage';
import CartPage from './pages/public/CartPage';
import ContactPage from './pages/public/ContactPage';
import FaqsPage from './pages/public/FaqsPage';
import TrackPage from './pages/public/TrackPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import BootstrapSuperAdminPage from './pages/public/BootstrapSuperAdminPage';
import NotFoundPage from './pages/public/NotFoundPage';
import NgoSupportPage from './pages/public/NgoSupportPage';

// Patient pages
import PatientOverviewPage from './pages/patient/PatientOverviewPage';
import PatientAppointmentsPage from './pages/patient/PatientAppointmentsPage';
import PatientAppointmentDetailPage from './pages/patient/PatientAppointmentDetailPage';
import PatientFamilyPage from './pages/patient/PatientFamilyPage';
import PatientReportsPage from './pages/patient/PatientReportsPage';
import PatientInvoicesPage from './pages/patient/PatientInvoicesPage';
import PatientNotificationsPage from './pages/patient/PatientNotificationsPage';
import PatientProfilePage from './pages/patient/PatientProfilePage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage';
import AdminAppointmentNewPage from './pages/admin/AdminAppointmentNewPage';
import AdminAppointmentDetailPage from './pages/admin/AdminAppointmentDetailPage';
import AdminSamplesPage from './pages/admin/AdminSamplesPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminTestsPage from './pages/admin/AdminTestsPage';
import AdminTestImportPage from './pages/admin/AdminTestImportPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminPackagesPage from './pages/admin/AdminPackagesPage';
import AdminSeedersPage from './pages/admin/AdminSeedersPage';
import AdminPatientsPage from './pages/admin/AdminPatientsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminPricingPage from './pages/admin/AdminPricingPage';
import AdminHomeCollectionsPage from './pages/admin/AdminHomeCollectionsPage';
import AdminCollectorsPage from './pages/admin/AdminCollectorsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminFaqsPage from './pages/admin/AdminFaqsPage';
import AdminContactMessagesPage from './pages/admin/AdminContactMessagesPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';
import AdminCrmDashboardPage from './pages/admin/AdminCrmDashboardPage';
import AdminCrmLeadsPage from './pages/admin/AdminCrmLeadsPage';
import AdminCrmLeadDetailPage from './pages/admin/AdminCrmLeadDetailPage';
import AdminCrmActivitiesPage from './pages/admin/AdminCrmActivitiesPage';

function AdminHomeRoute() {
  const { hasPermission } = useAuth();
  if (hasPermission('dashboard.view')) return <AdminDashboardPage />;
  if (hasPermission('appointments.view')) return <Navigate to="/admin/appointments" replace />;
  return (
    <div className="state-box">
      <h3>Access denied</h3>
      <p>Your account does not have access to a dashboard module yet. Contact an administrator.</p>
    </div>
  );
}

/**
 * Customer booking page is for patients. Staff who can create appointments
 * (Admin, Super Admin, CRM) are sent to the admin Create Appointment page instead,
 * keeping any preselected test/package query params.
 */
function BookRoute() {
  const { user, loading, hasPermission } = useAuth();
  const location = useLocation();
  if (!loading && user && user.role_name !== 'patient' && hasPermission('appointments.create')) {
    const params = new URLSearchParams(location.search);
    const next = new URLSearchParams();
    if (params.get('test')) next.set('test', params.get('test'));
    if (params.get('package')) next.set('package', params.get('package'));
    const qs = next.toString();
    return <Navigate to={`/admin/appointments/new${qs ? `?${qs}` : ''}`} replace />;
  }
  return (
    <RequireAuth roles={['patient']}>
      <BookAppointmentPage />
    </RequireAuth>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/setup/super-admin" element={<BootstrapSuperAdminPage />} />
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/tests/:id" element={<TestDetailPage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/packages/:id" element={<PackageDetailPage />} />
        <Route path="/home-collection" element={<HomeCollectionPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/ngo-support" element={<NgoSupportPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/book" element={<BookRoute />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path="/account"
        element={
          <RequireAuth roles={['patient']}>
            <PatientLayout />
          </RequireAuth>
        }
      >
        <Route index element={<PatientOverviewPage />} />
        <Route path="appointments" element={<PatientAppointmentsPage />} />
        <Route path="appointments/:id" element={<PatientAppointmentDetailPage />} />
        <Route path="family" element={<PatientFamilyPage />} />
        <Route path="reports" element={<PatientReportsPage />} />
        <Route path="invoices" element={<PatientInvoicesPage />} />
        <Route path="notifications" element={<PatientNotificationsPage />} />
        <Route path="profile" element={<PatientProfilePage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireAuth roles={STAFF_ROLES}>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<RequireAuth roles={STAFF_ROLES}><AdminHomeRoute /></RequireAuth>} />
        <Route path="crm" element={<RequireAuth permission="crm.view"><AdminCrmDashboardPage /></RequireAuth>} />
        <Route path="crm/leads" element={<RequireAuth permission="crm.view"><AdminCrmLeadsPage /></RequireAuth>} />
        <Route path="crm/leads/:id" element={<RequireAuth permission="crm.view"><AdminCrmLeadDetailPage /></RequireAuth>} />
        <Route path="crm/activities" element={<RequireAuth permission="crm.view"><AdminCrmActivitiesPage /></RequireAuth>} />
        <Route path="appointments" element={<RequireAuth permission="appointments.view"><AdminAppointmentsPage /></RequireAuth>} />
        <Route path="appointments/new" element={<RequireAuth permission="appointments.create"><AdminAppointmentNewPage /></RequireAuth>} />
        <Route path="appointments/:id" element={<RequireAuth permission="appointments.view"><AdminAppointmentDetailPage /></RequireAuth>} />
        <Route path="home-collections" element={<RequireAuth permission="appointments.view"><AdminHomeCollectionsPage /></RequireAuth>} />
        <Route path="samples" element={<RequireAuth permission="samples.view"><AdminSamplesPage /></RequireAuth>} />
        <Route path="reports" element={<RequireAuth permission="reports.view"><AdminReportsPage /></RequireAuth>} />
        <Route path="payments" element={<RequireAuth permission="payments.view"><AdminPaymentsPage /></RequireAuth>} />
        <Route path="tests" element={<RequireAuth permission="tests.view"><AdminTestsPage /></RequireAuth>} />
        <Route path="tests/import" element={<RequireAuth permission="tests.manage"><AdminTestImportPage /></RequireAuth>} />
        <Route path="pricing" element={<RequireAuth permission="pricing.view"><AdminPricingPage /></RequireAuth>} />
        <Route path="categories" element={<RequireAuth permission="tests.view"><AdminCategoriesPage /></RequireAuth>} />
        <Route path="packages" element={<RequireAuth permission="tests.view"><AdminPackagesPage /></RequireAuth>} />
        <Route path="seeders" element={<RequireAuth roles={["super_admin"]}><AdminSeedersPage /></RequireAuth>} />
        <Route path="patients" element={<RequireAuth permission="patients.view"><AdminPatientsPage /></RequireAuth>} />
        <Route path="users" element={<RequireAuth permission="users.view"><AdminUsersPage /></RequireAuth>} />
        <Route path="collectors" element={<RequireAuth permission="users.view"><AdminCollectorsPage /></RequireAuth>} />
        <Route path="settings" element={<RequireAuth permission="settings.view"><AdminSettingsPage /></RequireAuth>} />
        <Route path="faqs" element={<RequireAuth permission="settings.view"><AdminFaqsPage /></RequireAuth>} />
        <Route path="contact-messages" element={<RequireAuth permission="contact.view"><AdminContactMessagesPage /></RequireAuth>} />
        <Route path="audit-logs" element={<RequireAuth permission="audit.view"><AdminAuditLogsPage /></RequireAuth>} />
        <Route path="*" element={<RequireAuth roles={STAFF_ROLES}><div className="state-box"><h3>Admin page not found</h3><p>Use the sidebar to navigate to a laboratory management module.</p></div></RequireAuth>} />
      </Route>
    </Routes>
  );
}
