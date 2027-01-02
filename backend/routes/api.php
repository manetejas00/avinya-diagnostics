<?php

declare(strict_types=1);

$router = new Router();

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
$router->get('/health', [PublicController::class, 'health']);

// ---------------------------------------------------------------------------
// Public website & authentication
// ---------------------------------------------------------------------------
$router->get('/public/home', [PublicController::class, 'home']);

// ---------------------------------------------------------------------------
// Versioned server-to-server integration API (Avinya Care Foundation)
// Authenticated with X-Integration-Key; read-only sanitized public catalogue.
// ---------------------------------------------------------------------------
$router->get('/v1/integration/health', [IntegrationController::class, 'health']);
$router->get('/v1/integration/tests', [IntegrationController::class, 'tests']);
$router->get('/v1/integration/packages', [IntegrationController::class, 'packages']);
$router->get('/public/categories', [PublicController::class, 'categories']);
$router->get('/public/tests', [PublicController::class, 'tests']);
$router->get('/public/tests/{id}', [PublicController::class, 'test']);
$router->get('/public/packages', [PublicController::class, 'packages']);
$router->get('/public/packages/{id}', [PublicController::class, 'package']);
$router->get('/public/faqs', [PublicController::class, 'faqs']);
$router->get('/public/time-slots', [PublicController::class, 'timeSlots']);
$router->get('/public/meta', [PublicController::class, 'meta']);
// Retired public forms, cart validation and tracking -> WhatsApp redirection guidance (410 Gone)
$router->post('/public/contact', [PublicController::class, 'retiredEnquiry']);
$router->post('/public/cart/validate', [PublicController::class, 'retiredEnquiry']);
$router->get('/public/track/{ref}', [PublicController::class, 'retiredEnquiry']);

$router->post('/auth/register', [AuthController::class, 'register']);
$router->post('/auth/login', [AuthController::class, 'login']);
$router->post('/auth/bootstrap-super-admin', [AuthController::class, 'bootstrapSuperAdmin']);
$router->post('/auth/logout', [AuthController::class, 'logout']);
$router->get('/auth/me', [AuthController::class, 'me']);
$router->post('/auth/change-password', [AuthController::class, 'changePassword']);
$router->post('/v1/shared-admin/handoff', [AuthController::class, 'sharedHandoff']);

// ---------------------------------------------------------------------------
// Patient area (role: patient, ownership enforced)
// ---------------------------------------------------------------------------
$router->get('/patient/profile', [PatientController::class, 'profile']);
$router->put('/patient/profile', [PatientController::class, 'updateProfile']);
$router->get('/patient/family-members', [PatientController::class, 'familyList']);
$router->post('/patient/family-members', [PatientController::class, 'familyStore']);
$router->put('/patient/family-members/{id}', [PatientController::class, 'familyUpdate']);
$router->delete('/patient/family-members/{id}', [PatientController::class, 'familyDelete']);
$router->get('/patient/appointments', [PatientController::class, 'appointments']);
$router->post('/patient/appointments', [PatientController::class, 'appointmentStore']);
$router->get('/patient/appointments/{id}', [PatientController::class, 'appointmentShow']);
$router->post('/patient/appointments/{id}/cancel', [PatientController::class, 'appointmentCancel']);
$router->get('/patient/appointments/{id}/track', [PatientController::class, 'appointmentTrack']);
$router->get('/patient/reports', [PatientController::class, 'reports']);
$router->get('/patient/reports/{id}/download', [PatientController::class, 'reportDownload']);
$router->get('/patient/invoices', [PatientController::class, 'invoices']);
$router->get('/patient/invoices/{id}', [PatientController::class, 'invoiceShow']);
$router->get('/patient/payments', [PatientController::class, 'payments']);
$router->get('/patient/notifications', [PatientController::class, 'notifications']);
$router->post('/patient/notifications/read-all', [PatientController::class, 'notificationsReadAll']);
$router->post('/patient/notifications/{id}/read', [PatientController::class, 'notificationRead']);

// ---------------------------------------------------------------------------
// Admin / laboratory staff area (permission checks inside controllers)
// ---------------------------------------------------------------------------
$router->get('/admin/dashboard', [AdminDashboardController::class, 'index']);

