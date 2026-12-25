-- CRM demo data (fictional only) for an existing seeded database.
-- Run this only when the CRM tables are empty (after 001_crm_schema.sql):
--   mysql -u <user> -p avinya_diagnostics < database/migrations/2026_12_25_002_crm_demo_data.sql
-- Assumes the seeded demo users/patients/tests/packages/appointments/contact messages exist.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET @lead_year = YEAR(CURDATE());

INSERT IGNORE INTO crm_leads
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
