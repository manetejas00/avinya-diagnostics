<?php

declare(strict_types=1);

class SettingsService
{
    private const PUBLIC_KEYS = [
        'lab_name',
        'slogan',
        'contact_phone',
        'instagram_url',
        'facebook_url',
        'home_collection_enabled',
        'home_collection_charge',
        'lab_address',
        'lab_operating_hours',
        'cancellation_policy',
    ];

    private const EDITABLE_KEYS = [
        'lab_name',
        'slogan',
        'contact_phone',
        'instagram_url',
        'facebook_url',
        'daily_capacity',
        'home_collection_enabled',
        'home_collection_charge',
        'lab_address',
        'lab_email',
        'lab_operating_hours',
        'report_contact_info',
        'cancellation_policy',
        'report_note',
    ];

    public static function allRaw(): array
    {
        $rows = Database::fetchAll('SELECT setting_key, setting_value, updated_at FROM laboratory_settings');
        $map = [];
        foreach ($rows as $row) {
            $map[$row['setting_key']] = $row['setting_value'];
        }
        return $map;
    }

    public static function getValue(string $key, string $default = ''): string
    {
        $row = Database::fetchOne('SELECT setting_value FROM laboratory_settings WHERE setting_key = ?', [$key]);
        if ($row === null || $row['setting_value'] === null) {
            return $default;
        }
        return (string) $row['setting_value'];
    }

    public static function publicSettings(): array
    {
        $raw = self::allRaw();
        $out = [];
        foreach (self::PUBLIC_KEYS as $key) {
            $out[$key] = $raw[$key] ?? '';
        }
        // A missing or blank setting must keep home collection enabled (opt-out, not opt-in).
        $homeEnabledRaw = $raw['home_collection_enabled'] ?? '';
        $out['home_collection_enabled'] = $homeEnabledRaw === '' ? true : $homeEnabledRaw === '1';
        $out['home_collection_charge'] = (float) ($raw['home_collection_charge'] ?? 0);
        return $out;
    }

    public static function adminSettings(): array
    {
        $raw = self::allRaw();
        $settings = [];
        foreach (self::EDITABLE_KEYS as $key) {
            $settings[$key] = $raw[$key] ?? '';
        }
        $settings['daily_capacity'] = (int) ($settings['daily_capacity'] !== '' ? $settings['daily_capacity'] : 40);
        $homeEnabledRaw = (string) ($settings['home_collection_enabled'] ?? '');
        $settings['home_collection_enabled'] = $homeEnabledRaw === '' ? true : $homeEnabledRaw === '1';
        $settings['home_collection_charge'] = (float) ($settings['home_collection_charge'] !== '' ? $settings['home_collection_charge'] : 0);
        return $settings;
    }