// CRM (leads, follow-ups and conversion)
$router->get('/admin/crm/meta', [AdminCrmController::class, 'meta']);
$router->get('/admin/crm/summary', [AdminCrmController::class, 'summary']);
$router->get('/admin/crm/leads', [AdminCrmController::class, 'leads']);
$router->post('/admin/crm/leads', [AdminCrmController::class, 'leadStore']);
$router->get('/admin/crm/leads/{id}', [AdminCrmController::class, 'leadShow']);
$router->put('/admin/crm/leads/{id}', [AdminCrmController::class, 'leadUpdate']);
$router->delete('/admin/crm/leads/{id}', [AdminCrmController::class, 'leadDelete']);
$router->post('/admin/crm/leads/{id}/convert', [AdminCrmController::class, 'leadConvert']);
$router->post('/admin/crm/leads/{id}/activities', [AdminCrmController::class, 'activityStore']);
$router->get('/admin/crm/activities', [AdminCrmController::class, 'activities']);
$router->post('/admin/crm/activities/{id}/complete', [AdminCrmController::class, 'activityComplete']);
$router->delete('/admin/crm/activities/{id}', [AdminCrmController::class, 'activityDelete']);

// Appointments
$router->get('/admin/appointments', [AdminAppointmentController::class, 'index']);
$router->post('/admin/appointments', [AdminAppointmentController::class, 'store']);
$router->get('/admin/appointments/export', [AdminAppointmentController::class, 'export']);
$router->get('/admin/home-collections', [AdminAppointmentController::class, 'homeCollections']);
$router->get('/admin/appointments/{id}', [AdminAppointmentController::class, 'show']);
$router->put('/admin/appointments/{id}', [AdminAppointmentController::class, 'update']);
$router->post('/admin/appointments/{id}/status', [AdminAppointmentController::class, 'status']);
$router->post('/admin/appointments/{id}/reschedule', [AdminAppointmentController::class, 'reschedule']);
$router->post('/admin/appointments/{id}/assign-agent', [AdminAppointmentController::class, 'assignAgent']);
$router->post('/admin/appointments/{id}/cancel', [AdminAppointmentController::class, 'cancel']);
$router->get('/admin/appointments/{id}/receipt', [AdminAppointmentController::class, 'receipt']);
$router->get('/admin/collection-staff', [AdminAppointmentController::class, 'collectionStaff']);

// Patients
$router->get('/admin/patients', [AdminPatientController::class, 'index']);
$router->post('/admin/patients', [AdminPatientController::class, 'store']);
$router->get('/admin/patients/{id}', [AdminPatientController::class, 'show']);
$router->put('/admin/patients/{id}', [AdminPatientController::class, 'update']);

// Test catalogue
$router->get('/admin/categories', [AdminTestController::class, 'categories']);
$router->post('/admin/categories', [AdminTestController::class, 'categoryStore']);
$router->put('/admin/categories/{id}', [AdminTestController::class, 'categoryUpdate']);
$router->delete('/admin/categories/{id}', [AdminTestController::class, 'categoryDelete']);

$router->get('/admin/tests', [AdminTestController::class, 'tests']);
$router->post('/admin/tests', [AdminTestController::class, 'testStore']);
$router->post('/admin/tests/bulk-pricing', [AdminTestController::class, 'bulkPricing']);
$router->get('/admin/tests/import/template', [AdminTestImportController::class, 'template']);
$router->get('/admin/tests/import/history', [AdminTestImportController::class, 'history']);
$router->post('/admin/tests/import/preview', [AdminTestImportController::class, 'preview']);
$router->post('/admin/tests/import', [AdminTestImportController::class, 'import']);
$router->get('/admin/tests/import/{id}/errors', [AdminTestImportController::class, 'errorReport']);
$router->get('/admin/tests/{id}', [AdminTestController::class, 'testShow']);
$router->put('/admin/tests/{id}', [AdminTestController::class, 'testUpdate']);
$router->delete('/admin/tests/{id}', [AdminTestController::class, 'testDelete']);

