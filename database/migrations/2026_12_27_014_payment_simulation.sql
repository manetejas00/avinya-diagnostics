-- Temporary QA payment simulation support.
-- Adds 'cod' (Cash on Delivery) and 'card' (Card Payment) alongside the
-- existing 'online', 'cash' and 'pay_at_lab' methods, and enforces at most
-- one payment record per appointment (duplicate-payment guard on retries).
ALTER TABLE appointments
  MODIFY COLUMN payment_method ENUM('cod','card','online','cash','pay_at_lab') NOT NULL DEFAULT 'pay_at_lab';

ALTER TABLE payments
  MODIFY COLUMN method ENUM('cod','card','online','cash','pay_at_lab') NOT NULL DEFAULT 'pay_at_lab';

ALTER TABLE payments
  ADD UNIQUE KEY uq_payments_appointment (appointment_id);
