-- Avinya Diagnostics — development / QA seed data (ALL DATA IS FICTIONAL)
-- Demo password for every seeded account: Demo@1234
-- Run after database/schema.sql:
--   mysql -u <user> -p <database> < database/schema.sql
--   mysql -u <user> -p <database> < database/seeders.sql
--   php backend/scripts/generate_demo_pdfs.php   (creates dummy PDF report files)

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET @demo_hash = '$2y$12$k9BrC9QpDSBdcNXXicwede9XGwmUJ4pz9u/2A19lYrNlphM.JnCTy';

-- ---------------------------------------------------------------------------
-- Roles & permissions
-- ---------------------------------------------------------------------------
INSERT INTO roles (id, name, label, description) VALUES
(1, 'super_admin', 'Super Admin', 'Full system access including pricing, settings and audit logs'),
(2, 'lab_admin', 'Admin', 'Manages all laboratory data, pricing, staff, appointments, reports and settings; can view audit logs'),
(3, 'crm', 'CRM', 'Manages CRM leads, front-desk bookings, patients, payments and contact enquiries'),
(4, 'lab_technician', 'Lab Technician', 'Processes samples and uploads/verifies reports'),
(5, 'collection_staff', 'Sample Collection Staff', 'Handles assigned home sample collections'),
(6, 'patient', 'Patient', 'User account that books test appointments and views own records');

INSERT INTO permissions (code, label) VALUES
('dashboard.view', 'View dashboard'),
('appointments.view', 'View appointments'),
('appointments.create', 'Create appointments'),
('appointments.manage', 'Edit / reschedule appointments'),
('appointments.assign', 'Assign collection staff'),
('appointments.status', 'Update appointment status'),
('appointments.export', 'Export appointments'),
('tests.view', 'View test catalogue'),
('tests.manage', 'Manage tests, categories and packages'),
('pricing.view', 'View test net amount, markup, profit and margin'),
('pricing.manage', 'Update test pricing and run bulk markup updates'),
('samples.view', 'View sample collections'),
('samples.assign', 'Assign sample collection staff'),
('samples.update', 'Update sample collection / processing status'),
('reports.view', 'View reports'),
('reports.manage', 'Upload report files'),
('reports.verify', 'Verify reports'),
('reports.publish', 'Publish and deliver reports'),
('payments.view', 'View payments and invoices'),
('payments.manage', 'Record payments and invoices'),
('users.view', 'View users and staff'),
('users.manage', 'Manage users and staff'),
('patients.view', 'View patients'),
('patients.manage', 'Manage patients'),
('settings.view', 'View settings, slots, FAQs'),
('settings.manage', 'Manage settings, slots, FAQs'),
('contact.view', 'View contact messages'),
('contact.manage', 'Manage contact messages'),
('audit.view', 'View audit logs'),
('crm.view', 'View CRM leads and activities'),
('crm.manage', 'Manage CRM leads, activities and conversions');

-- super_admin: all permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions;

-- lab_admin (Admin)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE code IN (
  'dashboard.view','appointments.view','appointments.create','appointments.manage','appointments.assign','appointments.status','appointments.export',
  'tests.view','tests.manage','pricing.view','pricing.manage','samples.view','samples.assign','samples.update',
  'reports.view','reports.manage','reports.verify','reports.publish',
  'payments.view','payments.manage','users.view','users.manage','patients.view','patients.manage',
  'settings.view','settings.manage','contact.view','contact.manage','audit.view','crm.view','crm.manage'
);

-- crm (replaces the old receptionist role; no audit log access)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 3, id FROM permissions WHERE code IN (
  'dashboard.view','appointments.view','appointments.create','appointments.manage','appointments.assign','appointments.status','appointments.export',
  'tests.view','patients.view','patients.manage','payments.view','payments.manage','reports.view','contact.view','contact.manage',
  'crm.view','crm.manage'
);

-- lab_technician
INSERT INTO role_permissions (role_id, permission_id)
SELECT 4, id FROM permissions WHERE code IN (
  'dashboard.view','appointments.view','appointments.status','tests.view',
  'samples.view','samples.update','reports.view','reports.manage','reports.verify'
);

-- collection_staff
INSERT INTO role_permissions (role_id, permission_id)
SELECT 5, id FROM permissions WHERE code IN (
  'dashboard.view','appointments.view','samples.view','samples.update'
);

-- patient (User) has no admin permissions; patient API routes enforce ownership by role.

-- ---------------------------------------------------------------------------
-- Users (DEMO ACCOUNTS — password Demo@1234). Avinya Diagnostics is ONE laboratory.
-- ---------------------------------------------------------------------------
INSERT INTO users (id, role_id, name, email, phone, password_hash, status, is_demo) VALUES
(1, 1, 'Demo Super Admin', 'superadmin@demo.avinya.test', '9000000001', @demo_hash, 'active', 1),
(2, 2, 'Demo Lab Admin', 'labadmin@demo.avinya.test', '9000000002', @demo_hash, 'active', 1),
(3, 3, 'Demo CRM One', 'reception1@demo.avinya.test', '9000000003', @demo_hash, 'active', 1),
(4, 3, 'Demo CRM Two', 'reception2@demo.avinya.test', '9000000004', @demo_hash, 'active', 1),
(5, 4, 'Demo Lab Technician One', 'tech1@demo.avinya.test', '9000000005', @demo_hash, 'active', 1),
(6, 4, 'Demo Lab Technician Two', 'tech2@demo.avinya.test', '9000000006', @demo_hash, 'active', 1),
(7, 4, 'Demo Lab Technician Three', 'tech3@demo.avinya.test', '9000000007', @demo_hash, 'active', 1),
(8, 5, 'Demo Collector One', 'collector1@demo.avinya.test', '9000000008', @demo_hash, 'active', 1),
(9, 5, 'Demo Collector Two', 'collector2@demo.avinya.test', '9000000009', @demo_hash, 'active', 1),
(10, 5, 'Demo Collector Three', 'collector3@demo.avinya.test', '9000000010', @demo_hash, 'active', 1),
(11, 5, 'Demo Collector Four', 'collector4@demo.avinya.test', '9000000011', @demo_hash, 'active', 1),
(12, 5, 'Demo Collector Five', 'collector5@demo.avinya.test', '9000000012', @demo_hash, 'active', 1),
(13, 6, 'Demo Patient 01', 'patient1@demo.avinya.test', '9000000101', @demo_hash, 'active', 1),
(14, 6, 'Demo Patient 02', 'patient2@demo.avinya.test', '9000000102', @demo_hash, 'active', 1),
(15, 6, 'Demo Patient 03', 'patient3@demo.avinya.test', '9000000103', @demo_hash, 'active', 1),
(16, 6, 'Demo Patient 04', 'patient4@demo.avinya.test', '9000000104', @demo_hash, 'active', 1),
(17, 6, 'Demo Patient 05', 'patient5@demo.avinya.test', '9000000105', @demo_hash, 'active', 1),
(18, 6, 'Demo Patient 06', 'patient6@demo.avinya.test', '9000000106', @demo_hash, 'active', 1),
(19, 6, 'Demo Patient 07', 'patient7@demo.avinya.test', '9000000107', @demo_hash, 'active', 1),
(20, 6, 'Demo Patient 08', 'patient8@demo.avinya.test', '9000000108', @demo_hash, 'active', 1),
(21, 6, 'Demo Patient 09', 'patient9@demo.avinya.test', '9000000109', @demo_hash, 'active', 1),
(22, 6, 'Demo Patient 10', 'patient10@demo.avinya.test', '9000000110', @demo_hash, 'active', 1),
(23, 6, 'Demo Patient 11', 'patient11@demo.avinya.test', '9000000111', @demo_hash, 'active', 1),
(24, 6, 'Demo Patient 12', 'patient12@demo.avinya.test', '9000000112', @demo_hash, 'active', 1),
(25, 6, 'Demo Patient 13', 'patient13@demo.avinya.test', '9000000113', @demo_hash, 'active', 1),
(26, 6, 'Demo Patient 14', 'patient14@demo.avinya.test', '9000000114', @demo_hash, 'active', 1),
(27, 6, 'Demo Patient 15', 'patient15@demo.avinya.test', '9000000115', @demo_hash, 'active', 1),
(28, 6, 'Demo Patient 16', 'patient16@demo.avinya.test', '9000000116', @demo_hash, 'active', 1),
(29, 6, 'Demo Patient 17', 'patient17@demo.avinya.test', '9000000117', @demo_hash, 'active', 1),
(30, 6, 'Demo Patient 18', 'patient18@demo.avinya.test', '9000000118', @demo_hash, 'active', 1),
(31, 6, 'Demo Patient 19', 'patient19@demo.avinya.test', '9000000119', @demo_hash, 'active', 1),
(32, 6, 'Demo Patient 20', 'patient20@demo.avinya.test', '9000000120', @demo_hash, 'active', 1);