$router->get('/admin/packages', [AdminTestController::class, 'packages']);
$router->post('/admin/packages', [AdminTestController::class, 'packageStore']);
$router->post('/admin/packages/seed-cancer-related', [AdminTestController::class, 'packageSeedCancerRelated']);
$router->get('/admin/seeders', [AdminTestController::class, 'seeders']);
$router->post('/admin/seeders/run', [AdminTestController::class, 'seederRun']);
$router->get('/admin/packages/{id}', [AdminTestController::class, 'packageShow']);
$router->put('/admin/packages/{id}', [AdminTestController::class, 'packageUpdate']);
$router->delete('/admin/packages/{id}', [AdminTestController::class, 'packageDelete']);

$router->get('/admin/time-slots', [AdminTestController::class, 'timeSlots']);
$router->post('/admin/time-slots', [AdminTestController::class, 'timeSlotStore']);
$router->put('/admin/time-slots/{id}', [AdminTestController::class, 'timeSlotUpdate']);
$router->delete('/admin/time-slots/{id}', [AdminTestController::class, 'timeSlotDelete']);

// Sample collections
$router->get('/admin/samples', [AdminSampleController::class, 'index']);
$router->get('/admin/samples/{id}', [AdminSampleController::class, 'show']);
$router->post('/admin/samples/{id}/assign', [AdminSampleController::class, 'assign']);
$router->post('/admin/samples/{id}/status', [AdminSampleController::class, 'status']);

// Reports
$router->get('/admin/reports', [AdminReportController::class, 'index']);
$router->get('/admin/reports/{id}', [AdminReportController::class, 'show']);
$router->post('/admin/reports/{id}/upload', [AdminReportController::class, 'upload']);
$router->post('/admin/reports/{id}/verify', [AdminReportController::class, 'verify']);
$router->post('/admin/reports/{id}/publish', [AdminReportController::class, 'publish']);
$router->post('/admin/reports/{id}/deliver', [AdminReportController::class, 'deliver']);
$router->get('/admin/reports/{id}/download', [AdminReportController::class, 'download']);
$router->get('/admin/reports/{id}/files/{fileId}/download', [AdminReportController::class, 'download']);

// Payments & invoices
$router->get('/admin/payments', [AdminPaymentController::class, 'payments']);
$router->put('/admin/payments/{id}', [AdminPaymentController::class, 'updatePayment']);
$router->get('/admin/invoices', [AdminPaymentController::class, 'invoices']);
$router->get('/admin/invoices/{id}', [AdminPaymentController::class, 'invoiceShow']);

// Users & staff
$router->get('/admin/users', [AdminUserController::class, 'index']);
$router->post('/admin/users', [AdminUserController::class, 'store']);
$router->put('/admin/users/{id}', [AdminUserController::class, 'update']);
$router->delete('/admin/users/{id}', [AdminUserController::class, 'delete']);
$router->post('/admin/users/{id}/reset-password', [AdminUserController::class, 'resetPassword']);
$router->get('/admin/roles', [AdminUserController::class, 'roles']);
$router->get('/admin/collectors', [AdminUserController::class, 'collectors']);

// Settings, blocked dates, FAQs, contact messages, audit logs
$router->get('/admin/settings', [AdminSettingsController::class, 'show']);
$router->put('/admin/settings', [AdminSettingsController::class, 'update']);
$router->get('/admin/blocked-dates', [AdminSettingsController::class, 'blockedDates']);
$router->post('/admin/blocked-dates', [AdminSettingsController::class, 'blockedDateStore']);
$router->delete('/admin/blocked-dates/{id}', [AdminSettingsController::class, 'blockedDateDelete']);
$router->get('/admin/contact-messages', [AdminSettingsController::class, 'contactMessages']);
$router->put('/admin/contact-messages/{id}', [AdminSettingsController::class, 'contactMessageUpdate']);
$router->get('/admin/faqs', [AdminSettingsController::class, 'faqs']);
$router->post('/admin/faqs', [AdminSettingsController::class, 'faqStore']);
$router->put('/admin/faqs/{id}', [AdminSettingsController::class, 'faqUpdate']);
$router->delete('/admin/faqs/{id}', [AdminSettingsController::class, 'faqDelete']);
$router->get('/admin/audit-logs', [AdminSettingsController::class, 'auditLogs']);

return $router;
