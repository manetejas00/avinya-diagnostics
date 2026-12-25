<?php

declare(strict_types=1);

class SampleService
{
    public static function listAdmin(array $filters, int $page, int $perPage, int $offset, ?int $restrictStaffId = null): array
    {
        $where = ['a.deleted_at IS NULL'];
        $params = [];

        if ($restrictStaffId !== null) {
            $where[] = 'sc.staff_id = ?';
            $params[] = $restrictStaffId;
        }

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(sc.sample_ref LIKE ? OR a.appointment_ref LIKE ? OR p.full_name LIKE ? OR p.mobile LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like);
        }
        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::SAMPLE_COLLECTION_STATUSES)) {
            $where[] = 'sc.status = ?';
            $params[] = (string) $filters['status'];
        }
        if (!empty($filters['date'])) {
            $where[] = 'sc.scheduled_date = ?';
            $params[] = (string) $filters['date'];
        }
        if (!empty($filters['date_from'])) {
            $where[] = 'sc.scheduled_date >= ?';
            $params[] = (string) $filters['date_from'];
        }
        if (!empty($filters['date_to'])) {
            $where[] = 'sc.scheduled_date <= ?';
            $params[] = (string) $filters['date_to'];
        }
        if (!empty($filters['staff_id'])) {
            $where[] = 'sc.staff_id = ?';
            $params[] = (int) $filters['staff_id'];
        }
        if (!empty($filters['collection_method'])) {
            $where[] = 'a.collection_method = ?';
            $params[] = (string) $filters['collection_method'];
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             JOIN patients p ON p.id = a.patient_id
             WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT sc.id, sc.appointment_id, sc.staff_id, sc.sample_ref, sc.status, sc.scheduled_date, sc.scheduled_time,
                    sc.collection_address, sc.patient_contact, sc.sample_type, sc.remarks,
                    sc.handover_notes, sc.handed_over_at, sc.handed_over_by_user_id,
                    sc.assigned_at, sc.collected_at, sc.received_at, sc.created_at, sc.updated_at,
                    a.appointment_ref, a.appointment_date, a.status AS appointment_status, a.collection_method,
                    a.collection_agent_id, a.patient_id,
                    p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email,
                    ts.label AS time_slot_label,
                    cs.name AS staff_name, cs.mobile AS staff_mobile,
                    ls.id AS lab_sample_id, ls.status AS lab_status, ls.received_at AS lab_received_at
             FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             LEFT JOIN collection_staff cs ON cs.id = sc.staff_id
             LEFT JOIN laboratory_samples ls ON ls.appointment_id = a.id
             WHERE {$whereSql}
             ORDER BY sc.scheduled_date DESC, sc.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['status_label'] = Constants::sampleStatusLabel((string) $row['status']);
            $row['appointment_status_label'] = Constants::appointmentStatusLabel((string) $row['appointment_status']);
            $row['collection_method_label'] = Constants::collectionMethodLabel((string) $row['collection_method']);
            if ($row['lab_status'] !== null) {
                $row['lab_status_label'] = Constants::LAB_SAMPLE_STATUSES[$row['lab_status']] ?? $row['lab_status'];
            }
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function detail(int $id): array
    {
        $row = Database::fetchOne(
            "SELECT sc.id, sc.appointment_id, sc.staff_id, sc.sample_ref, sc.status, sc.scheduled_date, sc.scheduled_time,
                    sc.collection_address, sc.patient_contact, sc.sample_type, sc.remarks,
                    sc.handover_notes, sc.handed_over_at, sc.handed_over_by_user_id,
                    sc.assigned_at, sc.collected_at, sc.received_at, sc.created_at, sc.updated_at,
                    a.appointment_ref, a.appointment_date, a.status AS appointment_status, a.collection_method,
                    a.collection_agent_id, a.patient_id, a.special_instructions,
                    p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email,
                    ts.label AS time_slot_label,
                    cs.name AS staff_name, cs.mobile AS staff_mobile,
                    ls.id AS lab_sample_id, ls.status AS lab_status, ls.received_at AS lab_received_at, ls.processed_by_user_id,
                    lsu.name AS processed_by_name
             FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             LEFT JOIN collection_staff cs ON cs.id = sc.staff_id
             LEFT JOIN laboratory_samples ls ON ls.appointment_id = a.id
             LEFT JOIN users lsu ON lsu.id = ls.processed_by_user_id
             WHERE sc.id = ? AND a.deleted_at IS NULL",
            [$id]
        );
        if ($row === null) {
            throw new HttpException('Sample collection record not found.', 404);
        }
        $row['status_label'] = Constants::sampleStatusLabel((string) $row['status']);
        $row['appointment_status_label'] = Constants::appointmentStatusLabel((string) $row['appointment_status']);
        $row['collection_method_label'] = Constants::collectionMethodLabel((string) $row['collection_method']);
        if ($row['lab_status'] !== null) {
            $row['lab_status_label'] = Constants::LAB_SAMPLE_STATUSES[$row['lab_status']] ?? $row['lab_status'];
        }
        $row['tracking'] = Database::fetchAll(
            'SELECT st.status, st.note, st.created_at, u.name AS created_by_name
             FROM sample_tracking st
             LEFT JOIN users u ON u.id = st.created_by_user_id
             WHERE st.sample_collection_id = ?
             ORDER BY st.created_at ASC, st.id ASC',
            [$id]
        );
        foreach ($row['tracking'] as &$track) {
            $track['status_label'] = Constants::sampleStatusLabel((string) $track['status']);
        }
        $row['items'] = Database::fetchAll(
            'SELECT item_type, test_name, sample_type FROM appointment_tests WHERE appointment_id = ? ORDER BY id ASC',
            [(int) $row['appointment_id']]
        );
        $row['handover'] = [
            'notes' => $row['handover_notes'] ?? null,
            'handed_over_at' => $row['handed_over_at'] ?? null,
            'handed_over_by_user_id' => $row['handed_over_by_user_id'] ?? null,
        ];
        return $row;
    }

    private static function findSample(int $id, bool $forUpdate = false): array
    {
        $lock = $forUpdate ? ' FOR UPDATE' : '';
        $sample = Database::fetchOne(
            'SELECT sc.*, a.status AS appointment_status, a.deleted_at AS appointment_deleted_at,
                    a.appointment_date, a.collection_agent_id, a.patient_id, a.collection_method, a.appointment_ref
             FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             WHERE sc.id = ?' . $lock,
            [$id]
        );
        if ($sample === null) {
            throw new HttpException('Sample collection record not found.', 404);
        }
        return $sample;
    }

    public static function assign(int $sampleId, int $staffId, ?string $note, array $actor): array
    {
        $sample = self::findSample($sampleId);
        if ($sample['appointment_deleted_at'] !== null) {
            throw new HttpException('This appointment is no longer available.', 409);
        }
        AppointmentService::assignAgent((int) $sample['appointment_id'], $staffId, $note, $actor);
        return self::detail($sampleId);
    }

    public static function updateStatus(int $sampleId, string $status, ?string $note, array $actor, ?string $handoverNotes = null): array
    {
        if (!array_key_exists($status, Constants::SAMPLE_COLLECTION_STATUSES)) {
            throw new HttpException('Invalid sample collection status.', 422, ['status' => 'Invalid status.']);
        }

        $actorStaffId = null;
        if ($actor['role_name'] === 'collection_staff') {
            $actorStaffId = AppointmentService::findCollectionStaffProfileIdForUser((int) $actor['id']);
            if ($actorStaffId === null) {
                throw new HttpException('Your collection staff profile is not configured.', 403);
            }
            if (!in_array($status, ['collected', 'not_collected', 'rescheduled'], true)) {
                throw new HttpException('Collection staff can only mark a sample as collected, not collected or rescheduled.', 403);
            }
        }

        Database::transaction(function () use ($sampleId, $status, $note, $actor, $actorStaffId, $handoverNotes): void {
            $sample = self::findSample($sampleId, true);
            if ($sample['appointment_deleted_at'] !== null || $sample['appointment_status'] === 'cancelled') {
                throw new HttpException('Samples for a cancelled appointment cannot be updated.', 409);
            }
            if ($actorStaffId !== null && (int) $sample['staff_id'] !== $actorStaffId) {
                throw new HttpException('You can only update samples assigned to you.', 403);
            }
            if ($sample['status'] === $status) {
                throw new HttpException('This sample is already marked as "' . Constants::sampleStatusLabel($status) . '".', 422);
            }
            if ($status === 'assigned' && empty($sample['staff_id'])) {
                throw new HttpException('Assign a collection staff member before setting this status.', 422, ['status' => 'Assign collection staff first.']);
            }

            $targetMap = [
                'assigned' => 'collection_agent_assigned',
                'pending' => 'sample_collection_pending',
                'collected' => 'sample_collected',
                'received_at_lab' => 'sample_received',
            ];
            $targetAppointmentStatus = $targetMap[$status] ?? null;
            $willAdvanceAppointment = false;
            if ($targetAppointmentStatus !== null) {
                $willAdvanceAppointment = Constants::appointmentStatusOrder((string) $sample['appointment_status'])
                    < Constants::appointmentStatusOrder($targetAppointmentStatus);
            }

            $truncatedNote = $note !== null && trim($note) !== '' ? mb_substr(trim($note), 0, 255) : null;

            if ($willAdvanceAppointment) {
                if ($truncatedNote !== null) {
                    Database::execute(
                        'UPDATE sample_collections SET remarks = ?, updated_at = NOW() WHERE id = ?',
                        [$truncatedNote, $sampleId]
                    );
                }
                AppointmentService::advanceStatusIfBehind(
                    (int) $sample['appointment_id'],
                    $targetAppointmentStatus,
                    $truncatedNote ?? ('Sample status updated to ' . Constants::sampleStatusLabel($status)),
                    $actor
                );
                if ($status === 'received_at_lab') {
                    Database::execute(
                        'UPDATE sample_collections
                         SET handover_notes = COALESCE(?, handover_notes), handed_over_at = COALESCE(handed_over_at, NOW()),
                             handed_over_by_user_id = COALESCE(handed_over_by_user_id, ?), updated_at = NOW()
                         WHERE id = ?',
                        [$handoverNotes ?? $truncatedNote, (int) $actor['id'], $sampleId]
                    );
                }
            } else {
                $collectedAt = $status === 'collected' ? "COALESCE(collected_at, NOW())" : 'collected_at';
                $receivedAt = $status === 'received_at_lab' ? "COALESCE(received_at, NOW())" : 'received_at';
                Database::execute(
                    "UPDATE sample_collections
                     SET status = ?, remarks = COALESCE(?, remarks), collected_at = {$collectedAt}, received_at = {$receivedAt}, updated_at = NOW()
                     WHERE id = ?",
                    [$status, $truncatedNote, $sampleId]
                );
                if ($status === 'received_at_lab') {
                    Database::execute(
                        'UPDATE sample_collections
                         SET handover_notes = COALESCE(?, handover_notes), handed_over_at = COALESCE(handed_over_at, NOW()),
                             handed_over_by_user_id = COALESCE(handed_over_by_user_id, ?)
                         WHERE id = ?',
                        [$handoverNotes ?? $truncatedNote, (int) $actor['id'], $sampleId]
                    );
                }
                Database::execute(
                    'INSERT INTO sample_tracking (sample_collection_id, status, note, created_by_user_id, created_at)
                     VALUES (?, ?, ?, ?, NOW())',
                    [$sampleId, $status, $truncatedNote, (int) $actor['id']]
                );
                Audit::log((int) $actor['id'], 'sample.status_updated', 'sample_collections', $sampleId, [
                    'from' => $sample['status'],
                    'to' => $status,
                    'sample_ref' => $sample['sample_ref'],
                ]);
            }
        });

        return self::detail($sampleId);
    }
}