-- ---------------------------------------------------------------------------
-- Patients (20 fictional patients, linked to patient users above)
-- ---------------------------------------------------------------------------
INSERT INTO patients (id, user_id, full_name, mobile, email, gender, date_of_birth, address_line, city, state, pincode) VALUES
(1, 13, 'Aarav Sharma', '9000000101', 'patient1@demo.avinya.test', 'male', '1990-04-12', 'Demo House 1, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(2, 14, 'Diya Patel', '9000000102', 'patient2@demo.avinya.test', 'female', '1992-09-03', 'Demo House 2, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(3, 15, 'Vivaan Deshmukh', '9000000103', 'patient3@demo.avinya.test', 'male', '1985-01-22', 'Demo House 3, Sample Colony', 'Demo City', 'Maharashtra', '400002'),
(4, 16, 'Ananya Kulkarni', '9000000104', 'patient4@demo.avinya.test', 'female', '1995-06-18', 'Demo House 4, Sample Colony', 'Demo City', 'Maharashtra', '400002'),
(5, 17, 'Arjun Joshi', '9000000105', 'patient5@demo.avinya.test', 'male', '1988-11-30', 'Demo House 5, Test Park', 'Demo City', 'Maharashtra', '400003'),
(6, 18, 'Ishita Pawar', '9000000106', 'patient6@demo.avinya.test', 'female', '1993-03-14', 'Demo House 6, Test Park', 'Demo City', 'Maharashtra', '400003'),
(7, 19, 'Rohan Mane', '9000000107', 'patient7@demo.avinya.test', 'male', '1979-07-09', 'Demo House 7, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(8, 20, 'Saanvi Shinde', '9000000108', 'patient8@demo.avinya.test', 'female', '1998-12-25', 'Demo House 8, Sample Colony', 'Demo City', 'Maharashtra', '400002'),
(9, 21, 'Kabir Chavan', '9000000109', 'patient9@demo.avinya.test', 'male', '1982-02-17', 'Demo House 9, Test Park', 'Demo City', 'Maharashtra', '400003'),
(10, 22, 'Meera Gaikwad', '9000000110', 'patient10@demo.avinya.test', 'female', '1991-08-21', 'Demo House 10, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(11, 23, 'Aditya Jadhav', '9000000111', 'patient11@demo.avinya.test', 'male', '1994-05-05', 'Demo House 11, Sample Colony', 'Demo City', 'Maharashtra', '400002'),
(12, 24, 'Navya Sawant', '9000000112', 'patient12@demo.avinya.test', 'female', '1989-10-11', 'Demo House 12, Test Park', 'Demo City', 'Maharashtra', '400003'),
(13, 25, 'Rudra Bhosale', '9000000113', 'patient13@demo.avinya.test', 'male', '1976-04-28', 'Demo House 13, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(14, 26, 'Kiara More', '9000000114', 'patient14@demo.avinya.test', 'female', '1997-09-19', 'Demo House 14, Sample Colony', 'Demo City', 'Maharashtra', '400002'),
(15, 27, 'Yash Salunkhe', '9000000115', 'patient15@demo.avinya.test', 'male', '1984-01-07', 'Demo House 15, Test Park', 'Demo City', 'Maharashtra', '400003'),
(16, 28, 'Aadhya Kale', '9000000116', 'patient16@demo.avinya.test', 'female', '1996-07-16', 'Demo House 16, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(17, 29, 'Omkar Kadam', '9000000117', 'patient17@demo.avinya.test', 'male', '1980-12-02', 'Demo House 17, Sample Colony', 'Demo City', 'Maharashtra', '400002'),
(18, 30, 'Riya Thorat', '9000000118', 'patient18@demo.avinya.test', 'female', '1999-03-29', 'Demo House 18, Test Park', 'Demo City', 'Maharashtra', '400003'),
(19, 31, 'Vihaan Gokhale', '9000000119', 'patient19@demo.avinya.test', 'male', '1987-06-23', 'Demo House 19, Demo Nagar', 'Demo City', 'Maharashtra', '400001'),
(20, 32, 'Anika Datar', '9000000120', 'patient20@demo.avinya.test', 'female', '1992-11-11', 'Demo House 20, Sample Colony', 'Demo City', 'Maharashtra', '400002');

INSERT INTO patient_family_members (patient_id, full_name, relation, gender, date_of_birth, mobile) VALUES
(1, 'Demo Family Member 1A', 'Spouse', 'female', '1991-02-10', '9000000101'),
(1, 'Demo Family Member 1B', 'Child', 'male', '2018-08-05', '9000000101'),
(2, 'Demo Family Member 2A', 'Parent', 'male', '1965-05-20', '9000000102'),
(3, 'Demo Family Member 3A', 'Spouse', 'female', '1986-12-14', '9000000103');

-- ---------------------------------------------------------------------------
-- Collection staff (5, linked to collection_staff users)
-- ---------------------------------------------------------------------------
INSERT INTO collection_staff (id, user_id, name, mobile, email, status) VALUES
(1, 8, 'Demo Collector One', '9000000008', 'collector1@demo.avinya.test', 'active'),
(2, 9, 'Demo Collector Two', '9000000009', 'collector2@demo.avinya.test', 'active'),
(3, 10, 'Demo Collector Three', '9000000010', 'collector3@demo.avinya.test', 'active'),
(4, 11, 'Demo Collector Four', '9000000011', 'collector4@demo.avinya.test', 'active'),
(5, 12, 'Demo Collector Five', '9000000012', 'collector5@demo.avinya.test', 'active');

-- ---------------------------------------------------------------------------
-- Test catalogue (all prices / TAT are fictional demo values)
-- ---------------------------------------------------------------------------
INSERT INTO test_categories (id, name, slug, description, status, sort_order) VALUES
(1, 'Hematology', 'hematology', 'Blood cell and related blood investigations.', 'active', 1),
(2, 'Biochemistry', 'biochemistry', 'Blood chemistry, sugar, lipid and organ function tests.', 'active', 2),
(3, 'Endocrinology', 'endocrinology', 'Hormone and vitamin-related investigations.', 'active', 3),
(4, 'Serology & Immunology', 'serology-immunology', 'Antibody and antigen-based blood investigations.', 'active', 4),
(5, 'Urine Analysis', 'urine-analysis', 'Routine urine examinations.', 'active', 5);

INSERT INTO tests (id, category_id, code, name, description, sample_type, preparation_instructions, report_turnaround_hours, price, home_collection_available, is_popular, status) VALUES
(1, 1, 'HEM-001', 'Complete Blood Count (CBC)', 'Measures red blood cells, white blood cells, haemoglobin and platelets. Demo catalogue entry.', 'Whole blood (EDTA)', 'No fasting required. Inform the lab about any medicines you take.', 12, 450.00, 1, 1, 'active'),
(2, 2, 'BIO-001', 'HbA1c (Glycated Haemoglobin)', 'Reflects average blood sugar over the previous 2-3 months. Demo catalogue entry.', 'Whole blood (EDTA)', 'No fasting required.', 24, 650.00, 1, 1, 'active'),
(3, 2, 'BIO-002', 'Lipid Profile', 'Cholesterol and triglyceride levels. Demo catalogue entry.', 'Blood (serum)', '10-12 hours fasting is usually advised; water is allowed.', 24, 800.00, 1, 1, 'active'),
(4, 3, 'END-001', 'Thyroid Profile (TFT)', 'Measures thyroid hormone levels. Demo catalogue entry.', 'Blood (serum)', 'No fasting required; avoid biotin supplements for 48 hours if advised.', 24, 700.00, 1, 1, 'active'),
(5, 2, 'BIO-003', 'Liver Function Test (LFT)', 'Assesses liver enzymes and proteins. Demo catalogue entry.', 'Blood (serum)', '8-10 hours fasting is preferred.', 24, 750.00, 1, 0, 'active'),
(6, 2, 'BIO-004', 'Kidney Function Test (KFT)', 'Assesses kidney-related blood parameters. Demo catalogue entry.', 'Blood (serum)', 'No fasting required; stay hydrated with water.', 24, 700.00, 1, 0, 'active'),
(7, 3, 'END-002', 'Vitamin D (25-OH)', 'Measures vitamin D levels. Demo catalogue entry.', 'Blood (serum)', 'No fasting required.', 48, 1100.00, 1, 1, 'active'),
(8, 3, 'END-003', 'Vitamin B12', 'Measures vitamin B12 levels. Demo catalogue entry.', 'Blood (serum)', 'No fasting required.', 48, 900.00, 1, 0, 'active'),
(9, 5, 'URN-001', 'Urine Routine & Microscopy', 'Routine physical, chemical and microscopic urine examination. Demo catalogue entry.', 'Urine (mid-stream clean catch)', 'Collect a fresh mid-stream sample in the sterile container provided.', 12, 350.00, 1, 0, 'active'),
(10, 4, 'SER-001', 'Dengue NS1 Antigen & IgM', 'Screening investigation for dengue markers. Demo catalogue entry.', 'Blood (serum)', 'No fasting required.', 24, 950.00, 1, 0, 'active');

INSERT INTO test_packages (id, name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status) VALUES
(1, 'Basic Health Checkup', 'basic-health-checkup', 'A starter screening package combining common blood and urine investigations. Demo package.', 1499.00, 48, 1, 1, 'active'),
(2, 'Full Body Checkup', 'full-body-checkup', 'A broad screening package covering blood counts, sugar, lipids, thyroid, liver and kidney parameters. Demo package.', 3499.00, 72, 1, 1, 'active'),
(3, 'Diabetes Care Package', 'diabetes-care-package', 'A focused package for regular diabetes monitoring. Demo package.', 1299.00, 48, 1, 0, 'active'),
(4, 'Cardiac Risk Screening', 'cardiac-risk-screening', 'A screening package centred on lipid and metabolic parameters. Demo package.', 1999.00, 48, 1, 0, 'active'),
(5, 'Women''s Wellness Package', 'womens-wellness-package', 'A screening package covering blood count, thyroid and vitamin parameters. Demo package.', 2499.00, 72, 1, 0, 'active');

INSERT INTO test_package_items (package_id, test_id) VALUES
(1, 1), (1, 2), (1, 9),
(2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 6),
(3, 1), (3, 2), (3, 6),
(4, 1), (4, 2), (4, 3),
(5, 1), (5, 4), (5, 7), (5, 8);

INSERT INTO time_slots (id, label, start_time, end_time, max_appointments, status, sort_order) VALUES
(1, '08:00 AM - 09:00 AM', '08:00:00', '09:00:00', 4, 'active', 1),
(2, '09:00 AM - 10:00 AM', '09:00:00', '10:00:00', 4, 'active', 2),
(3, '10:00 AM - 11:00 AM', '10:00:00', '11:00:00', 4, 'active', 3),
(4, '11:00 AM - 12:00 PM', '11:00:00', '12:00:00', 4, 'active', 4),
(5, '05:00 PM - 06:00 PM', '17:00:00', '18:00:00', 3, 'active', 5),
(6, '06:00 PM - 07:00 PM', '18:00:00', '19:00:00', 3, 'active', 6);

-- ---------------------------------------------------------------------------
-- Laboratory settings (address / email intentionally blank — do not invent)
-- ---------------------------------------------------------------------------
INSERT INTO laboratory_settings (setting_key, setting_value) VALUES
('lab_name', 'Avinya Diagnostics'),
('slogan', 'Precision in Every Diagnosis.'),
('contact_phone', '+91 88888 87536'),
('instagram_url', 'https://www.instagram.com/avinya.diagnostics/'),
('facebook_url', 'https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr'),
('daily_capacity', '40'),
('home_collection_enabled', '1'),
('home_collection_charge', '0'),
('lab_address', ''),
('lab_email', ''),
('lab_operating_hours', ''),
('report_contact_info', ''),
('cancellation_policy', 'Appointments may be cancelled from your account before sample collection. Contact the laboratory for rescheduling.'),
('report_note', 'Demo report generated for development and QA. Not a genuine medical diagnostic report.');

-- ---------------------------------------------------------------------------
-- Appointments (30 fictional records relative to current date)
-- ---------------------------------------------------------------------------
CREATE TEMPORARY TABLE seed_appts (
  n INT NOT NULL,
  day_offset INT NOT NULL,
  slot_id INT NOT NULL,
  method VARCHAR(20) NOT NULL,
  pay_method VARCHAR(20) NOT NULL,
  pay_status VARCHAR(20) NOT NULL,
  status VARCHAR(40) NOT NULL,
  agent_id INT NULL
);

INSERT INTO seed_appts VALUES
(1, -10, 1, 'home_collection', 'online', 'paid', 'sample_received', NULL),
(2, -14, 2, 'home_collection', 'cash', 'paid', 'report_delivered', NULL),
(3, -20, 3, 'home_collection', 'online', 'paid', 'report_delivered', 1),
(4, -3, 1, 'home_collection', 'cash', 'paid', 'report_ready', NULL),
(5, -1, 4, 'home_collection', 'online', 'paid', 'testing_in_progress', 2),
(6, -2, 2, 'home_collection', 'pay_at_lab', 'paid', 'quality_check', 3),
(7, -5, 2, 'home_collection', 'online', 'refunded', 'cancelled', NULL),
(8, 1, 1, 'home_collection', 'pay_at_lab', 'pending', 'booking_confirmed', NULL),
(9, 2, 3, 'home_collection', 'online', 'pending', 'appointment_scheduled', 4),
(10, 0, 2, 'home_collection', 'cash', 'pending', 'sample_collection_pending', 5),
(11, 0, 4, 'home_collection', 'pay_at_lab', 'pending', 'collection_agent_assigned', 1),
(12, -4, 5, 'home_collection', 'online', 'paid', 'report_ready', 2),
(13, -25, 1, 'home_collection', 'cash', 'paid', 'report_delivered', NULL),
(14, -7, 3, 'home_collection', 'pay_at_lab', 'pending', 'cancelled', NULL),
(15, -1, 2, 'home_collection', 'online', 'paid', 'sample_collected', 3),
(16, -2, 3, 'home_collection', 'cash', 'paid', 'sample_received', NULL),
(17, -1, 1, 'home_collection', 'pay_at_lab', 'pending', 'testing_in_progress', NULL),
(18, -3, 4, 'home_collection', 'online', 'paid', 'quality_check', 4),
(19, -5, 2, 'home_collection', 'cash', 'paid', 'report_ready', 5),
(20, -30, 1, 'home_collection', 'online', 'paid', 'report_delivered', NULL),
(21, 3, 2, 'home_collection', 'pay_at_lab', 'pending', 'booking_confirmed', NULL),
(22, 4, 3, 'home_collection', 'pay_at_lab', 'pending', 'appointment_scheduled', NULL),
(23, 0, 1, 'home_collection', 'online', 'pending', 'sample_collection_pending', 1),
(24, 1, 5, 'home_collection', 'pay_at_lab', 'pending', 'collection_agent_assigned', 2),
(25, -2, 4, 'home_collection', 'online', 'paid', 'sample_collected', 5),
(26, -4, 2, 'home_collection', 'pay_at_lab', 'paid', 'sample_received', NULL),
(27, -2, 5, 'home_collection', 'online', 'paid', 'testing_in_progress', 3),
(28, -3, 1, 'home_collection', 'cash', 'paid', 'quality_check', 4),
(29, -6, 3, 'home_collection', 'online', 'paid', 'report_ready', NULL),
(30, -12, 5, 'home_collection', 'online', 'paid', 'report_delivered', 5);

INSERT INTO appointments (
  appointment_ref, patient_id, booked_by_user_id, appointment_date, time_slot_id,
  collection_method, collection_address, special_instructions, payment_method, payment_status,
  status, collection_agent_id, expected_report_at, cancelled_at, cancellation_reason, created_at
)
SELECT
  CONCAT('TPL-', YEAR(CURDATE()), '-', LPAD(s.n, 6, '0')),
  ((s.n - 1) % 20) + 1,
  (SELECT user_id FROM patients p WHERE p.id = ((s.n - 1) % 20) + 1),
  DATE_ADD(CURDATE(), INTERVAL s.day_offset DAY),
  s.slot_id,
  s.method,
  CASE WHEN s.method = 'home_collection' THEN CONCAT('Demo House ', ((s.n - 1) % 20) + 1, ', Demo Nagar, Demo City, Maharashtra') ELSE NULL END,
  CASE WHEN s.n % 5 = 0 THEN 'Demo special instruction: please call on arrival.' ELSE NULL END,
  s.pay_method,
  s.pay_status,
  s.status,
  s.agent_id,
  CASE WHEN s.status <> 'cancelled' THEN TIMESTAMP(DATE_ADD(DATE_ADD(CURDATE(), INTERVAL s.day_offset DAY), INTERVAL 2 DAY), '18:00:00') ELSE NULL END,
  CASE WHEN s.status = 'cancelled' THEN TIMESTAMP(DATE_ADD(DATE_ADD(CURDATE(), INTERVAL s.day_offset DAY), INTERVAL -1 DAY), '12:00:00') ELSE NULL END,
  CASE WHEN s.status = 'cancelled' THEN 'Demo cancellation reason: patient request.' ELSE NULL END,
  TIMESTAMP(DATE_SUB(DATE_ADD(CURDATE(), INTERVAL s.day_offset DAY), INTERVAL (2 + GREATEST(s.day_offset, 0)) DAY), '10:00:00')
FROM seed_appts s
ORDER BY s.n;

INSERT INTO appointment_sequences (year, last_number)
VALUES (YEAR(CURDATE()), 30)
ON DUPLICATE KEY UPDATE last_number = GREATEST(last_number, 30);

-- Each appointment includes one individual test; every 4th also includes a package line.
INSERT INTO appointment_tests (appointment_id, test_id, package_id, item_type, test_name, test_code, sample_type, price, standard_amount, discount_percent, created_at)
SELECT a.id, t.id, NULL, 'test', t.name, t.code, t.sample_type, t.price, t.standard_amount, t.discount_percent, a.created_at
FROM (SELECT id, created_at, ROW_NUMBER() OVER (ORDER BY id) rn FROM appointments) a
JOIN tests t ON t.id = ((a.rn - 1) % 10) + 1;

INSERT INTO appointment_tests (appointment_id, test_id, package_id, item_type, test_name, test_code, sample_type, price, standard_amount, discount_percent, created_at)
SELECT a.id, NULL, p.id, 'package', p.name, NULL, 'Multiple sample types', p.price, NULL, NULL, a.created_at
FROM (SELECT id, created_at, ROW_NUMBER() OVER (ORDER BY id) rn FROM appointments) a
JOIN test_packages p ON p.id = ((FLOOR((a.rn - 1) / 4) % 5) + 1)
WHERE a.rn % 4 = 0;

UPDATE appointments a
JOIN (SELECT appointment_id, SUM(price) AS total FROM appointment_tests GROUP BY appointment_id) x
  ON x.appointment_id = a.id
SET a.total_amount = x.total;

-- Status history for non-cancelled appointments (all statuses up to current one)
INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
SELECT a.id, s.status, CONCAT('Demo status update: ', REPLACE(s.status, '_', ' ')), 2,
       DATE_ADD(a.created_at, INTERVAL s.ord HOUR)
FROM appointments a
JOIN (
  SELECT 'booking_confirmed' AS status, 1 AS ord UNION ALL
  SELECT 'appointment_scheduled', 2 UNION ALL
  SELECT 'collection_agent_assigned', 3 UNION ALL
  SELECT 'sample_collection_pending', 4 UNION ALL
  SELECT 'sample_collected', 5 UNION ALL
  SELECT 'sample_received', 6 UNION ALL
  SELECT 'testing_in_progress', 7 UNION ALL
  SELECT 'quality_check', 8 UNION ALL
  SELECT 'report_ready', 9 UNION ALL
  SELECT 'report_delivered', 10
) s ON s.ord <= FIELD(a.status,
  'booking_confirmed','appointment_scheduled','collection_agent_assigned','sample_collection_pending',
  'sample_collected','sample_received','testing_in_progress','quality_check','report_ready','report_delivered','cancelled')
WHERE a.status <> 'cancelled';

INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
SELECT id, 'booking_confirmed', 'Demo appointment booked', 2, created_at
FROM appointments WHERE status = 'cancelled';

INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
SELECT id, 'cancelled', 'Demo appointment cancelled', 2, cancelled_at
FROM appointments WHERE status = 'cancelled';

-- ---------------------------------------------------------------------------
-- Sample collections (for appointments at or beyond assignment stage)
-- ---------------------------------------------------------------------------
INSERT INTO sample_collections (
  appointment_id, staff_id, sample_ref, status, scheduled_date, scheduled_time,
  collection_address, patient_contact, sample_type, remarks, assigned_at, collected_at, received_at
)
SELECT
  a.id,
  a.collection_agent_id,
  CONCAT('SMP-', YEAR(CURDATE()), '-', LPAD(a.id, 6, '0')),
  CASE
    WHEN a.status = 'collection_agent_assigned' THEN 'assigned'
    WHEN a.status = 'sample_collection_pending' THEN 'pending'
    WHEN a.status = 'sample_collected' THEN 'collected'
    ELSE 'received_at_lab'
  END,
  a.appointment_date,
  ts.label,
  a.collection_address,
  p.mobile,
  'Blood / Urine (see appointment tests)',
  CASE WHEN a.status = 'collection_agent_assigned' THEN 'Demo: collector assigned' WHEN a.status = 'sample_collection_pending' THEN 'Demo: awaiting sample collection' ELSE 'Demo: sample handled' END,
  CASE WHEN a.collection_agent_id IS NOT NULL THEN TIMESTAMP(a.created_at) ELSE NULL END,
  CASE WHEN FIELD(a.status, 'booking_confirmed','appointment_scheduled','collection_agent_assigned','sample_collection_pending','sample_collected','sample_received','testing_in_progress','quality_check','report_ready','report_delivered','cancelled') >= 5 THEN TIMESTAMP(DATE(a.appointment_date), '10:00:00') ELSE NULL END,
  CASE WHEN FIELD(a.status, 'booking_confirmed','appointment_scheduled','collection_agent_assigned','sample_collection_pending','sample_collected','sample_received','testing_in_progress','quality_check','report_ready','report_delivered','cancelled') >= 6 THEN TIMESTAMP(DATE(a.appointment_date), '14:00:00') ELSE NULL END
FROM appointments a
JOIN patients p ON p.id = a.patient_id
JOIN time_slots ts ON ts.id = a.time_slot_id
WHERE a.status <> 'cancelled'
  AND FIELD(a.status, 'booking_confirmed','appointment_scheduled','collection_agent_assigned','sample_collection_pending','sample_collected','sample_received','testing_in_progress','quality_check','report_ready','report_delivered','cancelled') >= 3
ORDER BY a.id;

INSERT INTO sample_tracking (sample_collection_id, status, note, created_by_user_id, created_at)
SELECT id, status, CONCAT('Demo sample status: ', REPLACE(status, '_', ' ')),
       CASE WHEN staff_id IS NOT NULL THEN (SELECT user_id FROM collection_staff cs WHERE cs.id = sample_collections.staff_id) ELSE 2 END,
       COALESCE(collected_at, received_at, assigned_at, TIMESTAMP(scheduled_date, '09:00:00'))
FROM sample_collections;

INSERT INTO sample_tracking (sample_collection_id, status, note, created_by_user_id, created_at)
SELECT id, 'collected', 'Demo: sample collected', 2, collected_at
FROM sample_collections
WHERE status = 'received_at_lab' AND collected_at IS NOT NULL;

-- Laboratory sample records for received samples
INSERT INTO laboratory_samples (appointment_id, sample_ref, sample_type, status, received_at, processed_by_user_id, remarks)
SELECT
  a.id,
  sc.sample_ref,
  'Blood / Urine (see appointment tests)',
  CASE a.status
    WHEN 'sample_received' THEN 'received'
    WHEN 'testing_in_progress' THEN 'processing'
    WHEN 'quality_check' THEN 'quality_check'
    ELSE 'completed'
  END,
  sc.received_at,
  CASE WHEN a.status IN ('testing_in_progress','quality_check','report_ready','report_delivered') THEN 5 ELSE NULL END,
  'Demo laboratory sample record'
FROM appointments a
JOIN sample_collections sc ON sc.appointment_id = a.id
WHERE a.status IN ('sample_received','testing_in_progress','quality_check','report_ready','report_delivered');

-- ---------------------------------------------------------------------------
-- Reports (dummy reports for testing only — no real medical results)
-- ---------------------------------------------------------------------------
INSERT INTO reports (appointment_id, patient_id, report_number, status, verified_by_user_id, verified_at, published_at, delivered_at, created_at, updated_at)
SELECT
  a.id,
  a.patient_id,
  CONCAT('RPT-', YEAR(CURDATE()), '-', LPAD(a.id, 5, '0')),
  CASE a.status
    WHEN 'testing_in_progress' THEN 'pending'
    WHEN 'quality_check' THEN 'uploaded'
    WHEN 'report_ready' THEN 'published'
    WHEN 'report_delivered' THEN 'delivered'
    ELSE 'pending'
  END,
  CASE WHEN a.status IN ('report_ready','report_delivered') THEN 5 ELSE NULL END,
  CASE WHEN a.status IN ('report_ready','report_delivered') THEN TIMESTAMP(DATE_ADD(a.appointment_date, INTERVAL 1 DAY), '15:00:00') ELSE NULL END,
  CASE WHEN a.status IN ('report_ready','report_delivered') THEN TIMESTAMP(DATE_ADD(a.appointment_date, INTERVAL 1 DAY), '16:00:00') ELSE NULL END,
  CASE WHEN a.status = 'report_delivered' THEN TIMESTAMP(DATE_ADD(a.appointment_date, INTERVAL 2 DAY), '10:00:00') ELSE NULL END,
  a.created_at,
  COALESCE(
    CASE WHEN a.status = 'report_delivered' THEN TIMESTAMP(DATE_ADD(a.appointment_date, INTERVAL 2 DAY), '10:00:00') END,
    CASE WHEN a.status = 'report_ready' THEN TIMESTAMP(DATE_ADD(a.appointment_date, INTERVAL 1 DAY), '16:00:00') END,
    CASE WHEN a.status = 'quality_check' THEN TIMESTAMP(DATE_ADD(a.appointment_date, INTERVAL 1 DAY), '12:00:00') END,
    a.created_at
  )
FROM appointments a
WHERE a.status IN ('testing_in_progress','quality_check','report_ready','report_delivered');

INSERT INTO report_files (report_id, file_name, original_name, mime_type, file_size, version, uploaded_by_user_id, created_at)
SELECT r.id,
       CONCAT('demo-report-', r.id, '.pdf'),
       CONCAT('Demo_Report_', r.report_number, '.pdf'),
       'application/pdf',
       2048,
       1,
       5,
       COALESCE(r.published_at, r.updated_at)
FROM reports r
WHERE r.status IN ('uploaded','published','delivered');

-- ---------------------------------------------------------------------------
-- Invoices & simulated payments
-- ---------------------------------------------------------------------------
INSERT INTO invoices (invoice_number, appointment_id, patient_name, subtotal, discount, tax, total, status, issued_at)
SELECT CONCAT('INV-', YEAR(CURDATE()), '-', LPAD(a.id, 5, '0')),
       a.id, p.full_name, a.total_amount, 0.00, 0.00, a.total_amount, a.payment_status, a.created_at
FROM appointments a
JOIN patients p ON p.id = a.patient_id;

INSERT INTO payments (appointment_id, invoice_id, amount, method, status, reference, notes, paid_at, recorded_by_user_id, created_at)
SELECT a.id, i.id, a.total_amount, a.payment_method, a.payment_status,
       CASE WHEN a.payment_method = 'online' THEN CONCAT('SIM-', a.appointment_ref) ELSE NULL END,
       'Demo simulated payment record',
       CASE WHEN a.payment_status IN ('paid','refunded') THEN a.created_at ELSE NULL END,
       2,
       a.created_at
FROM appointments a
JOIN invoices i ON i.appointment_id = a.id;

-- ---------------------------------------------------------------------------
-- Notifications (for linked patient users)
-- ---------------------------------------------------------------------------
INSERT INTO notifications (user_id, title, message, type, created_at)
SELECT p.user_id, 'Appointment booked',
       CONCAT('Your appointment ', a.appointment_ref, ' is scheduled for ', DATE_FORMAT(a.appointment_date, '%d %b %Y'), ' (', ts.label, ').'),
       'appointment', a.created_at
FROM appointments a
JOIN patients p ON p.id = a.patient_id
JOIN time_slots ts ON ts.id = a.time_slot_id
WHERE p.user_id IS NOT NULL AND a.status <> 'cancelled';

INSERT INTO notifications (user_id, title, message, type, created_at)
SELECT p.user_id, 'Report available',
       CONCAT('Report ', r.report_number, ' for appointment ', a.appointment_ref, ' is available in your account.'),
       'report', COALESCE(r.published_at, r.updated_at)
FROM reports r
JOIN appointments a ON a.id = r.appointment_id
JOIN patients p ON p.id = r.patient_id
WHERE r.status IN ('published','delivered') AND p.user_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Contact messages, FAQs, audit logs
-- ---------------------------------------------------------------------------
INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at) VALUES
('Demo Visitor One', 'visitor1@demo.avinya.test', '9000000991', 'Home sample collection', 'Demo enquiry: please share home collection availability for a morning slot.', 'new', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '11:30:00')),
('Demo Visitor Two', 'visitor2@demo.avinya.test', '9000000992', 'Package details', 'Demo enquiry: I would like to know what is included in the Basic Health Checkup package.', 'read', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '16:15:00'));

INSERT INTO faqs (question, answer, category, sort_order, status) VALUES
('How do I book a lab test appointment?', 'Create a patient account, browse the individual lab tests or packages, add what you need to your cart and continue to booking. Choose a date, an available time slot and a collection method, then review and confirm. Your booking confirmation shows a unique appointment reference number.', 'Booking', 1, 'active'),
('What is my appointment reference number?', 'Every booking gets a unique reference number in the format TPL-YYYY-000001. It appears on your booking confirmation and in your patient account. Keep it handy when contacting the laboratory about your appointment.', 'Booking', 2, 'active'),
('How can I track my appointment?', 'Appointment progress tracking is currently being upgraded. While it is being rebuilt, the public tracking page shows a Coming Soon notice and the appointment progress panel in your patient account is paused. Your current booking status is still shown with your booking details in your patient account.', 'Tracking', 3, 'active'),
('Where can I see which lab tests are available and what they cost?', 'Open the Individual Lab Tests page to search the catalogue by name or category. Each test page shows the sample type, preparation instructions, expected report time, price and, where applicable, the standard price and discount. Prices are displayed in Indian Rupees (INR).', 'Tests', 4, 'active'),
('What do the ''What this test does'', ''Why this test is done'' and ''How this test is done'' sections mean?', 'These sections appear on a test page when the laboratory has provided them. ''What this test does'' explains what the test measures or checks, ''Why this test is done'' explains the purpose of the test, and ''How this test is done'' describes how the sample is analysed. This is general information only and not medical advice.', 'Tests', 5, 'active'),
('Do I need to fast before my test?', 'Preparation instructions are shown on each test page. Some tests require fasting while others do not. Follow the instructions for your selected tests and any advice given by your clinician or the laboratory team.', 'Preparation', 6, 'active'),
('Is home sample collection available?', 'Home sample collection availability is shown on each test page. During booking, choose Home Collection, enter your collection address and select an available time slot. A collection agent can be assigned to your appointment based on availability.', 'Home Collection', 7, 'active'),
('How will I receive my report?', 'Reports are published to your patient account after laboratory processing, quality check and verification. When a report is published, you can open the Reports section of your patient account to view its status and download the PDF.', 'Reports', 8, 'active'),
('How long does it take to receive my report?', 'The expected report time (turnaround) is shown on each test page, and your booking shows an indicative expected report availability date. Actual timing depends on the tests booked and the laboratory workflow; you can check the latest status in your patient account.', 'Reports', 9, 'active'),
('Can I cancel or reschedule my appointment?', 'You can cancel an upcoming appointment from your patient account before sample collection. To reschedule, contact the laboratory using the phone number shown on the website.', 'Booking', 10, 'active'),
('What payment options are supported?', 'The payment methods available for your booking are shown during checkout and on your invoice. Your invoice displays the total amount and current payment status. No card or bank details are collected on this website.', 'Payments', 11, 'active'),
('Do I need a patient account to manage appointments and reports?', 'Yes. A patient account lets you book appointments, view and cancel upcoming bookings, manage family member details, download published reports, view invoices and update your profile.', 'Account', 12, 'active'),
('How can I contact Avinya Diagnostics?', 'Call +91 88888 87536 or send a message through the Contact Us page. You can also follow Avinya Diagnostics on Instagram (@avinya.diagnostics) and Facebook.', 'Support', 13, 'active'),
('Is the information on this website a medical diagnosis?', 'No. Content on this website is for appointment booking and general information only and is not a medical diagnosis or medical advice. Always consult a qualified healthcare professional about your health and test results.', 'General', 14, 'active');

INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address, user_agent, metadata, created_at) VALUES
(1, 'seed.completed', 'system', 'database', '127.0.0.1', 'Seeder', JSON_OBJECT('demo', true), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00')),
(2, 'settings.updated', 'laboratory_settings', 'daily_capacity', '127.0.0.1', 'Seeder', JSON_OBJECT('value', '40'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:05:00'));

-- ---------------------------------------------------------------------------
-- CRM demo data (fictional leads, follow-ups and activity history)
-- ---------------------------------------------------------------------------
SET @lead_year = YEAR(CURDATE());

INSERT INTO crm_leads
  (lead_ref, full_name, mobile, email, city, source, status, priority, test_id, package_id, interest_notes, estimated_value,
   assigned_to_user_id, patient_id, appointment_id, contact_message_id, next_follow_up_at, last_contacted_at,
   lost_reason, converted_at, created_by_user_id, created_at, updated_at)
VALUES
(CONCAT('LEAD-', @lead_year, '-000001'), 'Rohan Deshpande', '9000000201', 'rohan.deshpande@demo.avinya.test', 'Demo City', 'phone', 'new', 'high', 3, NULL, 'Interested in Lipid Profile; asked about fasting instructions.', 800.00, 3, NULL, NULL, NULL, TIMESTAMP(CURDATE(), '11:00:00'), NULL, NULL, NULL, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000002'), 'Sneha Kulkarni', '9000000202', 'sneha.kulkarni@demo.avinya.test', 'Demo City', 'instagram', 'contacted', 'medium', NULL, 1, 'Enquired about Basic Health Checkup package via Instagram.', 1499.00, 3, NULL, NULL, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:00:00'), NULL, NULL, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '12:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000003'), 'Amit Jadhav', '9000000203', 'amit.jadhav@demo.avinya.test', 'Demo City', 'referral', 'qualified', 'high', NULL, 2, 'Referred by an existing patient; interested in Full Body Checkup.', 3499.00, 4, NULL, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '11:00:00'), NULL, NULL, 4, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '10:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000004'), 'Pooja Shinde', '9000000204', 'pooja.shinde@demo.avinya.test', 'Demo City', 'google', 'follow_up', 'medium', 4, NULL, 'Asked about Thyroid Profile on Google business listing.', 700.00, 4, NULL, NULL, NULL, TIMESTAMP(CURDATE(), '15:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '10:00:00'), NULL, NULL, 4, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:30:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000005'), 'Nikhil Patil', '9000000205', 'nikhil.patil@demo.avinya.test', 'Demo City', 'walk_in', 'qualified', 'high', NULL, 3, 'Walk-in enquiry for Diabetes Care Package; comparing options.', 1299.00, 3, NULL, NULL, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '15:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '12:00:00'), NULL, NULL, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '11:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000006'), 'Ishita Pawar', '9000000106', 'patient6@demo.avinya.test', 'Demo City', 'website', 'converted', 'medium', 2, NULL, 'Existing patient — converted from enquiry.', 650.00, 3, 6, 6, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '10:00:00'), NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 6 DAY), '10:30:00'), 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 7 DAY), '09:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000007'), 'Kiran More', '9000000207', 'kiran.more@demo.avinya.test', 'Demo City', 'referral', 'lost', 'low', 5, NULL, 'Enquired about LFT; chose another laboratory.', 750.00, 4, NULL, NULL, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 7 DAY), '14:00:00'), 'Chose another laboratory', NULL, 4, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 8 DAY), '10:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000008'), 'Demo Visitor One', '9000000991', 'visitor1@demo.avinya.test', 'Demo City', 'website', 'new', 'high', 1, NULL, 'Home sample collection enquiry from website form.', 450.00, 3, NULL, NULL, 1, TIMESTAMP(CURDATE(), '10:00:00'), NULL, NULL, NULL, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '11:30:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000009'), 'Demo Visitor Two', '9000000992', 'visitor2@demo.avinya.test', 'Demo City', 'website', 'contacted', 'medium', NULL, 1, 'Package details enquiry from website form.', 1499.00, 3, NULL, NULL, 2, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '16:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '10:00:00'), NULL, NULL, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '16:15:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000010'), 'Neha Sawant', '9000000210', 'neha.sawant@demo.avinya.test', 'Demo City', 'campaign', 'new', 'low', 9, NULL, 'Campaign lead; asked for Urine Routine test price.', 350.00, 4, NULL, NULL, NULL, TIMESTAMP(CURDATE(), '17:00:00'), NULL, NULL, NULL, 4, TIMESTAMP(CURDATE(), '08:30:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000011'), 'Sagar Bhosale', '9000000211', 'sagar.bhosale@demo.avinya.test', 'Demo City', 'walk_in', 'follow_up', 'high', 6, NULL, 'Walk-in enquiry for Kidney Function Test.', 700.00, 4, NULL, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '10:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '15:00:00'), NULL, NULL, 4, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '11:00:00'), NOW()),
(CONCAT('LEAD-', @lead_year, '-000012'), 'Saanvi Shinde', '9000000108', 'patient8@demo.avinya.test', 'Demo City', 'website', 'appointment_booked', 'high', 2, NULL, 'Enquiry converted into booked appointment.', 650.00, 3, 8, 8, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '12:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '11:00:00'), NULL, NULL, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '09:00:00'), NOW());

INSERT INTO crm_lead_sequences (year, last_number)
VALUES (@lead_year, 12)
ON DUPLICATE KEY UPDATE last_number = GREATEST(last_number, 12);

CREATE TEMPORARY TABLE seed_crm_activities (
  lead_no INT NOT NULL,
  type VARCHAR(20) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  notes TEXT NULL,
  due_offset INT NULL,
  due_time TIME NULL,
  completed TINYINT NOT NULL DEFAULT 0,
  done_offset INT NULL,
  done_time TIME NULL,
  outcome VARCHAR(200) NULL,
  user_email VARCHAR(190) NULL,
  created_offset INT NOT NULL DEFAULT 0,
  created_time TIME NOT NULL DEFAULT '09:00:00'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO seed_crm_activities VALUES
(1, 'note', 'Enquiry received by phone', 'Customer called about Lipid Profile and fasting requirements.', NULL, NULL, 1, -1, '09:05:00', 'Logged enquiry', 'reception1@demo.avinya.test', -1, '09:00:00'),
(1, 'follow_up', 'Call back with Lipid Profile details', NULL, 0, '11:00:00', 0, NULL, NULL, NULL, 'reception1@demo.avinya.test', -1, '09:10:00'),
(2, 'call', 'Initial consultation call', 'Discussed Basic Health Checkup package contents and pricing.', NULL, NULL, 1, -1, '10:00:00', 'Package explained; callback requested', 'reception1@demo.avinya.test', -1, '10:05:00'),
(2, 'follow_up', 'Call back to confirm package booking', NULL, 1, '11:00:00', 0, NULL, NULL, NULL, 'reception1@demo.avinya.test', -1, '10:10:00'),
(3, 'meeting', 'Lab visit to compare packages', 'Visited lab reception to discuss Full Body Checkup.', NULL, NULL, 1, -2, '11:00:00', 'Comparing packages', 'reception2@demo.avinya.test', -2, '10:30:00'),
(3, 'follow_up', 'Share Full Body Checkup final quote', NULL, -1, '10:00:00', 0, NULL, NULL, NULL, 'reception2@demo.avinya.test', -2, '11:30:00'),
(4, 'call', 'Respond to Google listing enquiry', 'Explained Thyroid Profile test and turnaround time.', NULL, NULL, 1, -3, '10:00:00', 'Details shared', 'reception2@demo.avinya.test', -3, '10:10:00'),
(4, 'follow_up', 'Confirm Thyroid Profile slot', NULL, 0, '15:00:00', 0, NULL, NULL, NULL, 'reception2@demo.avinya.test', -3, '10:15:00'),
(5, 'call', 'Qualify walk-in enquiry', 'Walk-in enquiry for Diabetes Care Package.', NULL, NULL, 1, -1, '12:00:00', 'Qualified; follow up in two days', 'reception1@demo.avinya.test', -1, '12:10:00'),
(5, 'follow_up', 'Check Diabetes Care Package decision', NULL, 2, '15:00:00', 0, NULL, NULL, NULL, 'reception1@demo.avinya.test', -1, '12:15:00'),
(6, 'call', 'Conversion call', 'Confirmed patient details and preferred test.', NULL, NULL, 1, -6, '10:00:00', 'Converted to patient record', 'reception1@demo.avinya.test', -6, '09:45:00'),
(6, 'status_change', 'Converted to patient #6', 'Lead converted to existing patient record.', NULL, NULL, 1, -6, '10:30:00', NULL, 'reception1@demo.avinya.test', -6, '10:30:00'),
(7, 'call', 'Follow-up call', 'Patient confirmed choosing another laboratory.', NULL, NULL, 1, -7, '14:00:00', 'Lost - chose another lab', 'reception2@demo.avinya.test', -7, '14:00:00'),
(7, 'status_change', 'Marked as lost', NULL, NULL, NULL, 1, -7, '14:05:00', NULL, 'reception2@demo.avinya.test', -7, '14:05:00'),
(8, 'note', 'Website enquiry received', 'Home sample collection availability enquiry via contact form.', NULL, NULL, 1, -2, '11:35:00', NULL, 'reception1@demo.avinya.test', -2, '11:35:00'),
(8, 'follow_up', 'Call to confirm home collection slot', NULL, 0, '10:00:00', 0, NULL, NULL, NULL, 'reception1@demo.avinya.test', -2, '11:40:00'),
(9, 'email', 'Package details email sent', 'Sent Basic Health Checkup details by email.', NULL, NULL, 1, -4, '10:00:00', 'Email sent', 'reception1@demo.avinya.test', -4, '10:00:00'),
(9, 'follow_up', 'Follow up on package enquiry', NULL, 2, '16:00:00', 0, NULL, NULL, NULL, 'reception1@demo.avinya.test', -4, '10:05:00'),
(10, 'note', 'Campaign lead imported', 'Lead created from campaign list.', NULL, NULL, 1, 0, '08:30:00', NULL, 'reception2@demo.avinya.test', 0, '08:30:00'),
(10, 'follow_up', 'First call to campaign lead', NULL, 0, '17:00:00', 0, NULL, NULL, NULL, 'reception2@demo.avinya.test', 0, '08:35:00'),
(11, 'meeting', 'Walk-in discussion', 'Discussed Kidney Function Test requirement.', NULL, NULL, 1, -2, '15:00:00', 'Follow-up required', 'reception2@demo.avinya.test', -2, '14:30:00'),
(11, 'follow_up', 'Overdue callback for Kidney Function Test', NULL, -2, '10:00:00', 0, NULL, NULL, NULL, 'reception2@demo.avinya.test', -2, '15:05:00'),
(12, 'call', 'Appointment confirmation call', 'Confirmed booking with Saanvi Shinde.', NULL, NULL, 1, -1, '11:00:00', 'Appointment confirmed', 'reception1@demo.avinya.test', -1, '10:50:00'),
(12, 'status_change', 'Linked to appointment', NULL, NULL, NULL, 1, -1, '11:10:00', NULL, 'reception1@demo.avinya.test', -1, '11:10:00'),
(12, 'follow_up', 'Reminder call before appointment', NULL, 1, '12:00:00', 0, NULL, NULL, NULL, 'reception1@demo.avinya.test', -1, '11:15:00');

INSERT INTO crm_activities
  (lead_id, type, subject, notes, due_at, completed_at, outcome, assigned_to_user_id, created_by_user_id, created_at, updated_at)
SELECT l.id, s.type, s.subject, s.notes,
       CASE WHEN s.due_offset IS NULL THEN NULL ELSE TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL s.due_offset DAY), COALESCE(s.due_time, '09:00:00')) END,
       CASE WHEN s.completed = 1 THEN TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL s.done_offset DAY), COALESCE(s.done_time, '09:00:00')) ELSE NULL END,
       s.outcome, u.id, u.id,
       TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL s.created_offset DAY), s.created_time), NOW()
FROM seed_crm_activities s
JOIN crm_leads l ON l.lead_ref = CONCAT('LEAD-', @lead_year, '-', LPAD(s.lead_no, 6, '0'))
LEFT JOIN users u ON u.email = s.user_email;

DROP TEMPORARY TABLE IF EXISTS seed_crm_activities;
DROP TEMPORARY TABLE IF EXISTS seed_appts;

-- ---------------------------------------------------------------------------
-- This schema.sql already includes migrations 001-006, 008, 009 and 012; record them as applied.
-- Data migrations 007 (price-list import), 010 (demo catalogue cleanup) and
-- 011 (final 61-test catalogue & home collection) are applied separately on fresh installs.
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO schema_migrations (filename) VALUES
('2026_12_25_001_crm_schema.sql'),
('2026_12_25_002_crm_demo_data.sql'),
('2026_12_25_003_roles_test_centers.sql'),
('2026_12_25_004_pricing_fields.sql'),
('2026_12_25_005_home_collection.sql'),
('2026_12_25_006_single_lab_removal.sql'),
('2026_12_25_008_test_import.sql'),
('2026_12_26_009_test_details.sql'),
('2026_12_26_012_soft_delete_remaining_modules.sql'),
('2026_12_27_014_payment_simulation.sql');
