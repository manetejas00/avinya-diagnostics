<?php

declare(strict_types=1);

class PaymentService
{
    public const MODE_SIMULATION = 'simulation';
    public const MODE_DISABLED = 'disabled';

    // ------------------------------------------------------------------
    // Payment mode & temporary QA payment simulation
    // ------------------------------------------------------------------

    /**
     * Effective payment mode. Returns 'simulation' only when PAYMENT_MODE=simulation
     * AND the environment permits it. Production silently ignores simulation unless
     * PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=true is explicitly set.
     */
    public static function mode(): string
    {
        $configured = strtolower(trim((string) config('payments.mode', self::MODE_DISABLED)));
        if ($configured !== self::MODE_SIMULATION) {
            return self::MODE_DISABLED;
        }
        $isProduction = config('app.env') === 'production';
        if ($isProduction && !config('payments.allow_simulation_in_production', false)) {
            return self::MODE_DISABLED;
        }
        return self::MODE_SIMULATION;
    }

    public static function isSimulationMode(): bool
    {
        return self::mode() === self::MODE_SIMULATION;
    }

    /**
     * Validate that a payment method is supported by the current configuration.
     * Card / online methods require the temporary simulation mode because no
     * live payment gateway is integrated yet.
     */
    public static function validatePaymentMethod(string $method, string $field = 'payment_method', ?array $allowed = null): string
    {
        $method = strtolower(trim($method));
        $allowedMethods = $allowed ?? array_keys(Constants::PAYMENT_METHODS);
        if (!in_array($method, $allowedMethods, true)) {
            throw new HttpException('Please choose a valid payment method.', 422, [$field => 'Please choose a valid payment method.']);
        }
        if (in_array($method, Constants::SIMULATED_PAYMENT_METHODS, true) && !self::isSimulationMode()) {
            throw new HttpException(
                'Online and card payments are not available yet. Please choose Cash on Delivery (COD) or Pay at Lab.',
                422,
                [$field => 'This payment method is not available yet.']
            );
        }
        return $method;
    }

    /**
     * Simulate a successful payment for QA/testing. Never contacts a gateway,
     * never collects or stores card details, and clearly marks the record as
     * simulated so it can never be mistaken for a real financial transaction.
     */
    public static function simulateSuccessfulPayment(string $method, float $amount, string $appointmentRef): array
    {
        if (!self::isSimulationMode()) {
            throw new HttpException('Payment simulation is not enabled.', 409);
        }
        $method = self::validatePaymentMethod($method);
        $amount = round($amount, 2);
        $label = Constants::paymentMethodLabel($method);
        return [
            'simulated' => true,
            'method' => $method,
            'method_label' => $label,
            'status' => 'paid',
            'amount' => $amount,
            'reference' => 'SIM-' . $appointmentRef . '-' . strtoupper(bin2hex(random_bytes(3))),
            'notes' => "SIMULATED {$label} payment (PAYMENT_MODE=simulation, QA only - no real money moved)",
            'paid_at' => date('Y-m-d H:i:s'),
        ];
    }

    /**
     * Resolve the payment outcome for a new booking.
     * - Simulation mode: every supported method is recorded as paid (simulated).
     * - Otherwise: payment stays pending and card/online methods are rejected.
     */
    public static function resolveBookingPayment(string $method, float $amount, string $appointmentRef): array
    {
        $method = self::validatePaymentMethod($method);
        if (self::isSimulationMode()) {
            return self::simulateSuccessfulPayment($method, $amount, $appointmentRef);
        }
        return [
            'simulated' => false,
            'method' => $method,
            'method_label' => Constants::paymentMethodLabel($method),
            'status' => 'pending',
            'amount' => round($amount, 2),
            'reference' => null,
            'notes' => 'Payment pending',
            'paid_at' => null,
        ];
    }

