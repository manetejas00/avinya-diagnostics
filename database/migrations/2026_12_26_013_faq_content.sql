-- 2026_12_26_013_faq_content.sql
-- Adds the approved Avinya Diagnostics FAQ content (AEO / GEO ready) to the faqs table.
-- Idempotent: each question is inserted only if it does not already exist (matched by question text).
-- Content uses confirmed brand facts only and avoids medical claims, invented prices or contact details.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'How do I book a lab test appointment?', 'Create a patient account, browse the individual lab tests or packages, add what you need to your cart and continue to booking. Choose a date, an available time slot and a collection method, then review and confirm. Your booking confirmation shows a unique appointment reference number.', 'Booking', 1, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'How do I book a lab test appointment?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'What is my appointment reference number?', 'Every booking gets a unique reference number in the format TPL-YYYY-000001. It appears on your booking confirmation and in your patient account. Keep it handy when contacting the laboratory about your appointment.', 'Booking', 2, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What is my appointment reference number?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'How can I track my appointment?', 'Appointment progress tracking is currently being upgraded. While it is being rebuilt, the public tracking page shows a Coming Soon notice and the appointment progress panel in your patient account is paused. Your current booking status is still shown with your booking details in your patient account.', 'Tracking', 3, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'How can I track my appointment?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'Where can I see which lab tests are available and what they cost?', 'Open the Individual Lab Tests page to search the catalogue by name or category. Each test page shows the sample type, preparation instructions, expected report time, price and, where applicable, the standard price and discount. Prices are displayed in Indian Rupees (INR).', 'Tests', 4, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Where can I see which lab tests are available and what they cost?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'What do the ''What this test does'', ''Why this test is done'' and ''How this test is done'' sections mean?', 'These sections appear on a test page when the laboratory has provided them. ''What this test does'' explains what the test measures or checks, ''Why this test is done'' explains the purpose of the test, and ''How this test is done'' describes how the sample is analysed. This is general information only and not medical advice.', 'Tests', 5, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What do the ''What this test does'', ''Why this test is done'' and ''How this test is done'' sections mean?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'Do I need to fast before my test?', 'Preparation instructions are shown on each test page. Some tests require fasting while others do not. Follow the instructions for your selected tests and any advice given by your clinician or the laboratory team.', 'Preparation', 6, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Do I need to fast before my test?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'Is home sample collection available?', 'Home sample collection availability is shown on each test page. During booking, choose Home Collection, enter your collection address and select an available time slot. A collection agent can be assigned to your appointment based on availability.', 'Home Collection', 7, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Is home sample collection available?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'How will I receive my report?', 'Reports are published to your patient account after laboratory processing, quality check and verification. When a report is published, you can open the Reports section of your patient account to view its status and download the PDF.', 'Reports', 8, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'How will I receive my report?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'How long does it take to receive my report?', 'The expected report time (turnaround) is shown on each test page, and your booking shows an indicative expected report availability date. Actual timing depends on the tests booked and the laboratory workflow; you can check the latest status in your patient account.', 'Reports', 9, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'How long does it take to receive my report?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'Can I cancel or reschedule my appointment?', 'You can cancel an upcoming appointment from your patient account before sample collection. To reschedule, contact the laboratory using the phone number shown on the website.', 'Booking', 10, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Can I cancel or reschedule my appointment?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'What payment options are supported?', 'The payment methods available for your booking are shown during checkout and on your invoice. Your invoice displays the total amount and current payment status. No card or bank details are collected on this website.', 'Payments', 11, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What payment options are supported?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'Do I need a patient account to manage appointments and reports?', 'Yes. A patient account lets you book appointments, view and cancel upcoming bookings, manage family member details, download published reports, view invoices and update your profile.', 'Account', 12, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Do I need a patient account to manage appointments and reports?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'How can I contact Avinya Diagnostics?', 'Call +91 88888 87536 or send a message through the Contact Us page. You can also follow Avinya Diagnostics on Instagram (@avinya.diagnostics) and Facebook.', 'Support', 13, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'How can I contact Avinya Diagnostics?');
INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
SELECT 'Is the information on this website a medical diagnosis?', 'No. Content on this website is for appointment booking and general information only and is not a medical diagnosis or medical advice. Always consult a qualified healthcare professional about your health and test results.', 'General', 14, 'active', NOW(), NOW() FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Is the information on this website a medical diagnosis?');

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_26_013_faq_content.sql');
