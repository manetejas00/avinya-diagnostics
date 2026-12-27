<?php

declare(strict_types=1);

class CrmService
{
    private const LEAD_SELECT = '
        SELECT l.*, u.name AS assigned_to_name, r.label AS assigned_role_label, cu.name AS created_by_name,
               p.full_name AS patient_name, p.mobile AS patient_mobile,
               a.appointment_ref, a.appointment_date, a.status AS appointment_status,
               t.name AS test_name, pk.name AS package_name,
               (SELECT COUNT(*) FROM crm_activities ca WHERE ca.lead_id = l.id AND ca.deleted_at IS NULL AND ca.completed_at IS NULL) AS open_activity_count,
               (SELECT MAX(ca.created_at) FROM crm_activities ca WHERE ca.lead_id = l.id AND ca.deleted_at IS NULL) AS last_activity_at
        FROM crm_leads l
        LEFT JOIN users u ON u.id = l.assigned_to_user_id
        LEFT JOIN roles r ON r.id = u.role_id
        LEFT JOIN users cu ON cu.id = l.created_by_user_id
        LEFT JOIN patients p ON p.id = l.patient_id
        LEFT JOIN appointments a ON a.id = l.appointment_id
        LEFT JOIN tests t ON t.id = l.test_id
        LEFT JOIN test_packages pk ON pk.id = l.package_id';

    // ------------------------------------------------------------------
    // Meta
    // ------------------------------------------------------------------
    public static function meta(): array
    {
        $pairs = static function (array $map): array {
            $out = [];
            foreach ($map as $value => $label) {
                $out[] = ['value' => $value, 'label' => $label];
            }
            return $out;
        };

        $creatable = [];
        foreach (Constants::CRM_CREATABLE_ACTIVITY_TYPES as $type) {
            $creatable[$type] = Constants::CRM_ACTIVITY_TYPES[$type] ?? $type;
        }

        return [
            'lead_statuses' => $pairs(Constants::CRM_LEAD_STATUSES),
            'lead_sources' => $pairs(Constants::CRM_LEAD_SOURCES),
            'lead_priorities' => $pairs(Constants::CRM_LEAD_PRIORITIES),
            'activity_types' => $pairs(Constants::CRM_ACTIVITY_TYPES),
            'creatable_activity_types' => $pairs($creatable),
            'staff' => self::assignableStaff(),
        ];
    }

    private static function assignableStaff(): array
    {
        $roles = Constants::CRM_ASSIGNABLE_ROLES;
        $placeholders = implode(',', array_fill(0, count($roles), '?'));
        return Database::fetchAll(
            "SELECT u.id, u.name, u.email, r.name AS role_name, r.label AS role_label
             FROM users u JOIN roles r ON r.id = u.role_id
             WHERE u.deleted_at IS NULL AND u.status = 'active' AND r.name IN ({$placeholders})
             ORDER BY u.name ASC",
            $roles
        );
    }

    private static function assertAssignableStaff(?int $userId): void
    {
        if ($userId === null) {
            return;
        }
        $roles = Constants::CRM_ASSIGNABLE_ROLES;
        $placeholders = implode(',', array_fill(0, count($roles), '?'));
        $row = Database::fetchOne(
            "SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
             WHERE u.id = ? AND u.deleted_at IS NULL AND u.status = 'active' AND r.name IN ({$placeholders})",
            array_merge([$userId], $roles)
        );
        if ($row === null) {
            throw new HttpException('Selected staff member cannot be assigned CRM leads.', 422, ['assigned_to_user_id' => 'Select an active staff member.']);
        }
    }

    private static function staffName(int $userId): ?string
    {
        $row = Database::fetchOne('SELECT name FROM users WHERE id = ?', [$userId]);
        return $row['name'] ?? null;
    }

    // ------------------------------------------------------------------
    // Leads
    // ------------------------------------------------------------------
    private static function decorateLead(array $row): array
    {
        $row['id'] = (int) $row['id'];
        foreach (['assigned_to_user_id', 'test_id', 'package_id', 'patient_id', 'appointment_id', 'contact_message_id', 'created_by_user_id'] as $key) {
            $row[$key] = $row[$key] !== null ? (int) $row[$key] : null;
        }
        $row['estimated_value'] = $row['estimated_value'] !== null ? (float) $row['estimated_value'] : null;
        $row['open_activity_count'] = (int) ($row['open_activity_count'] ?? 0);
        $row['status_label'] = Constants::crmLeadStatusLabel((string) $row['status']);
        $row['source_label'] = Constants::crmLeadSourceLabel((string) $row['source']);
        $row['priority_label'] = Constants::crmPriorityLabel((string) $row['priority']);
        $row['appointment_status_label'] = isset($row['appointment_status']) ? Constants::appointmentStatusLabel((string) $row['appointment_status']) : null;
        $row['interest_label'] = $row['test_name'] ?: ($row['package_name'] ?: null);

        $status = (string) $row['status'];
        $next = $row['next_follow_up_at'] ?? null;
        $row['is_overdue'] = false;
        $row['follow_up_state'] = null;
        if ($next !== null && !in_array($status, ['converted', 'lost'], true)) {
            $ts = strtotime((string) $next);
            if ($ts !== false) {
                if ($ts < time()) {
                    $row['is_overdue'] = true;
                    $row['follow_up_state'] = 'overdue';
                } elseif (date('Y-m-d', $ts) === date('Y-m-d')) {
                    $row['follow_up_state'] = 'today';
                } else {
                    $row['follow_up_state'] = 'upcoming';
                }
            }
        }
        return $row;
    }

    private static function findLeadRow(int $id): array
    {
        $row = Database::fetchOne(self::LEAD_SELECT . ' WHERE l.id = ? AND l.deleted_at IS NULL', [$id]);
        if ($row === null) {
            throw new HttpException('Lead not found.', 404);
        }
        return self::decorateLead($row);
    }

