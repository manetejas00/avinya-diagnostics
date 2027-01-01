# Diagnostics — Route Inventory (Stage 0, generated 2027-01-01)

Source: src/pages/**/*.jsx (51 page components). Router definitions in src/App.jsx / src/main.jsx map these to URLs; live status is filled by tests/qa runs and the QA report; blank = Not Executed.

## Public pages (18)
- src/pages/public/AboutPage.jsx
- src/pages/public/BookAppointmentPage.jsx
- src/pages/public/BootstrapSuperAdminPage.jsx
- src/pages/public/CartPage.jsx
- src/pages/public/ContactPage.jsx
- src/pages/public/FaqsPage.jsx
- src/pages/public/HomeCollectionPage.jsx
- src/pages/public/HomePage.jsx
- src/pages/public/LoginPage.jsx
- src/pages/public/NgoSupportPage.jsx
- src/pages/public/NotFoundPage.jsx
- src/pages/public/PackageDetailPage.jsx
- src/pages/public/PackagesPage.jsx
- src/pages/public/RegisterPage.jsx
- src/pages/public/ServicesPage.jsx
- src/pages/public/TestDetailPage.jsx
- src/pages/public/TestsPage.jsx
- src/pages/public/TrackPage.jsx

## Patient pages (8)
- src/pages/patient/PatientAppointmentDetailPage.jsx
- src/pages/patient/PatientAppointmentsPage.jsx
- src/pages/patient/PatientFamilyPage.jsx
- src/pages/patient/PatientInvoicesPage.jsx
- src/pages/patient/PatientNotificationsPage.jsx
- src/pages/patient/PatientOverviewPage.jsx
- src/pages/patient/PatientProfilePage.jsx
- src/pages/patient/PatientReportsPage.jsx

## Admin pages (25)
- src/pages/admin/AdminAppointmentDetailPage.jsx
- src/pages/admin/AdminAppointmentNewPage.jsx
- src/pages/admin/AdminAppointmentsPage.jsx
- src/pages/admin/AdminAuditLogsPage.jsx
- src/pages/admin/AdminCategoriesPage.jsx
- src/pages/admin/AdminCollectorsPage.jsx
- src/pages/admin/AdminContactMessagesPage.jsx
- src/pages/admin/AdminCrmActivitiesPage.jsx
- src/pages/admin/AdminCrmDashboardPage.jsx
- src/pages/admin/AdminCrmLeadDetailPage.jsx
- src/pages/admin/AdminCrmLeadsPage.jsx
- src/pages/admin/AdminDashboardPage.jsx
- src/pages/admin/AdminFaqsPage.jsx
- src/pages/admin/AdminHomeCollectionsPage.jsx
- src/pages/admin/AdminPackagesPage.jsx
- src/pages/admin/AdminPatientsPage.jsx
- src/pages/admin/AdminPaymentsPage.jsx
- src/pages/admin/AdminPricingPage.jsx
- src/pages/admin/AdminReportsPage.jsx
- src/pages/admin/AdminSamplesPage.jsx
- src/pages/admin/AdminSeedersPage.jsx
- src/pages/admin/AdminSettingsPage.jsx
- src/pages/admin/AdminTestImportPage.jsx
- src/pages/admin/AdminTestsPage.jsx
- src/pages/admin/AdminUsersPage.jsx