    /**
     * Insert a payment record. Must be called inside the booking transaction.
     * Blocks duplicate payment records for the same appointment (idempotency guard).
     */
    public static function createPaymentRecord(array $payment): int
    {
        $appointmentId = (int) ($payment['appointment_id'] ?? 0);
        if ($appointmentId <= 0) {
            throw new HttpException('A payment record requires a valid appointment.', 422);
        }
        $existing = Database::fetchOne(
            'SELECT id FROM payments WHERE appointment_id = ? FOR UPDATE',
            [$appointmentId]
        );
        if ($existing !== null) {
            throw new HttpException('A payment record already exists for this appointment.', 409, ['payment' => 'Duplicate payment record blocked.']);
        }
        $method = self::validatePaymentMethod((string) ($payment['method'] ?? ''), 'method', array_keys(Constants::PAYMENT_METHODS));
        $status = (string) ($payment['status'] ?? 'pending');
        if (!array_key_exists($status, Constants::PAYMENT_STATUSES)) {
            throw new HttpException('Invalid payment status.', 422);
        }
        $now = (string) ($payment['created_at'] ?? date('Y-m-d H:i:s'));
        return Database::insert(
            'INSERT INTO payments (appointment_id, invoice_id, amount, method, status, reference, notes, paid_at, recorded_by_user_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $appointmentId,
                isset($payment['invoice_id']) ? (int) $payment['invoice_id'] : null,
                round((float) ($payment['amount'] ?? 0), 2),
                $method,
                $status,
                isset($payment['reference']) && $payment['reference'] !== '' ? (string) $payment['reference'] : null,
                isset($payment['notes']) && $payment['notes'] !== '' ? (string) $payment['notes'] : null,
                $payment['paid_at'] ?? null,
                isset($payment['recorded_by_user_id']) ? (int) $payment['recorded_by_user_id'] : null,
                $now,
                $now,
            ]
        );
    }

    /**
     * Update only the status of a payment while keeping the appointment and
     * invoice consistent. Returns the refreshed payment details.
     */
    public static function updatePaymentStatus(int $paymentId, string $status, array $actor = [], string $note = ''): array
    {
        if (!array_key_exists($status, Constants::PAYMENT_STATUSES)) {
            throw new HttpException('Invalid payment status.', 422, ['status' => 'Invalid status.']);
        }
        $actorId = isset($actor['id']) ? (int) $actor['id'] : null;
        Database::transaction(function () use ($paymentId, $status, $actorId, $note): void {
            $payment = Database::fetchOne(
                'SELECT py.*, a.appointment_ref, a.patient_id, p.user_id AS patient_user_id
                 FROM payments py
                 JOIN appointments a ON a.id = py.appointment_id
                 JOIN patients p ON p.id = a.patient_id
                 WHERE py.id = ? FOR UPDATE',
                [$paymentId]
            );
            if ($payment === null) {
                throw new HttpException('Payment record not found.', 404);
            }
            if ($payment['status'] === 'refunded' && $status === 'paid') {
                throw new HttpException('A refunded payment cannot be marked as paid again.', 409, ['status' => 'Refunded payments cannot be re-paid.']);
            }
            Database::execute(
                'UPDATE payments
                 SET status = ?, notes = COALESCE(?, notes),
                     paid_at = CASE WHEN ? = "paid" THEN COALESCE(paid_at, NOW()) ELSE paid_at END,
                     updated_at = NOW()
                 WHERE id = ?',
                [$status, $note !== '' ? $note : null, $status, $paymentId]
            );
            Database::execute(
                'UPDATE appointments SET payment_status = ?, updated_at = NOW() WHERE id = ?',
                [$status, (int) $payment['appointment_id']]
            );
            Database::execute(
                'UPDATE invoices SET status = ?, updated_at = NOW() WHERE appointment_id = ?',
                [$status, (int) $payment['appointment_id']]
            );
            if (!empty($payment['patient_user_id']) && $payment['status'] !== $status) {
                $title = $status === 'paid' ? 'Payment received' : ($status === 'refunded' ? 'Payment refunded' : 'Payment status updated');
                $message = "Payment for appointment {$payment['appointment_ref']} is now marked as " . Constants::paymentStatusLabel($status) . '.';
                Database::execute(
                    'INSERT INTO notifications (user_id, title, message, type, created_at) VALUES (?, ?, ?, ?, NOW())',
                    [(int) $payment['patient_user_id'], $title, $message, 'payment']
                );
            }
            Audit::log($actorId, 'payment.status_updated', 'payments', $paymentId, [
                'from_status' => $payment['status'],
                'to_status' => $status,
            ]);
        });
        return self::getPaymentDetails($paymentId);
    }

    public static function getPaymentDetails(int $paymentId): array
    {
        return self::paymentDetail($paymentId);
    }

    public static function listPayments(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['a.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(a.appointment_ref LIKE ? OR p.full_name LIKE ? OR p.mobile LIKE ? OR py.reference LIKE ? OR i.invoice_number LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like, $like);
        }
        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::PAYMENT_STATUSES)) {
            $where[] = 'py.status = ?';
            $params[] = (string) $filters['status'];
        }
        if (!empty($filters['method']) && array_key_exists((string) $filters['method'], Constants::PAYMENT_METHODS)) {
            $where[] = 'py.method = ?';
            $params[] = (string) $filters['method'];
        }
        if (!empty($filters['date_from'])) {
            $where[] = 'DATE(COALESCE(py.paid_at, py.created_at)) >= ?';
            $params[] = (string) $filters['date_from'];
        }
        if (!empty($filters['date_to'])) {
            $where[] = 'DATE(COALESCE(py.paid_at, py.created_at)) <= ?';
            $params[] = (string) $filters['date_to'];
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM payments py
             JOIN appointments a ON a.id = py.appointment_id
             JOIN patients p ON p.id = a.patient_id
             LEFT JOIN invoices i ON i.id = py.invoice_id
             WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT py.id, py.appointment_id, py.invoice_id, py.amount, py.method, py.status, py.reference, py.notes,
                    py.paid_at, py.created_at, py.updated_at,
                    a.appointment_ref, a.appointment_date, a.payment_status AS appointment_payment_status,
                    p.full_name AS patient_name, p.mobile AS patient_mobile,
                    i.invoice_number, i.total AS invoice_total, i.status AS invoice_status,
                    u.name AS recorded_by_name
             FROM payments py
             JOIN appointments a ON a.id = py.appointment_id
             JOIN patients p ON p.id = a.patient_id
             LEFT JOIN invoices i ON i.id = py.invoice_id
             LEFT JOIN users u ON u.id = py.recorded_by_user_id
             WHERE {$whereSql}
             ORDER BY py.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['method_label'] = Constants::paymentMethodLabel((string) $row['method']);
            $row['status_label'] = Constants::paymentStatusLabel((string) $row['status']);
            $row['appointment_payment_status_label'] = Constants::paymentStatusLabel((string) $row['appointment_payment_status']);
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function updatePayment(int $paymentId, array $input, array $actor): array
    {
        Validator::validateOrFail($input, [
            'method' => 'required|in:' . implode(',', array_keys(Constants::PAYMENT_METHODS)),
            'status' => 'required|in:pending,paid,refunded',
            'reference' => 'max:100',
            'notes' => 'max:255',
        ]);

        if (in_array((string) ($input['method'] ?? ''), Constants::SIMULATED_PAYMENT_METHODS, true) && !self::isSimulationMode()) {
            throw new HttpException(
                'Online and card payments are not available yet. Record a verified payment at the laboratory.',
                422,
                ['method' => 'This payment method is not available yet.']
            );
        }

        $amount = $input['amount'] ?? null;
        if ($amount === null || !is_numeric($amount)) {
            throw new HttpException('Please enter a valid payment amount.', 422, ['amount' => 'Amount is required and must be a number.']);
        }
        $amount = round((float) $amount, 2);
        if ($amount < 0 || $amount > 10000000) {
            throw new HttpException('Payment amount is out of range.', 422, ['amount' => 'Enter an amount between 0 and 10,000,000.']);
        }

        $method = (string) $input['method'];
        $status = (string) $input['status'];
        $reference = trim((string) ($input['reference'] ?? ''));
        $notes = trim((string) ($input['notes'] ?? ''));

        Database::transaction(function () use ($paymentId, $amount, $method, $status, $reference, $notes, $actor): void {
            $payment = Database::fetchOne(
                'SELECT py.*, a.appointment_ref, a.patient_id, p.user_id AS patient_user_id
                 FROM payments py
                 JOIN appointments a ON a.id = py.appointment_id
                 JOIN patients p ON p.id = a.patient_id
                 WHERE py.id = ? FOR UPDATE',
                [$paymentId]
            );
            if ($payment === null) {
                throw new HttpException('Payment record not found.', 404);
            }
            if ($payment['status'] === 'refunded' && $status === 'paid') {
                throw new HttpException('A refunded payment cannot be marked as paid again.', 409, ['status' => 'Refunded payments cannot be re-paid.']);
            }

            Database::execute(
                'UPDATE payments
                 SET amount = ?, method = ?, status = ?, reference = ?, notes = ?,
                     paid_at = CASE WHEN ? = "paid" THEN COALESCE(paid_at, NOW()) ELSE paid_at END,
                     recorded_by_user_id = ?, updated_at = NOW()
                 WHERE id = ?',
                [
                    $amount,
                    $method,
                    $status,
                    $reference !== '' ? $reference : null,
                    $notes !== '' ? $notes : null,
                    $status,
                    (int) $actor['id'],
                    $paymentId,
                ]
            );

            Database::execute(
                'UPDATE appointments SET payment_status = ?, payment_method = ?, updated_at = NOW() WHERE id = ?',
                [$status, $method, (int) $payment['appointment_id']]
            );

            if (!empty($payment['invoice_id'])) {
                Database::execute(
                    'UPDATE invoices SET total = ?, subtotal = ?, status = ?, updated_at = NOW() WHERE id = ?',
                    [$amount, $amount, $status, (int) $payment['invoice_id']]
                );
            } else {
                Database::execute(
                    'UPDATE invoices SET status = ?, updated_at = NOW() WHERE appointment_id = ?',
                    [$status, (int) $payment['appointment_id']]
                );
            }

            if (!empty($payment['patient_user_id']) && $payment['status'] !== $status) {
                $title = $status === 'paid' ? 'Payment received' : ($status === 'refunded' ? 'Payment refunded' : 'Payment status updated');
                $message = "Payment for appointment {$payment['appointment_ref']} is now marked as " . Constants::paymentStatusLabel($status) . '.';
                Database::execute(
                    'INSERT INTO notifications (user_id, title, message, type, created_at) VALUES (?, ?, ?, ?, NOW())',
                    [(int) $payment['patient_user_id'], $title, $message, 'payment']
                );
            }

            Audit::log((int) $actor['id'], 'payment.updated', 'payments', $paymentId, [
                'from_status' => $payment['status'],
                'to_status' => $status,
                'amount' => $amount,
                'method' => $method,
            ]);
        });

        return self::paymentDetail($paymentId);
    }

    public static function paymentDetail(int $paymentId): array
    {
        $payment = Database::fetchOne(
            'SELECT py.*, a.appointment_ref, a.appointment_date, a.payment_status AS appointment_payment_status,
                    p.full_name AS patient_name, p.mobile AS patient_mobile,
                    i.invoice_number, i.total AS invoice_total, i.status AS invoice_status,
                    u.name AS recorded_by_name
             FROM payments py
             JOIN appointments a ON a.id = py.appointment_id
             JOIN patients p ON p.id = a.patient_id
             LEFT JOIN invoices i ON i.id = py.invoice_id
             LEFT JOIN users u ON u.id = py.recorded_by_user_id
             WHERE py.id = ?',
            [$paymentId]
        );
        if ($payment === null) {
            throw new HttpException('Payment record not found.', 404);
        }
        $payment['method_label'] = Constants::paymentMethodLabel((string) $payment['method']);
        $payment['status_label'] = Constants::paymentStatusLabel((string) $payment['status']);
        return $payment;
    }

    // ------------------------------------------------------------------
    // Invoices
    // ------------------------------------------------------------------
    public static function listInvoices(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['a.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(i.invoice_number LIKE ? OR a.appointment_ref LIKE ? OR i.patient_name LIKE ? OR p.mobile LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like);
        }
        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::PAYMENT_STATUSES)) {
            $where[] = 'i.status = ?';
            $params[] = (string) $filters['status'];
        }
        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM invoices i
             JOIN appointments a ON a.id = i.appointment_id
             JOIN patients p ON p.id = a.patient_id
             WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT i.id, i.invoice_number, i.appointment_id, i.patient_name, i.subtotal, i.discount, i.tax, i.total,
                    i.status, i.issued_at, i.created_at, i.updated_at,
                    a.appointment_ref, a.appointment_date, p.mobile AS patient_mobile,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR ', ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests_summary,
                    (SELECT py.method FROM payments py WHERE py.appointment_id = a.id ORDER BY py.id DESC LIMIT 1) AS payment_method
             FROM invoices i
             JOIN appointments a ON a.id = i.appointment_id
             JOIN patients p ON p.id = a.patient_id
             WHERE {$whereSql}
             ORDER BY i.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['status_label'] = Constants::paymentStatusLabel((string) $row['status']);
            if ($row['payment_method'] !== null) {
                $row['payment_method_label'] = Constants::paymentMethodLabel((string) $row['payment_method']);
            }
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function invoiceDetail(int $invoiceId, ?int $restrictPatientId = null): array
    {
        $invoice = Database::fetchOne(
            'SELECT i.*, a.appointment_ref, a.appointment_date, a.patient_id, a.collection_method, a.status AS appointment_status,
                    p.mobile AS patient_mobile, p.email AS patient_email, p.address_line, p.city, p.state, p.pincode
             FROM invoices i
             JOIN appointments a ON a.id = i.appointment_id
             JOIN patients p ON p.id = a.patient_id
             WHERE i.id = ? AND a.deleted_at IS NULL',
            [$invoiceId]
        );
        if ($invoice === null) {
            throw new HttpException('Invoice not found.', 404);
        }
        if ($restrictPatientId !== null && (int) $invoice['patient_id'] !== $restrictPatientId) {
            throw new HttpException('Invoice not found.', 404);
        }

        $invoice['items'] = Database::fetchAll(
            'SELECT item_type, test_name, test_code, sample_type, price, standard_amount FROM appointment_tests WHERE appointment_id = ? ORDER BY id ASC',
            [(int) $invoice['appointment_id']]
        );
        $invoice['payments'] = Database::fetchAll(
            'SELECT id, amount, method, status, reference, notes, paid_at, created_at
             FROM payments WHERE appointment_id = ? ORDER BY id DESC',
            [(int) $invoice['appointment_id']]
        );
        $invoice['status_label'] = Constants::paymentStatusLabel((string) $invoice['status']);
        $invoice['appointment_status_label'] = Constants::appointmentStatusLabel((string) $invoice['appointment_status']);
        foreach ($invoice['payments'] as &$payment) {
            $payment['method_label'] = Constants::paymentMethodLabel((string) $payment['method']);
            $payment['status_label'] = Constants::paymentStatusLabel((string) $payment['status']);
        }
        return $invoice;
    }

    public static function patientInvoices(int $patientId, int $page, int $perPage, int $offset): array
    {
        $total = (int) (Database::fetchOne(
            'SELECT COUNT(*) AS c FROM invoices i JOIN appointments a ON a.id = i.appointment_id WHERE a.patient_id = ? AND a.deleted_at IS NULL',
            [$patientId]
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT i.id, i.invoice_number, i.appointment_id, i.patient_name, i.subtotal, i.discount, i.tax, i.total,
                    i.status, i.issued_at, i.created_at,
                    a.appointment_ref, a.appointment_date,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR ', ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests_summary,
                    (SELECT py.method FROM payments py WHERE py.appointment_id = a.id ORDER BY py.id DESC LIMIT 1) AS payment_method
             FROM invoices i
             JOIN appointments a ON a.id = i.appointment_id
             WHERE a.patient_id = ? AND a.deleted_at IS NULL
             ORDER BY i.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            [$patientId]
        );
        foreach ($rows as &$row) {
            $row['status_label'] = Constants::paymentStatusLabel((string) $row['status']);
            if ($row['payment_method'] !== null) {
                $row['payment_method_label'] = Constants::paymentMethodLabel((string) $row['payment_method']);
            }
        }
        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function patientPayments(int $patientId): array
    {
        $rows = Database::fetchAll(
            'SELECT py.id, py.appointment_id, py.amount, py.method, py.status, py.reference, py.notes, py.paid_at, py.created_at,
                    a.appointment_ref, a.appointment_date, i.invoice_number
             FROM payments py
             JOIN appointments a ON a.id = py.appointment_id
             LEFT JOIN invoices i ON i.id = py.invoice_id
             WHERE a.patient_id = ? AND a.deleted_at IS NULL
             ORDER BY py.id DESC',
            [$patientId]
        );
        foreach ($rows as &$row) {
            $row['method_label'] = Constants::paymentMethodLabel((string) $row['method']);
            $row['status_label'] = Constants::paymentStatusLabel((string) $row['status']);
        }
        return $rows;
    }
}