    private static function findRawLead(int $id, bool $forUpdate = false): array
    {
        $lock = $forUpdate ? ' FOR UPDATE' : '';
        $row = Database::fetchOne('SELECT * FROM crm_leads WHERE id = ? AND deleted_at IS NULL' . $lock, [$id]);
        if ($row === null) {
            throw new HttpException('Lead not found.', 404);
        }
        return $row;
    }

    public static function listLeads(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['l.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(l.full_name LIKE ? OR l.mobile LIKE ? OR l.email LIKE ? OR l.lead_ref LIKE ? OR l.interest_notes LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like, $like);
        }
        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::CRM_LEAD_STATUSES)) {
            $where[] = 'l.status = ?';
            $params[] = (string) $filters['status'];
        }
        if (!empty($filters['source']) && array_key_exists((string) $filters['source'], Constants::CRM_LEAD_SOURCES)) {
            $where[] = 'l.source = ?';
            $params[] = (string) $filters['source'];
        }
        if (!empty($filters['priority']) && array_key_exists((string) $filters['priority'], Constants::CRM_LEAD_PRIORITIES)) {
            $where[] = 'l.priority = ?';
            $params[] = (string) $filters['priority'];
        }
        if (!empty($filters['assigned_to']) && ctype_digit((string) $filters['assigned_to'])) {
            $where[] = 'l.assigned_to_user_id = ?';
            $params[] = (int) $filters['assigned_to'];
        }
        if (($filters['due'] ?? '') === 'overdue') {
            $where[] = "l.next_follow_up_at IS NOT NULL AND l.next_follow_up_at < NOW() AND l.status NOT IN ('converted','lost')";
        } elseif (($filters['due'] ?? '') === 'today') {
            $where[] = "l.next_follow_up_at IS NOT NULL AND DATE(l.next_follow_up_at) = CURDATE() AND l.status NOT IN ('converted','lost')";
        } elseif (($filters['due'] ?? '') === 'upcoming') {
            $where[] = "l.next_follow_up_at IS NOT NULL AND l.next_follow_up_at >= NOW() AND l.status NOT IN ('converted','lost')";
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne("SELECT COUNT(*) AS c FROM crm_leads l WHERE {$whereSql}", $params)['c'] ?? 0);

        $rows = Database::fetchAll(
            self::LEAD_SELECT . " WHERE {$whereSql} ORDER BY l.updated_at DESC, l.id DESC LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        $items = array_map(static fn (array $row) => self::decorateLead($row), $rows);
        return ['items' => $items, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    private static function decorateActivity(array $row): array
    {
        $row['id'] = (int) $row['id'];
        $row['lead_id'] = (int) $row['lead_id'];
        foreach (['assigned_to_user_id', 'created_by_user_id'] as $key) {
            $row[$key] = $row[$key] !== null ? (int) $row[$key] : null;
        }
        $row['type_label'] = Constants::crmActivityTypeLabel((string) $row['type']);
        $row['is_overdue'] = false;
        $row['is_due_today'] = false;
        if (!empty($row['completed_at'])) {
            $row['state'] = 'completed';
            $row['state_label'] = 'Completed';
        } elseif (!empty($row['due_at'])) {
            $ts = strtotime((string) $row['due_at']);
            if ($ts !== false && $ts < time()) {
                $row['state'] = 'overdue';
                $row['state_label'] = 'Overdue';
                $row['is_overdue'] = true;
            } elseif ($ts !== false && date('Y-m-d', $ts) === date('Y-m-d')) {
                $row['state'] = 'due_today';
                $row['state_label'] = 'Due today';
                $row['is_due_today'] = true;
            } else {
                $row['state'] = 'open';
                $row['state_label'] = 'Open';
            }
        } else {
            $row['state'] = 'open';
            $row['state_label'] = 'Open';
        }
        if (isset($row['lead_status'])) {
            $row['lead_status_label'] = Constants::crmLeadStatusLabel((string) $row['lead_status']);
        }
        return $row;
    }

    public static function leadDetail(int $id): array
    {
        $lead = self::findLeadRow($id);

        $activities = Database::fetchAll(
            'SELECT a.*, u.name AS assigned_to_name, cu.name AS created_by_name
             FROM crm_activities a
             LEFT JOIN users u ON u.id = a.assigned_to_user_id
             LEFT JOIN users cu ON cu.id = a.created_by_user_id
             WHERE a.lead_id = ? AND a.deleted_at IS NULL
             ORDER BY (a.completed_at IS NULL) DESC,
                      CASE WHEN a.completed_at IS NULL THEN COALESCE(a.due_at, a.created_at) END ASC,
                      a.completed_at DESC, a.id DESC',
            [$id]
        );
        $activities = array_map(static fn (array $a) => self::decorateActivity($a), $activities);

        $counts = ['open' => 0, 'overdue' => 0, 'due_today' => 0, 'completed' => 0];
        foreach ($activities as $activity) {
            $counts[$activity['state']] = ($counts[$activity['state']] ?? 0) + 1;
        }
        $lead['activities'] = $activities;
        $lead['activity_counts'] = $counts;

        $lead['patient'] = null;
        if (!empty($lead['patient_id'])) {
            $lead['patient'] = Database::fetchOne(
                'SELECT id, full_name, mobile, email, city, created_at FROM patients WHERE id = ? AND deleted_at IS NULL',
                [(int) $lead['patient_id']]
            );
        }

        $lead['appointment'] = null;
        if (!empty($lead['appointment_id'])) {
            $appt = Database::fetchOne(
                'SELECT a.id, a.appointment_ref, a.appointment_date, a.status, ts.label AS time_slot_label
                 FROM appointments a JOIN time_slots ts ON ts.id = a.time_slot_id
                 WHERE a.id = ?',
                [(int) $lead['appointment_id']]
            );
            if ($appt !== null) {
                $appt['status_label'] = Constants::appointmentStatusLabel((string) $appt['status']);
                $lead['appointment'] = $appt;
            }
        }

        $lead['contact_message'] = null;
        if (!empty($lead['contact_message_id'])) {
            $lead['contact_message'] = Database::fetchOne(
                'SELECT id, name, email, phone, subject, message, status, created_at FROM contact_messages WHERE id = ?',
                [(int) $lead['contact_message_id']]
            );
        }

        return $lead;
    }

    private static function normalizeLeadInput(array $input): array
    {
        foreach (['email', 'city', 'interest_notes', 'lost_reason'] as $key) {
            if (isset($input[$key]) && trim((string) $input[$key]) === '') {
                $input[$key] = null;
            }
        }
        foreach (['test_id', 'package_id', 'assigned_to_user_id'] as $key) {
            if (array_key_exists($key, $input) && ($input[$key] === '' || $input[$key] === null)) {
                $input[$key] = null;
            }
        }
        if (array_key_exists('estimated_value', $input) && ($input['estimated_value'] === '' || $input['estimated_value'] === null)) {
            $input['estimated_value'] = null;
        }
        if (isset($input['mobile'])) {
            $input['mobile'] = trim((string) $input['mobile']);
        }
        if (isset($input['email'])) {
            $input['email'] = strtolower(trim((string) $input['email']));
        }
        return $input;
    }

    private static function validateLeadInput(array $input): void
    {
        $statuses = implode(',', array_keys(Constants::CRM_LEAD_STATUSES));
        $sources = implode(',', array_keys(Constants::CRM_LEAD_SOURCES));
        $priorities = implode(',', array_keys(Constants::CRM_LEAD_PRIORITIES));

        Validator::validateOrFail($input, [
            'full_name' => 'required|string|max:150',
            'mobile' => 'regex:/^[0-9+\-\s]{0,20}$/',
            'email' => 'email|max:190',
            'city' => 'max:100',
            'source' => 'required|in:' . $sources,
            'status' => 'required|in:' . $statuses,
            'priority' => 'required|in:' . $priorities,
            'estimated_value' => 'numeric',
            'test_id' => 'integer',
            'package_id' => 'integer',
            'assigned_to_user_id' => 'integer',
            'interest_notes' => 'max:5000',
            'lost_reason' => 'max:255',
        ]);

        if ((string) ($input['mobile'] ?? '') === '' && (string) ($input['email'] ?? '') === '') {
            throw new HttpException('Provide a mobile number or email address for the lead.', 422, ['mobile' => 'Enter a mobile number or email address.']);
        }
        if (isset($input['estimated_value']) && $input['estimated_value'] !== null && $input['estimated_value'] !== '') {
            $value = (float) $input['estimated_value'];
            if ($value < 0 || $value > 10000000) {
                throw new HttpException('Estimated value must be between 0 and 10,000,000.', 422, ['estimated_value' => 'Enter a valid estimated value.']);
            }
        }
        if (!empty($input['test_id'])) {
            $test = Database::fetchOne('SELECT id FROM tests WHERE id = ? AND deleted_at IS NULL', [(int) $input['test_id']]);
            if ($test === null) {
                throw new HttpException('Selected test was not found.', 422, ['test_id' => 'Test not found.']);
            }
        }
        if (!empty($input['package_id'])) {
            $package = Database::fetchOne(
                "SELECT id FROM test_packages WHERE id = ? AND status = 'active'
                 AND price IS NOT NULL AND report_turnaround_hours IS NOT NULL AND deleted_at IS NULL",
                [(int) $input['package_id']]
            );
            if ($package === null) {
                throw new HttpException('Selected package was not found.', 422, ['package_id' => 'Package not found.']);
            }
        }
        if (!empty($input['assigned_to_user_id'])) {
            self::assertAssignableStaff((int) $input['assigned_to_user_id']);
        }
    }

    private static function generateLeadRef(): string
    {
        $year = (int) date('Y');
        $row = Database::fetchOne('SELECT last_number FROM crm_lead_sequences WHERE year = ? FOR UPDATE', [$year]);
        if ($row === null) {
            Database::execute('INSERT INTO crm_lead_sequences (year, last_number) VALUES (?, 1)', [$year]);
            $number = 1;
        } else {
            $number = (int) $row['last_number'] + 1;
            Database::execute('UPDATE crm_lead_sequences SET last_number = ? WHERE year = ?', [$number, $year]);
        }
        return sprintf('LEAD-%d-%06d', $year, $number);
    }

    public static function createLead(array $input, array $actor): array
    {
        $input = self::normalizeLeadInput($input);
        $input['status'] = $input['status'] ?? 'new';
        $input['source'] = $input['source'] ?? 'other';
        $input['priority'] = $input['priority'] ?? 'medium';
        $input['mobile'] = $input['mobile'] ?? '';
        if ($input['status'] === 'converted') {
            throw new HttpException('Use the "Convert to patient" action to mark a lead as converted.', 422, ['status' => 'Cannot create a converted lead directly.']);
        }
        self::validateLeadInput($input);

        $leadId = Database::transaction(function () use ($input, $actor): int {
            $now = date('Y-m-d H:i:s');
            $ref = self::generateLeadRef();
            $id = Database::insert(
                'INSERT INTO crm_leads (
                    lead_ref, full_name, mobile, email, city, source, status, priority, test_id, package_id,
                    interest_notes, estimated_value, assigned_to_user_id, lost_reason, created_by_user_id, created_at, updated_at
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $ref,
                    trim((string) $input['full_name']),
                    (string) $input['mobile'],
                    $input['email'] ?? null,
                    $input['city'] ?? null,
                    (string) $input['source'],
                    (string) $input['status'],
                    (string) $input['priority'],
                    !empty($input['test_id']) ? (int) $input['test_id'] : null,
                    !empty($input['package_id']) ? (int) $input['package_id'] : null,
                    $input['interest_notes'] ?? null,
                    $input['estimated_value'] !== null && $input['estimated_value'] !== '' ? round((float) $input['estimated_value'], 2) : null,
                    !empty($input['assigned_to_user_id']) ? (int) $input['assigned_to_user_id'] : null,
                    ($input['status'] === 'lost' && !empty($input['lost_reason'])) ? (string) $input['lost_reason'] : null,
                    (int) $actor['id'],
                    $now,
                    $now,
                ]
            );

            $note = trim((string) ($input['note'] ?? ''));
            if ($note !== '') {
                Database::execute(
                    'INSERT INTO crm_activities (lead_id, type, subject, notes, completed_at, assigned_to_user_id, created_by_user_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [
                        $id,
                        'note',
                        'Lead created',
                        $note,
                        $now,
                        !empty($input['assigned_to_user_id']) ? (int) $input['assigned_to_user_id'] : (int) $actor['id'],
                        (int) $actor['id'],
                        $now,
                        $now,
                    ]
                );
            }

            Audit::log((int) $actor['id'], 'crm.lead_created', 'crm_leads', $id, ['lead_ref' => $ref, 'source' => $input['source']]);
            return $id;
        });

        return self::leadDetail($leadId);
    }

    public static function updateLead(int $id, array $input, array $actor): array
    {
        Database::transaction(function () use ($id, $input, $actor): void {
            $lead = self::findRawLead($id, true);
            $now = date('Y-m-d H:i:s');

            $merged = [
                'full_name' => array_key_exists('full_name', $input) ? $input['full_name'] : $lead['full_name'],
                'mobile' => array_key_exists('mobile', $input) ? $input['mobile'] : $lead['mobile'],
                'email' => array_key_exists('email', $input) ? $input['email'] : $lead['email'],
                'city' => array_key_exists('city', $input) ? $input['city'] : $lead['city'],
                'source' => array_key_exists('source', $input) ? $input['source'] : $lead['source'],
                'status' => array_key_exists('status', $input) ? $input['status'] : $lead['status'],
                'priority' => array_key_exists('priority', $input) ? $input['priority'] : $lead['priority'],
                'test_id' => array_key_exists('test_id', $input) ? $input['test_id'] : $lead['test_id'],
                'package_id' => array_key_exists('package_id', $input) ? $input['package_id'] : $lead['package_id'],
                'interest_notes' => array_key_exists('interest_notes', $input) ? $input['interest_notes'] : $lead['interest_notes'],
                'estimated_value' => array_key_exists('estimated_value', $input) ? $input['estimated_value'] : $lead['estimated_value'],
                'assigned_to_user_id' => array_key_exists('assigned_to_user_id', $input) ? $input['assigned_to_user_id'] : $lead['assigned_to_user_id'],
                'lost_reason' => array_key_exists('lost_reason', $input) ? $input['lost_reason'] : $lead['lost_reason'],
            ];
            $merged = self::normalizeLeadInput($merged);
            if (($merged['mobile'] ?? '') === '') {
                $merged['mobile'] = '';
            }
            if ($merged['status'] === 'converted' && $lead['status'] !== 'converted') {
                throw new HttpException('Use the "Convert to patient" action to mark this lead as converted.', 422, ['status' => 'Use the convert action.']);
            }
            self::validateLeadInput($merged);

            $oldStatus = (string) $lead['status'];
            $newStatus = (string) $merged['status'];
            $oldAssigned = $lead['assigned_to_user_id'] !== null ? (int) $lead['assigned_to_user_id'] : null;
            $newAssigned = !empty($merged['assigned_to_user_id']) ? (int) $merged['assigned_to_user_id'] : null;

            $lostReason = $newStatus === 'lost' ? ($merged['lost_reason'] ?? null) : null;
            if ($newStatus !== 'lost' && $oldStatus === 'lost') {
                $lostReason = null;
            }

            Database::execute(
                'UPDATE crm_leads SET full_name = ?, mobile = ?, email = ?, city = ?, source = ?, status = ?, priority = ?,
                    test_id = ?, package_id = ?, interest_notes = ?, estimated_value = ?, assigned_to_user_id = ?, lost_reason = ?, updated_at = ?
                 WHERE id = ?',
                [
                    trim((string) $merged['full_name']),
                    (string) $merged['mobile'],
                    $merged['email'] ?? null,
                    $merged['city'] ?? null,
                    (string) $merged['source'],
                    $newStatus,
                    (string) $merged['priority'],
                    !empty($merged['test_id']) ? (int) $merged['test_id'] : null,
                    !empty($merged['package_id']) ? (int) $merged['package_id'] : null,
                    $merged['interest_notes'] ?? null,
                    $merged['estimated_value'] !== null && $merged['estimated_value'] !== '' ? round((float) $merged['estimated_value'], 2) : null,
                    $newAssigned,
                    $lostReason,
                    $now,
                    $id,
                ]
            );

            $note = isset($input['note']) ? trim((string) $input['note']) : '';

            if ($oldStatus !== $newStatus) {
                Database::execute(
                    'INSERT INTO crm_activities (lead_id, type, subject, notes, completed_at, assigned_to_user_id, created_by_user_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [
                        $id,
                        'status_change',
                        'Status changed: ' . Constants::crmLeadStatusLabel($oldStatus) . ' → ' . Constants::crmLeadStatusLabel($newStatus),
                        $note !== '' ? $note : null,
                        $now,
                        $newAssigned ?? (int) $actor['id'],
                        (int) $actor['id'],
                        $now,
                        $now,
                    ]
                );
            }

            if ($oldAssigned !== $newAssigned) {
                $subject = $newAssigned !== null
                    ? 'Lead assigned to ' . (self::staffName($newAssigned) ?? ('user #' . $newAssigned))
                    : 'Lead unassigned';
                Database::execute(
                    'INSERT INTO crm_activities (lead_id, type, subject, notes, completed_at, assigned_to_user_id, created_by_user_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$id, 'note', $subject, $note !== '' ? $note : null, $now, $newAssigned, (int) $actor['id'], $now, $now]
                );
            }

            Audit::log((int) $actor['id'], 'crm.lead_updated', 'crm_leads', $id, [
                'status_from' => $oldStatus,
                'status_to' => $newStatus,
                'assigned_to' => $newAssigned,
            ]);
        });

        return self::leadDetail($id);
    }

    public static function deleteLead(int $id, array $actor): void
    {
        Database::transaction(function () use ($id, $actor): void {
            $lead = self::findRawLead($id, true);
            Database::execute('UPDATE crm_leads SET deleted_at = NOW(), updated_at = NOW() WHERE id = ?', [$id]);
            Audit::log((int) $actor['id'], 'crm.lead_deleted', 'crm_leads', $id, ['lead_ref' => $lead['lead_ref']]);
        });
    }

    public static function convertLead(int $id, array $actor): array
    {
        Database::transaction(function () use ($id, $actor): void {
            $lead = self::findRawLead($id, true);
            $now = date('Y-m-d H:i:s');

            $patientId = $lead['patient_id'] !== null ? (int) $lead['patient_id'] : null;
            $existing = $patientId !== null
                ? Database::fetchOne('SELECT id FROM patients WHERE id = ? AND deleted_at IS NULL', [$patientId])
                : null;

            if ($existing === null) {
                $mobile = trim((string) $lead['mobile']);
                if ($mobile === '' || !preg_match('/^[0-9+\-\s]{7,20}$/', $mobile)) {
                    throw new HttpException('Add a valid mobile number to the lead before converting it to a patient.', 422, ['mobile' => 'Mobile number is required for conversion.']);
                }

                $byMobile = Database::fetchOne(
                    'SELECT id FROM patients WHERE mobile = ? AND deleted_at IS NULL ORDER BY id ASC LIMIT 1',
                    [$mobile]
                );
                if ($byMobile !== null) {
                    $patientId = (int) $byMobile['id'];
                } else {
                    $patientId = PatientService::create([
                        'full_name' => $lead['full_name'],
                        'mobile' => $mobile,
                        'email' => $lead['email'] ?? null,
                        'city' => $lead['city'] ?? null,
                    ]);
                }
            }

            $statusChanged = $lead['status'] !== 'converted';
            Database::execute(
                "UPDATE crm_leads SET status = 'converted', patient_id = ?, converted_at = COALESCE(converted_at, ?), updated_at = ? WHERE id = ?",
                [$patientId, $now, $now, $id]
            );

            if ($statusChanged) {
                Database::execute(
                    'INSERT INTO crm_activities (lead_id, type, subject, notes, completed_at, assigned_to_user_id, created_by_user_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [
                        $id,
                        'status_change',
                        'Converted to patient #' . $patientId,
                        'Lead converted to patient record.',
                        $now,
                        $lead['assigned_to_user_id'] !== null ? (int) $lead['assigned_to_user_id'] : (int) $actor['id'],
                        (int) $actor['id'],
                        $now,
                        $now,
                    ]
                );
            }

            self::recomputeNextFollowUp($id);
            Audit::log((int) $actor['id'], 'crm.lead_converted', 'crm_leads', $id, ['patient_id' => $patientId]);
        });

        return self::leadDetail($id);
    }

    public static function linkAppointment(int $leadId, int $patientId, int $appointmentId, string $appointmentRef, array $actor): void
    {
        $lead = Database::fetchOne('SELECT * FROM crm_leads WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$leadId]);
        if ($lead === null) {
            throw new HttpException('The selected CRM lead was not found.', 422, ['lead_id' => 'Lead not found.']);
        }
        if ($lead['patient_id'] !== null && (int) $lead['patient_id'] !== $patientId) {
            throw new HttpException('This lead is linked to a different patient. Select the matching patient or update the lead first.', 422, ['lead_id' => 'Lead and patient do not match.']);
        }

        $now = date('Y-m-d H:i:s');
        $newStatus = in_array($lead['status'], ['converted', 'appointment_booked'], true) ? $lead['status'] : 'appointment_booked';
        Database::execute(
            'UPDATE crm_leads SET appointment_id = ?, patient_id = COALESCE(patient_id, ?), status = ?, updated_at = ? WHERE id = ?',
            [$appointmentId, $patientId, $newStatus, $now, $leadId]
        );
        Database::execute(
            'INSERT INTO crm_activities (lead_id, type, subject, notes, completed_at, assigned_to_user_id, created_by_user_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $leadId,
                $newStatus !== $lead['status'] ? 'status_change' : 'note',
                'Appointment booked: ' . $appointmentRef,
                'Lead linked to appointment ' . $appointmentRef . '.',
                $now,
                $lead['assigned_to_user_id'] !== null ? (int) $lead['assigned_to_user_id'] : (int) $actor['id'],
                (int) $actor['id'],
                $now,
                $now,
            ]
        );
        Audit::log((int) $actor['id'], 'crm.lead_appointment_linked', 'crm_leads', $leadId, [
            'appointment_id' => $appointmentId,
            'appointment_ref' => $appointmentRef,
            'patient_id' => $patientId,
        ]);
    }

    // ------------------------------------------------------------------
    // Activities / follow-ups
    // ------------------------------------------------------------------
    public static function listActivities(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['l.deleted_at IS NULL', 'a.deleted_at IS NULL'];
        $params = [];

        $view = (string) ($filters['view'] ?? 'open');
        if ($view === 'open' || $view === '') {
            $where[] = 'a.completed_at IS NULL';
        } elseif ($view === 'completed') {
            $where[] = 'a.completed_at IS NOT NULL';
        } elseif ($view === 'overdue') {
            $where[] = 'a.completed_at IS NULL AND a.due_at IS NOT NULL AND a.due_at < NOW()';
        } elseif ($view === 'today') {
            $where[] = 'a.completed_at IS NULL AND a.due_at IS NOT NULL AND DATE(a.due_at) = CURDATE()';
        } elseif ($view === 'upcoming') {
            $where[] = 'a.completed_at IS NULL AND a.due_at IS NOT NULL AND a.due_at >= NOW()';
        }

        if (!empty($filters['type']) && array_key_exists((string) $filters['type'], Constants::CRM_ACTIVITY_TYPES)) {
            $where[] = 'a.type = ?';
            $params[] = (string) $filters['type'];
        }
        if (!empty($filters['lead_id']) && ctype_digit((string) $filters['lead_id'])) {
            $where[] = 'a.lead_id = ?';
            $params[] = (int) $filters['lead_id'];
        }
        if (!empty($filters['assigned_to']) && ctype_digit((string) $filters['assigned_to'])) {
            $where[] = 'a.assigned_to_user_id = ?';
            $params[] = (int) $filters['assigned_to'];
        }
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(a.subject LIKE ? OR a.notes LIKE ? OR l.lead_ref LIKE ? OR l.full_name LIKE ? OR l.mobile LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like, $like);
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM crm_activities a JOIN crm_leads l ON l.id = a.lead_id WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        if ($view === 'completed') {
            $order = 'a.completed_at DESC, a.id DESC';
        } else {
            $order = 'a.completed_at IS NULL DESC, (a.due_at IS NULL) ASC, a.due_at ASC, a.created_at DESC, a.id DESC';
        }

        $rows = Database::fetchAll(
            "SELECT a.*, l.lead_ref, l.full_name AS lead_name, l.mobile AS lead_mobile, l.status AS lead_status,
                    u.name AS assigned_to_name, cu.name AS created_by_name
             FROM crm_activities a
             JOIN crm_leads l ON l.id = a.lead_id
             LEFT JOIN users u ON u.id = a.assigned_to_user_id
             LEFT JOIN users cu ON cu.id = a.created_by_user_id
             WHERE {$whereSql}
             ORDER BY {$order}
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        $items = array_map(static fn (array $row) => self::decorateActivity($row), $rows);
        return ['items' => $items, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    private static function activityDetail(int $id): array
    {
        $row = Database::fetchOne(
            'SELECT a.*, l.lead_ref, l.full_name AS lead_name, l.mobile AS lead_mobile, l.status AS lead_status,
                    u.name AS assigned_to_name, cu.name AS created_by_name
             FROM crm_activities a
             JOIN crm_leads l ON l.id = a.lead_id AND l.deleted_at IS NULL
             LEFT JOIN users u ON u.id = a.assigned_to_user_id
             LEFT JOIN users cu ON cu.id = a.created_by_user_id
             WHERE a.id = ? AND a.deleted_at IS NULL',
            [$id]
        );
        if ($row === null) {
            throw new HttpException('Activity not found.', 404);
        }
        return self::decorateActivity($row);
    }

    private static function parseDateTimeValue($value, string $field, bool $required = false): ?string
    {
        $raw = trim((string) ($value ?? ''));
        if ($raw === '') {
            if ($required) {
                throw new HttpException('A due date and time is required.', 422, [$field => 'Enter a due date and time.']);
            }
            return null;
        }
        $raw = str_replace('T', ' ', $raw);
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $raw)) {
            $raw .= ' 09:00:00';
        } elseif (preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/', $raw)) {
            $raw .= ':00';
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $raw)) {
            throw new HttpException('Enter a valid due date and time.', 422, [$field => 'Invalid date/time format.']);
        }
        $ts = strtotime($raw);
        if ($ts === false) {
            throw new HttpException('Enter a valid due date and time.', 422, [$field => 'Invalid date/time value.']);
        }
        return date('Y-m-d H:i:s', $ts);
    }

    public static function createActivity(int $leadId, array $input, array $actor): array
    {
        $creatable = implode(',', Constants::CRM_CREATABLE_ACTIVITY_TYPES);
        Validator::validateOrFail($input, [
            'type' => 'required|in:' . $creatable,
            'subject' => 'required|string|max:200',
            'notes' => 'max:5000',
            'outcome' => 'max:200',
            'assigned_to_user_id' => 'integer',
            'completed' => 'boolean',
        ]);

        $type = (string) $input['type'];
        $subject = trim((string) $input['subject']);
        $notes = trim((string) ($input['notes'] ?? ''));
        $outcome = trim((string) ($input['outcome'] ?? ''));
        $completed = filter_var($input['completed'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $dueAt = self::parseDateTimeValue($input['due_at'] ?? null, 'due_at', false);

        if (!$completed && $dueAt === null) {
            throw new HttpException('Choose a due date and time for an open follow-up or task.', 422, ['due_at' => 'Due date and time is required.']);
        }
        $assignedTo = !empty($input['assigned_to_user_id']) ? (int) $input['assigned_to_user_id'] : null;
        self::assertAssignableStaff($assignedTo);

        Database::transaction(function () use ($leadId, $type, $subject, $notes, $outcome, $completed, $dueAt, $assignedTo, $actor): void {
            $lead = self::findRawLead($leadId, true);
            $now = date('Y-m-d H:i:s');
            $effectiveAssigned = $assignedTo ?? ($lead['assigned_to_user_id'] !== null ? (int) $lead['assigned_to_user_id'] : (int) $actor['id']);

            Database::execute(
                'INSERT INTO crm_activities (lead_id, type, subject, notes, due_at, completed_at, outcome, assigned_to_user_id, created_by_user_id, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $leadId,
                    $type,
                    $subject,
                    $notes !== '' ? $notes : null,
                    $dueAt,
                    $completed ? $now : null,
                    $completed && $outcome !== '' ? $outcome : null,
                    $effectiveAssigned,
                    (int) $actor['id'],
                    $now,
                    $now,
                ]
            );

            if ($completed && in_array($type, ['call', 'email', 'sms', 'meeting'], true)) {
                Database::execute('UPDATE crm_leads SET last_contacted_at = ?, updated_at = ? WHERE id = ?', [$now, $now, $leadId]);
            }
            self::recomputeNextFollowUp($leadId);
            Audit::log((int) $actor['id'], 'crm.activity_created', 'crm_leads', $leadId, ['type' => $type, 'subject' => $subject, 'completed' => $completed]);
        });

        return self::leadDetail($leadId);
    }

    public static function completeActivity(int $id, array $input, array $actor): array
    {
        Validator::validateOrFail($input, [
            'outcome' => 'max:200',
            'notes' => 'max:5000',
        ]);

        Database::transaction(function () use ($id, $input, $actor): void {
            $activity = Database::fetchOne(
                'SELECT a.*, l.deleted_at AS lead_deleted_at FROM crm_activities a
                 JOIN crm_leads l ON l.id = a.lead_id
                 WHERE a.id = ? AND a.deleted_at IS NULL FOR UPDATE',
                [$id]
            );
            if ($activity === null || $activity['lead_deleted_at'] !== null) {
                throw new HttpException('Activity not found.', 404);
            }
            if ($activity['completed_at'] !== null) {
                throw new HttpException('This activity is already completed.', 422);
            }

            $now = date('Y-m-d H:i:s');
            $outcome = trim((string) ($input['outcome'] ?? ''));
            $extraNotes = trim((string) ($input['notes'] ?? ''));
            $notes = $activity['notes'] ?? null;
            if ($extraNotes !== '') {
                $notes = $notes !== null && $notes !== '' ? ($notes . "\n" . $extraNotes) : $extraNotes;
            }

            Database::execute(
                'UPDATE crm_activities SET completed_at = ?, outcome = ?, notes = ?, updated_at = ? WHERE id = ?',
                [$now, $outcome !== '' ? $outcome : $activity['outcome'], $notes, $now, $id]
            );

            if (in_array($activity['type'], ['call', 'email', 'sms', 'meeting'], true)) {
                Database::execute('UPDATE crm_leads SET last_contacted_at = ?, updated_at = ? WHERE id = ?', [$now, $now, (int) $activity['lead_id']]);
            }
            self::recomputeNextFollowUp((int) $activity['lead_id']);
            Audit::log((int) $actor['id'], 'crm.activity_completed', 'crm_leads', (int) $activity['lead_id'], ['activity_id' => $id]);
        });

        return self::activityDetail($id);
    }

    public static function deleteActivity(int $id, array $actor): void
    {
        Database::transaction(function () use ($id, $actor): void {
            $activity = Database::fetchOne('SELECT * FROM crm_activities WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$id]);
            if ($activity === null) {
                throw new HttpException('Activity not found.', 404);
            }
            Database::execute('UPDATE crm_activities SET deleted_at = NOW(), updated_at = NOW() WHERE id = ?', [$id]);
            self::recomputeNextFollowUp((int) $activity['lead_id']);
            Audit::log((int) $actor['id'], 'crm.activity_deleted', 'crm_leads', (int) $activity['lead_id'], ['activity_id' => $id]);
        });
    }

    private static function recomputeNextFollowUp(int $leadId): void
    {
        $row = Database::fetchOne(
            'SELECT MIN(due_at) AS next_due FROM crm_activities WHERE lead_id = ? AND deleted_at IS NULL AND completed_at IS NULL AND due_at IS NOT NULL',
            [$leadId]
        );
        $next = $row['next_due'] ?? null;
        Database::execute(
            'UPDATE crm_leads SET next_follow_up_at = ?, updated_at = NOW() WHERE id = ?',
            [$next, $leadId]
        );
    }

    // ------------------------------------------------------------------
    // Public contact form → CRM lead
    // ------------------------------------------------------------------
    public static function createLeadFromContact(array $contact, int $messageId): ?int
    {
        try {
            return Database::transaction(function () use ($contact, $messageId): int {
                $now = date('Y-m-d H:i:s');
                $ref = self::generateLeadRef();
                $name = trim((string) ($contact['name'] ?? 'Website Visitor'));
                if ($name === '') {
                    $name = 'Website Visitor';
                }
                $mobile = trim((string) ($contact['phone'] ?? ''));
                $email = isset($contact['email']) ? strtolower(trim((string) $contact['email'])) : null;
                $subject = trim((string) ($contact['subject'] ?? 'Website enquiry'));
                $message = trim((string) ($contact['message'] ?? ''));
                $interest = mb_substr('Website enquiry: ' . $subject . ($message !== '' ? ' — ' . $message : ''), 0, 5000);

                $leadId = Database::insert(
                    "INSERT INTO crm_leads (lead_ref, full_name, mobile, email, source, status, priority, interest_notes, contact_message_id, created_by_user_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, 'website', 'new', 'medium', ?, ?, NULL, ?, ?)",
                    [$ref, $name, $mobile, $email ?: null, $interest, $messageId, $now, $now]
                );
                Database::execute(
                    'INSERT INTO crm_activities (lead_id, type, subject, notes, completed_at, created_by_user_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, NULL, ?, ?)',
                    [$leadId, 'note', 'Website enquiry received', mb_substr($subject . ($message !== '' ? "\n" . $message : ''), 0, 5000), $now, $now, $now]
                );
                return $leadId;
            });
        } catch (Throwable $e) {
            Logger::error('CRM lead creation from contact failed', ['message' => $e->getMessage(), 'contact_message_id' => $messageId]);
            return null;
        }
    }

    // ------------------------------------------------------------------
    // Dashboard summary
    // ------------------------------------------------------------------
    public static function summary(): array
    {
        $countRows = Database::fetchAll('SELECT status, COUNT(*) AS c FROM crm_leads WHERE deleted_at IS NULL GROUP BY status');
        $counts = [];
        foreach ($countRows as $row) {
            $counts[(string) $row['status']] = (int) $row['c'];
        }
        $total = array_sum($counts);
        $newLeads = $counts['new'] ?? 0;
        $converted = $counts['converted'] ?? 0;
        $lost = $counts['lost'] ?? 0;
        $active = 0;
        foreach (Constants::CRM_LEAD_STATUSES as $status => $label) {
            if (!in_array($status, ['converted', 'lost'], true)) {
                $active += $counts[$status] ?? 0;
            }
        }

        $pipelineRow = Database::fetchOne("SELECT COALESCE(SUM(estimated_value), 0) AS total FROM crm_leads WHERE deleted_at IS NULL AND status NOT IN ('converted','lost')");
        $wonRow = Database::fetchOne("SELECT COALESCE(SUM(estimated_value), 0) AS total FROM crm_leads WHERE deleted_at IS NULL AND status = 'converted'");
        $pipelineValue = (float) ($pipelineRow['total'] ?? 0);
        $wonValue = (float) ($wonRow['total'] ?? 0);

        $taskStats = Database::fetchOne(
            "SELECT COUNT(*) AS open_total,
                    COALESCE(SUM(CASE WHEN a.due_at IS NOT NULL AND a.due_at < NOW() THEN 1 ELSE 0 END), 0) AS overdue,
                    COALESCE(SUM(CASE WHEN a.due_at IS NOT NULL AND a.due_at <= TIMESTAMP(CURDATE(), '23:59:59') THEN 1 ELSE 0 END), 0) AS due_by_today
             FROM crm_activities a
             JOIN crm_leads l ON l.id = a.lead_id AND l.deleted_at IS NULL
             WHERE a.completed_at IS NULL AND a.deleted_at IS NULL"
        );
        $openTasks = (int) ($taskStats['open_total'] ?? 0);
        $overdue = (int) ($taskStats['overdue'] ?? 0);
        $dueByToday = (int) ($taskStats['due_by_today'] ?? 0);

        $leadsThisMonth = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM crm_leads WHERE deleted_at IS NULL AND created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')"
        )['c'] ?? 0);

        $conversionRate = $total > 0 ? round(($converted / $total) * 100, 1) : 0.0;

        $cards = [
            ['key' => 'total_leads', 'label' => 'Total Leads', 'value' => $total],
            ['key' => 'new_leads', 'label' => 'New Leads', 'value' => $newLeads],
            ['key' => 'active_pipeline', 'label' => 'Active Pipeline', 'value' => $active],
            ['key' => 'converted_leads', 'label' => 'Converted Leads', 'value' => $converted],
            ['key' => 'conversion_rate', 'label' => 'Conversion Rate', 'value' => $conversionRate, 'format' => 'percent'],
            ['key' => 'follow_ups_due', 'label' => 'Follow-ups Due', 'value' => $dueByToday],
            ['key' => 'overdue_follow_ups', 'label' => 'Overdue Follow-ups', 'value' => $overdue],
            ['key' => 'pipeline_value', 'label' => 'Pipeline Value', 'value' => round($pipelineValue, 2), 'format' => 'currency'],
        ];

        $secondary = [
            'open_tasks' => $openTasks,
            'leads_this_month' => $leadsThisMonth,
            'lost_leads' => $lost,
            'won_value' => round($wonValue, 2),
        ];

        $byStatus = [];
        foreach (Constants::CRM_LEAD_STATUSES as $status => $label) {
            $byStatus[] = ['status' => $status, 'label' => $label, 'value' => $counts[$status] ?? 0];
        }

        $sourceRows = Database::fetchAll('SELECT source, COUNT(*) AS c FROM crm_leads WHERE deleted_at IS NULL GROUP BY source ORDER BY c DESC');
        $bySource = [];
        foreach ($sourceRows as $row) {
            $bySource[] = [
                'source' => $row['source'],
                'label' => Constants::crmLeadSourceLabel((string) $row['source']),
                'value' => (int) $row['c'],
            ];
        }

        $monthKeys = [];
        $start = new DateTimeImmutable('first day of this month');
        for ($i = 5; $i >= 0; $i--) {
            $d = $start->modify("-{$i} month");
            $monthKeys[$d->format('Y-m')] = $d->format('M Y');
        }
        $monthlyRows = Database::fetchAll(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS k, COUNT(*) AS c
             FROM crm_leads
             WHERE deleted_at IS NULL AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
             GROUP BY k"
        );
        $monthlyMap = [];
        foreach ($monthlyRows as $row) {
            $monthlyMap[$row['k']] = (int) $row['c'];
        }
        $monthly = [];
        foreach ($monthKeys as $key => $label) {
            $monthly[] = ['key' => $key, 'label' => $label, 'value' => $monthlyMap[$key] ?? 0];
        }

        $upcomingRows = Database::fetchAll(
            "SELECT a.*, l.lead_ref, l.full_name AS lead_name, l.mobile AS lead_mobile, l.status AS lead_status,
                    u.name AS assigned_to_name, cu.name AS created_by_name
             FROM crm_activities a
             JOIN crm_leads l ON l.id = a.lead_id AND l.deleted_at IS NULL
             LEFT JOIN users u ON u.id = a.assigned_to_user_id
             LEFT JOIN users cu ON cu.id = a.created_by_user_id
             WHERE a.completed_at IS NULL AND a.due_at IS NOT NULL AND a.deleted_at IS NULL
             ORDER BY a.due_at ASC, a.id ASC
             LIMIT 8"
        );
        $upcoming = array_map(static fn (array $row) => self::decorateActivity($row), $upcomingRows);

        $recentRows = Database::fetchAll(
            self::LEAD_SELECT . ' WHERE l.deleted_at IS NULL ORDER BY l.created_at DESC, l.id DESC LIMIT 6'
        );
        $recent = array_map(static fn (array $row) => self::decorateLead($row), $recentRows);

        return [
            'cards' => $cards,
            'secondary' => $secondary,
            'charts' => [
                'leads_by_status' => $byStatus,
                'leads_by_source' => $bySource,
                'monthly_leads' => $monthly,
            ],
            'upcoming_follow_ups' => $upcoming,
            'recent_leads' => $recent,
        ];
    }
}