## Forms (components containing <form>)
| File | <form> count |
|---|---:|
| src/components/crm/LeadFormModal.jsx | 1 |
| src/pages/admin/AdminAppointmentDetailPage.jsx | 6 |
| src/pages/admin/AdminAppointmentNewPage.jsx | 1 |
| src/pages/admin/AdminAppointmentsPage.jsx | 1 |
| src/pages/admin/AdminAuditLogsPage.jsx | 1 |
| src/pages/admin/AdminCategoriesPage.jsx | 1 |
| src/pages/admin/AdminCollectorsPage.jsx | 1 |
| src/pages/admin/AdminContactMessagesPage.jsx | 1 |
| src/pages/admin/AdminCrmActivitiesPage.jsx | 2 |
| src/pages/admin/AdminCrmLeadDetailPage.jsx | 4 |
| src/pages/admin/AdminCrmLeadsPage.jsx | 1 |
| src/pages/admin/AdminFaqsPage.jsx | 1 |
| src/pages/admin/AdminHomeCollectionsPage.jsx | 2 |
| src/pages/admin/AdminPackagesPage.jsx | 1 |
| src/pages/admin/AdminPatientsPage.jsx | 2 |
| src/pages/admin/AdminPaymentsPage.jsx | 3 |
| src/pages/admin/AdminPricingPage.jsx | 2 |
| src/pages/admin/AdminReportsPage.jsx | 2 |
| src/pages/admin/AdminSamplesPage.jsx | 3 |
| src/pages/admin/AdminSettingsPage.jsx | 3 |
| src/pages/admin/AdminTestsPage.jsx | 2 |
| src/pages/admin/AdminUsersPage.jsx | 3 |
| src/pages/patient/PatientFamilyPage.jsx | 1 |
| src/pages/patient/PatientProfilePage.jsx | 2 |
| src/pages/public/BootstrapSuperAdminPage.jsx | 1 |
| src/pages/public/ContactPage.jsx | 1 |
| src/pages/public/LoginPage.jsx | 1 |
| src/pages/public/RegisterPage.jsx | 1 |
| src/pages/public/TestsPage.jsx | 1 |
| src/pages/public/TrackPage.jsx | 1 |

## Backend PHP (60 files)
- backend/config/Env.php
- backend/config/bootstrap.php
- backend/config/config.php
- backend/controllers/AdminAppointmentController.php
- backend/controllers/AdminCrmController.php
- backend/controllers/AdminDashboardController.php
- backend/controllers/AdminPatientController.php
- backend/controllers/AdminPaymentController.php
- backend/controllers/AdminReportController.php
- backend/controllers/AdminSampleController.php
- backend/controllers/AdminSettingsController.php
- backend/controllers/AdminTestController.php
- backend/controllers/AdminTestImportController.php
- backend/controllers/AdminUserController.php
- backend/controllers/AuthController.php
- backend/controllers/IntegrationController.php
- backend/controllers/PatientController.php
- backend/controllers/PublicController.php
- backend/database/Database.php
- backend/helpers/Audit.php
- backend/helpers/Auth.php
- backend/helpers/Constants.php
- backend/helpers/Cors.php
- backend/helpers/HttpException.php
- backend/helpers/Logger.php
- backend/helpers/Pagination.php
- backend/helpers/RateLimiter.php
- backend/helpers/Request.php
- backend/helpers/Response.php
- backend/helpers/Upload.php
- backend/helpers/Validator.php
- backend/helpers/XlsxReader.php
- backend/helpers/XlsxWriter.php
- backend/index.php
- backend/router.php
- backend/routes/Router.php
- backend/routes/api.php
- backend/scripts/generate_demo_pdfs.php
- backend/scripts/import_price_list.php
- backend/scripts/purge_demo_records.php
- backend/scripts/qa_import_test.php
- backend/scripts/qa_pricing_test.php
- backend/scripts/seed_admin_users.php
- backend/scripts/seed_cancer_related_package.php
- backend/scripts/seed_infection_inflammation_package.php
- backend/scripts/seeders/cancer_related_package.seeder.php
- backend/scripts/seeders/infection_inflammation_package.seeder.php
- backend/services/AppointmentService.php
- backend/services/CrmService.php
- backend/services/DashboardService.php
- backend/services/PatientService.php
- backend/services/PaymentService.php
- backend/services/PricingService.php
- backend/services/ReportService.php
- backend/services/SampleService.php
- backend/services/SettingsService.php
- backend/services/TestImportService.php
- backend/services/TestService.php
- backend/services/TokenService.php
- backend/services/UserService.php