    public static function updateSettings(array $input, array $actor): array
    {
        $payload = [];
        foreach (self::EDITABLE_KEYS as $key) {
            if (array_key_exists($key, $input)) {
                $value = $input[$key];
                if (is_bool($value)) {
                    $value = $value ? '1' : '0';
                }
                $payload[$key] = trim((string) $value);
            }
        }

        $validated = [
            'lab_name' => $payload['lab_name'] ?? self::getValue('lab_name', 'Avinya Diagnostics'),
            'slogan' => $payload['slogan'] ?? self::getValue('slogan', ''),
            'contact_phone' => $payload['contact_phone'] ?? self::getValue('contact_phone', ''),
            'instagram_url' => $payload['instagram_url'] ?? '',
            'facebook_url' => $payload['facebook_url'] ?? '',
            'daily_capacity' => $payload['daily_capacity'] ?? self::getValue('daily_capacity', '40'),
            'home_collection_enabled' => $payload['home_collection_enabled'] ?? self::getValue('home_collection_enabled', '1'),
            'home_collection_charge' => $payload['home_collection_charge'] ?? self::getValue('home_collection_charge', '0'),
            'lab_address' => $payload['lab_address'] ?? '',
            'lab_email' => $payload['lab_email'] ?? '',
            'lab_operating_hours' => $payload['lab_operating_hours'] ?? '',
            'report_contact_info' => $payload['report_contact_info'] ?? '',
            'cancellation_policy' => $payload['cancellation_policy'] ?? '',
            'report_note' => $payload['report_note'] ?? '',
        ];

        $errors = [];
        if (!array_key_exists('instagram_url', $payload) || $payload['instagram_url'] === '') {
            $validated['instagram_url'] = self::getValue('instagram_url', '');
        }
        if (!array_key_exists('facebook_url', $payload) || $payload['facebook_url'] === '') {
            $validated['facebook_url'] = self::getValue('facebook_url', '');
        }
        if ($validated['lab_name'] === '') {
            $errors['lab_name'] = 'Laboratory name is required.';
        }
        if (array_key_exists('daily_capacity', $payload)) {
            if (!ctype_digit((string) $validated['daily_capacity']) || (int) $validated['daily_capacity'] < 1 || (int) $validated['daily_capacity'] > 1000) {
                $errors['daily_capacity'] = 'Daily capacity must be a whole number between 1 and 1000.';
            }
        }
        if (array_key_exists('home_collection_charge', $payload)) {
            if (!is_numeric($validated['home_collection_charge']) || (float) $validated['home_collection_charge'] < 0) {
                $errors['home_collection_charge'] = 'Home collection charge must be zero or a positive number.';
            }
        }
        if (array_key_exists('home_collection_enabled', $payload) && !in_array($validated['home_collection_enabled'], ['0', '1'], true)) {
            $errors['home_collection_enabled'] = 'Home collection setting must be enabled or disabled.';
        }
        if ($validated['lab_email'] !== '' && !filter_var($validated['lab_email'], FILTER_VALIDATE_EMAIL)) {
            $errors['lab_email'] = 'Enter a valid laboratory email address.';
        }
        foreach (['instagram_url' => 'Instagram URL', 'facebook_url' => 'Facebook URL'] as $key => $label) {
            if (array_key_exists($key, $payload) && $validated[$key] !== '' && !filter_var($validated[$key], FILTER_VALIDATE_URL)) {
                $errors[$key] = $label . ' must be a valid URL.';
            }
        }
        if ($errors !== []) {
            throw new HttpException('Please correct the highlighted fields.', 422, $errors);
        }

        foreach (self::EDITABLE_KEYS as $key) {
            if (!array_key_exists($key, $payload)) {
                continue;
            }
            Database::execute(
                'INSERT INTO laboratory_settings (setting_key, setting_value, updated_at) VALUES (?, ?, NOW())
                 ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = NOW()',
                [$key, $validated[$key]]
            );
        }

        Audit::log((int) $actor['id'], 'settings.updated', 'laboratory_settings', null, ['keys' => array_keys($payload)]);
        return self::adminSettings();
    }

    // ------------------------------------------------------------------
    // Time slots & availability
    // ------------------------------------------------------------------
    public static function adminTimeSlots(): array
    {
        return Database::fetchAll('SELECT * FROM time_slots WHERE deleted_at IS NULL ORDER BY sort_order ASC, start_time ASC');
    }

    public static function slotFind(int $id): array
    {
        $slot = Database::fetchOne('SELECT * FROM time_slots WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($slot === null) {
            throw new HttpException('Time slot not found.', 404);
        }
        return $slot;
    }

    private static function normalizeTime(string $value): string
    {
        if (preg_match('/^\d{2}:\d{2}$/', $value)) {
            return $value . ':00';
        }
        return $value;
    }

    public static function slotCreate(array $input): array
    {
        Validator::validateOrFail($input, [
            'label' => 'required|string|max:80',
            'start_time' => 'required|regex:/^\d{2}:\d{2}(:\d{2})?$/',
            'end_time' => 'required|regex:/^\d{2}:\d{2}(:\d{2})?$/',
            'max_appointments' => 'required|integer|min:1|max:200',
            'status' => 'in:active,inactive',
            'sort_order' => 'integer',
        ]);

        $start = self::normalizeTime((string) $input['start_time']);
        $end = self::normalizeTime((string) $input['end_time']);
        if ($start >= $end) {
            throw new HttpException('End time must be after start time.', 422, ['end_time' => 'End time must be after start time.']);
        }
        $exists = Database::fetchOne('SELECT id, deleted_at FROM time_slots WHERE label = ?', [$input['label']]);
        if ($exists !== null) {
            if ($exists['deleted_at'] === null) {
                throw new HttpException('A time slot with this label already exists.', 422, ['label' => 'Label must be unique.']);
            }
            // Restore the previously removed slot instead of inserting a duplicate label.
            $restoreId = (int) $exists['id'];
            Database::execute(
                'UPDATE time_slots SET label = ?, start_time = ?, end_time = ?, max_appointments = ?, status = ?, sort_order = ?, deleted_at = NULL, updated_at = NOW() WHERE id = ?',
                [
                    $input['label'],
                    $start,
                    $end,
                    (int) $input['max_appointments'],
                    $input['status'] ?? 'active',
                    (int) ($input['sort_order'] ?? 0),
                    $restoreId,
                ]
            );
            return self::slotFind($restoreId);
        }
        $id = Database::insert(
            'INSERT INTO time_slots (label, start_time, end_time, max_appointments, status, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $input['label'],
                $start,
                $end,
                (int) $input['max_appointments'],
                $input['status'] ?? 'active',
                (int) ($input['sort_order'] ?? 0),
            ]
        );
        return self::slotFind($id);
    }

    public static function slotUpdate(int $id, array $input): array
    {
        $slot = self::slotFind($id);
        Validator::validateOrFail(array_merge([
            'label' => $slot['label'],
            'start_time' => $slot['start_time'],
            'end_time' => $slot['end_time'],
            'max_appointments' => $slot['max_appointments'],
            'status' => $slot['status'],
            'sort_order' => $slot['sort_order'],
        ], $input), [
            'label' => 'required|string|max:80',
            'start_time' => 'required|regex:/^\d{2}:\d{2}(:\d{2})?$/',
            'end_time' => 'required|regex:/^\d{2}:\d{2}(:\d{2})?$/',
            'max_appointments' => 'required|integer|min:1|max:200',
            'status' => 'in:active,inactive',
            'sort_order' => 'integer',
        ]);
        $start = self::normalizeTime((string) ($input['start_time'] ?? $slot['start_time']));
        $end = self::normalizeTime((string) ($input['end_time'] ?? $slot['end_time']));
        if ($start >= $end) {
            throw new HttpException('End time must be after start time.', 422, ['end_time' => 'End time must be after start time.']);
        }
        $label = $input['label'] ?? $slot['label'];
        $exists = Database::fetchOne('SELECT id, deleted_at FROM time_slots WHERE label = ? AND id <> ?', [$label, $id]);
        if ($exists !== null) {
            if ($exists['deleted_at'] === null) {
                throw new HttpException('A time slot with this label already exists.', 422, ['label' => 'Label must be unique.']);
            }
            // Free the label from the removed slot so the unique label can be reused.
            Database::execute(
                'UPDATE time_slots SET label = ? WHERE id = ?',
                [mb_substr($label . ' (removed #' . (int) $exists['id'] . ')', 0, 80), (int) $exists['id']]
            );
        }
        Database::execute(
            'UPDATE time_slots SET label = ?, start_time = ?, end_time = ?, max_appointments = ?, status = ?, sort_order = ?, updated_at = NOW() WHERE id = ?',
            [
                $label,
                $start,
                $end,
                (int) ($input['max_appointments'] ?? $slot['max_appointments']),
                $input['status'] ?? $slot['status'],
                (int) ($input['sort_order'] ?? $slot['sort_order']),
                $id,
            ]
        );
        return self::slotFind($id);
    }

    public static function slotDelete(int $id): void
    {
        self::slotFind($id);
        $used = Database::fetchOne('SELECT COUNT(*) AS c FROM appointments WHERE time_slot_id = ? AND deleted_at IS NULL', [$id]);
        if ((int) ($used['c'] ?? 0) > 0) {
            throw new HttpException('This time slot is referenced by existing appointments and cannot be deleted. You can mark it inactive instead.', 409);
        }
        Database::execute("UPDATE time_slots SET deleted_at = NOW(), status = 'inactive', updated_at = NOW() WHERE id = ?", [$id]);
    }

    public static function slotAvailability(string $date): array
    {
        $date = trim($date);
        if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $date, $parts) || !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1])) {
            throw new HttpException('Please provide a valid date (YYYY-MM-DD).', 422, ['date' => 'Invalid date.']);
        }

        $blocked = Database::fetchOne('SELECT blocked_date, reason FROM collection_blocked_dates WHERE blocked_date = ? AND deleted_at IS NULL', [$date]);

        $dailyCapacity = max(1, (int) self::getValue('daily_capacity', '40'));
        $dayBooked = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM appointments WHERE appointment_date = ? AND status <> 'cancelled' AND deleted_at IS NULL",
            [$date]
        )['c'] ?? 0);

        $slots = Database::fetchAll(
            "SELECT id, label, start_time, end_time, max_appointments, sort_order
             FROM time_slots WHERE status = 'active' AND deleted_at IS NULL ORDER BY sort_order ASC, start_time ASC"
        );

        $booked = [];
        $rows = Database::fetchAll(
            "SELECT time_slot_id, COUNT(*) AS c FROM appointments
             WHERE appointment_date = ? AND status <> 'cancelled' AND deleted_at IS NULL
             GROUP BY time_slot_id",
            [$date]
        );
        foreach ($rows as $row) {
            $booked[(int) $row['time_slot_id']] = (int) $row['c'];
        }

        $isPast = $date < date('Y-m-d');
        $dayRemaining = max(0, $dailyCapacity - $dayBooked);
        $out = [];
        foreach ($slots as $slot) {
            $slotBooked = $booked[(int) $slot['id']] ?? 0;
            $remaining = max(0, (int) $slot['max_appointments'] - $slotBooked);
            $available = !$isPast && $blocked === null && $remaining > 0 && $dayRemaining > 0;
            $out[] = [
                'id' => (int) $slot['id'],
                'label' => $slot['label'],
                'start_time' => $slot['start_time'],
                'end_time' => $slot['end_time'],
                'max_appointments' => (int) $slot['max_appointments'],
                'booked' => $slotBooked,
                'remaining' => $remaining,
                'available' => $available,
            ];
        }

        return [
            'date' => $date,
            'is_past_date' => $isPast,
            'blocked' => $blocked !== null,
            'blocked_reason' => $blocked['reason'] ?? null,
            'daily_capacity' => $dailyCapacity,
            'daily_booked' => $dayBooked,
            'daily_remaining' => $dayRemaining,
            'slots' => $out,
        ];
    }

    // ------------------------------------------------------------------
    // Blocked dates / laboratory holidays
    // ------------------------------------------------------------------
    public static function isDateBlocked(string $date): bool
    {
        return Database::fetchOne('SELECT id FROM collection_blocked_dates WHERE blocked_date = ? AND deleted_at IS NULL', [$date]) !== null;
    }

    public static function blockedDates(): array
    {
        $rows = Database::fetchAll(
            'SELECT b.id, b.blocked_date, b.reason, b.created_at, u.name AS created_by_name
             FROM collection_blocked_dates b
             LEFT JOIN users u ON u.id = b.created_by_user_id
             WHERE b.deleted_at IS NULL
             ORDER BY b.blocked_date ASC'
        );
        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
        }
        return $rows;
    }

    public static function createBlockedDate(array $input, array $actor): array
    {
        Validator::validateOrFail($input, [
            'blocked_date' => 'required|date',
            'reason' => 'max:190',
        ]);
        $date = trim((string) $input['blocked_date']);
        if ($date < date('Y-m-d')) {
            throw new HttpException('Blocked dates cannot be in the past.', 422, ['blocked_date' => 'Choose today or a future date.']);
        }
        $reason = isset($input['reason']) && trim((string) $input['reason']) !== '' ? trim((string) $input['reason']) : null;
        $existing = Database::fetchOne('SELECT id, deleted_at FROM collection_blocked_dates WHERE blocked_date = ?', [$date]);
        if ($existing !== null) {
            if ($existing['deleted_at'] === null) {
                throw new HttpException('This date is already marked unavailable.', 422, ['blocked_date' => 'Date is already blocked.']);
            }
            // Restore the previously removed block so the unique date can be reused.
            $restoreId = (int) $existing['id'];
            Database::execute(
                'UPDATE collection_blocked_dates SET deleted_at = NULL, reason = ?, created_by_user_id = ?, created_at = NOW() WHERE id = ?',
                [$reason, (int) $actor['id'], $restoreId]
            );
            Audit::log((int) $actor['id'], 'blocked_date.created', 'collection_blocked_dates', $restoreId, ['blocked_date' => $date]);
            $row = Database::fetchOne('SELECT * FROM collection_blocked_dates WHERE id = ?', [$restoreId]);
            $row['id'] = (int) $row['id'];
            return $row;
        }
        $id = Database::insert(
            'INSERT INTO collection_blocked_dates (blocked_date, reason, created_by_user_id, created_at) VALUES (?, ?, ?, NOW())',
            [$date, $reason, (int) $actor['id']]
        );
        Audit::log((int) $actor['id'], 'blocked_date.created', 'collection_blocked_dates', $id, ['blocked_date' => $date]);
        $row = Database::fetchOne('SELECT * FROM collection_blocked_dates WHERE id = ?', [$id]);
        $row['id'] = (int) $row['id'];
        return $row;
    }

    public static function deleteBlockedDate(int $id, array $actor): void
    {
        $row = Database::fetchOne('SELECT * FROM collection_blocked_dates WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($row === null) {
            throw new HttpException('Blocked date not found.', 404);
        }
        Database::execute('UPDATE collection_blocked_dates SET deleted_at = NOW() WHERE id = ?', [$id]);
        Audit::log((int) $actor['id'], 'blocked_date.deleted', 'collection_blocked_dates', $id, ['blocked_date' => $row['blocked_date']]);
    }

    // ------------------------------------------------------------------
    // Contact messages
    // ------------------------------------------------------------------
    public static function createContactMessage(array $input): array
    {
        Validator::validateOrFail($input, [
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:190',
            'phone' => 'max:20',
            'subject' => 'required|string|max:150',
            'message' => 'required|string|min:10|max:3000',
        ]);

        $contact = [
            'name' => trim((string) $input['name']),
            'email' => strtolower(trim((string) $input['email'])),
            'phone' => isset($input['phone']) && $input['phone'] !== '' ? trim((string) $input['phone']) : null,
            'subject' => trim((string) $input['subject']),
            'message' => trim((string) $input['message']),
        ];

        $id = Database::insert(
            'INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $contact['name'],
                $contact['email'],
                $contact['phone'],
                $contact['subject'],
                $contact['message'],
                'new',
            ]
        );

        // Website enquiries also enter the CRM pipeline as new leads.
        CrmService::createLeadFromContact($contact, $id);

        return ['id' => $id, 'message' => 'Thank you for contacting us. Your message has been received.'];
    }

    public static function adminContactMessages(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['1=1'];
        $params = [];
        if (!empty($filters['status']) && in_array($filters['status'], ['new', 'read', 'resolved'], true)) {
            $where[] = 'status = ?';
            $params[] = $filters['status'];
        }
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like);
        }
        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne("SELECT COUNT(*) AS c FROM contact_messages WHERE {$whereSql}", $params)['c'] ?? 0);
        $items = Database::fetchAll(
            "SELECT * FROM contact_messages WHERE {$whereSql} ORDER BY id DESC LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        return ['items' => $items, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function updateContactMessageStatus(int $id, string $status, array $actor): array
    {
        if (!in_array($status, ['new', 'read', 'resolved'], true)) {
            throw new HttpException('Invalid message status.', 422, ['status' => 'Invalid status.']);
        }
        $row = Database::fetchOne('SELECT * FROM contact_messages WHERE id = ?', [$id]);
        if ($row === null) {
            throw new HttpException('Contact message not found.', 404);
        }
        Database::execute('UPDATE contact_messages SET status = ?, updated_at = NOW() WHERE id = ?', [$status, $id]);
        Audit::log((int) $actor['id'], 'contact.status_updated', 'contact_messages', $id, ['status' => $status]);
        return Database::fetchOne('SELECT * FROM contact_messages WHERE id = ?', [$id]);
    }

    // ------------------------------------------------------------------
    // FAQs
    // ------------------------------------------------------------------
    public static function adminFaqs(): array
    {
        return Database::fetchAll('SELECT * FROM faqs WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC');
    }

    public static function faqFind(int $id): array
    {
        $faq = Database::fetchOne('SELECT * FROM faqs WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($faq === null) {
            throw new HttpException('FAQ not found.', 404);
        }
        return $faq;
    }

    public static function faqCreate(array $input): array
    {
        Validator::validateOrFail($input, [
            'question' => 'required|string|max:255',
            'answer' => 'required|string|max:5000',
            'category' => 'max:100',
            'sort_order' => 'integer',
            'status' => 'in:active,inactive',
        ]);
        $id = Database::insert(
            'INSERT INTO faqs (question, answer, category, sort_order, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
            [
                trim((string) $input['question']),
                trim((string) $input['answer']),
                isset($input['category']) && $input['category'] !== '' ? trim((string) $input['category']) : null,
                (int) ($input['sort_order'] ?? 0),
                $input['status'] ?? 'active',
            ]
        );
        return self::faqFind($id);
    }

    public static function faqUpdate(int $id, array $input): array
    {
        $faq = self::faqFind($id);
        Validator::validateOrFail(array_merge([
            'question' => $faq['question'],
            'answer' => $faq['answer'],
            'category' => $faq['category'],
            'sort_order' => $faq['sort_order'],
            'status' => $faq['status'],
        ], $input), [
            'question' => 'required|string|max:255',
            'answer' => 'required|string|max:5000',
            'category' => 'max:100',
            'sort_order' => 'integer',
            'status' => 'in:active,inactive',
        ]);
        Database::execute(
            'UPDATE faqs SET question = ?, answer = ?, category = ?, sort_order = ?, status = ?, updated_at = NOW() WHERE id = ?',
            [
                $input['question'] ?? $faq['question'],
                $input['answer'] ?? $faq['answer'],
                array_key_exists('category', $input) ? ($input['category'] !== '' ? $input['category'] : null) : $faq['category'],
                (int) ($input['sort_order'] ?? $faq['sort_order']),
                $input['status'] ?? $faq['status'],
                $id,
            ]
        );
        return self::faqFind($id);
    }

    public static function faqDelete(int $id): void
    {
        self::faqFind($id);
        Database::execute("UPDATE faqs SET deleted_at = NOW(), status = 'inactive', updated_at = NOW() WHERE id = ?", [$id]);
    }

    // ------------------------------------------------------------------
    // Audit logs
    // ------------------------------------------------------------------
    public static function auditLogs(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['1=1'];
        $params = [];
        if (!empty($filters['action'])) {
            $where[] = 'al.action LIKE ?';
            $params[] = '%' . $filters['action'] . '%';
        }
        if (!empty($filters['entity_type'])) {
            $where[] = 'al.entity_type = ?';
            $params[] = (string) $filters['entity_type'];
        }
        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne("SELECT COUNT(*) AS c FROM audit_logs al WHERE {$whereSql}", $params)['c'] ?? 0);
        $items = Database::fetchAll(
            "SELECT al.id, al.user_id, u.name AS user_name, al.action, al.entity_type, al.entity_id,
                    al.ip_address, al.user_agent, al.metadata, al.created_at
             FROM audit_logs al
             LEFT JOIN users u ON u.id = al.user_id
             WHERE {$whereSql}
             ORDER BY al.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        foreach ($items as &$item) {
            $item['metadata'] = $item['metadata'] !== null ? json_decode((string) $item['metadata'], true) : null;
        }
        return ['items' => $items, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }
}
