<?php

declare(strict_types=1);

class ReportService
{
    public static function listAdmin(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['a.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(r.report_number LIKE ? OR a.appointment_ref LIKE ? OR p.full_name LIKE ? OR p.mobile LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like);
        }
        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::REPORT_STATUSES)) {
            $where[] = 'r.status = ?';
            $params[] = (string) $filters['status'];
        }
        if (!empty($filters['date_from'])) {
            $where[] = 'a.appointment_date >= ?';
            $params[] = (string) $filters['date_from'];
        }
        if (!empty($filters['date_to'])) {
            $where[] = 'a.appointment_date <= ?';
            $params[] = (string) $filters['date_to'];
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM reports r
             JOIN appointments a ON a.id = r.appointment_id
             JOIN patients p ON p.id = r.patient_id
             WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT r.id, r.appointment_id, r.patient_id, r.report_number, r.status,
                    r.verified_at, r.published_at, r.delivered_at, r.created_at, r.updated_at,
                    a.appointment_ref, a.appointment_date, a.status AS appointment_status,
                    p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email,
                    vu.name AS verified_by_name,
                    (SELECT COUNT(*) FROM report_files rf WHERE rf.report_id = r.id) AS file_count,
                    (SELECT rf.version FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_version,
                    (SELECT rf.original_name FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_file_name,
                    (SELECT rf.created_at FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_uploaded_at,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR ', ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests_summary
             FROM reports r
             JOIN appointments a ON a.id = r.appointment_id
             JOIN patients p ON p.id = r.patient_id
             LEFT JOIN users vu ON vu.id = r.verified_by_user_id
             WHERE {$whereSql}
             ORDER BY r.updated_at DESC, r.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['status_label'] = Constants::reportStatusLabel((string) $row['status']);
            $row['appointment_status_label'] = Constants::appointmentStatusLabel((string) $row['appointment_status']);
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    private static function findReport(int $id, bool $forUpdate = false): array
    {
        $lock = $forUpdate ? ' FOR UPDATE' : '';
        $report = Database::fetchOne(
            "SELECT r.*, a.appointment_ref, a.appointment_date, a.status AS appointment_status, a.deleted_at AS appointment_deleted_at,
                    a.patient_id AS appointment_patient_id, a.patient_id,
                    p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email,
                    vu.name AS verified_by_name,
                    (SELECT COUNT(*) FROM report_files rf WHERE rf.report_id = r.id) AS file_count
             FROM reports r
             JOIN appointments a ON a.id = r.appointment_id
             JOIN patients p ON p.id = r.patient_id
             LEFT JOIN users vu ON vu.id = r.verified_by_user_id
             WHERE r.id = ?" . $lock,
            [$id]
        );
        if ($report === null) {
            throw new HttpException('Report not found.', 404);
        }
        $report['status_label'] = Constants::reportStatusLabel((string) $report['status']);
        $report['appointment_status_label'] = Constants::appointmentStatusLabel((string) $report['appointment_status']);
        return $report;
    }

    public static function detail(int $id): array
    {
        $report = self::findReport($id);
        $report['files'] = Database::fetchAll(
            'SELECT rf.id, rf.file_name, rf.original_name, rf.mime_type, rf.file_size, rf.version, rf.created_at, rf.uploaded_by_user_id, u.name AS uploaded_by_name
             FROM report_files rf
             LEFT JOIN users u ON u.id = rf.uploaded_by_user_id
             WHERE rf.report_id = ?
             ORDER BY rf.version DESC, rf.id DESC',
            [$id]
        );
        $report['latest_file'] = $report['files'][0] ?? null;
        $report['items'] = Database::fetchAll(
            'SELECT id, item_type, test_name, test_code, sample_type, price
             FROM appointment_tests WHERE appointment_id = ? ORDER BY id ASC',
            [(int) $report['appointment_id']]
        );
        return $report;
    }

    public static function upload(int $reportId, array $file, array $actor): array
    {
        $report = self::findReport($reportId);
        if ($report['appointment_deleted_at'] !== null) {
            throw new HttpException('This appointment is no longer available.', 409);
        }
        if ($report['appointment_status'] === 'cancelled') {
            throw new HttpException('Reports cannot be uploaded for a cancelled appointment.', 409);
        }
        if ($report['status'] === 'delivered') {
            throw new HttpException('Delivered reports cannot be replaced.', 409);
        }

        $destDir = (string) config('storage.reports');
        $stored = Upload::pdf($file, $destDir);
        $storedPath = rtrim($destDir, '/\\') . '/' . $stored['file_name'];

        try {
            Database::transaction(function () use ($reportId, $stored, $actor): void {
                $locked = Database::fetchOne('SELECT * FROM reports WHERE id = ? FOR UPDATE', [$reportId]);
                if ($locked === null) {
                    throw new HttpException('Report not found.', 404);
                }
                if ($locked['status'] === 'delivered') {
                    throw new HttpException('Delivered reports cannot be replaced.', 409);
                }

                $versionRow = Database::fetchOne('SELECT COALESCE(MAX(version), 0) AS v FROM report_files WHERE report_id = ?', [$reportId]);
                $version = (int) ($versionRow['v'] ?? 0) + 1;

                Database::execute(
                    'INSERT INTO report_files (report_id, file_name, original_name, mime_type, file_size, version, uploaded_by_user_id, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
                    [
                        $reportId,
                        $stored['file_name'],
                        $stored['original_name'],
                        $stored['mime_type'],
                        $stored['file_size'],
                        $version,
                        (int) $actor['id'],
                    ]
                );

                Database::execute(
                    "UPDATE reports
                     SET status = 'uploaded', verified_by_user_id = NULL, verified_at = NULL,
                         published_at = NULL, delivered_at = NULL, updated_at = NOW()
                     WHERE id = ?",
                    [$reportId]
                );

                $appt = Database::fetchOne(
                    'SELECT id, status FROM appointments WHERE id = ? FOR UPDATE',
                    [(int) $locked['appointment_id']]
                );
                if ($appt !== null && in_array($appt['status'], ['report_ready', 'report_delivered'], true)) {
                    Database::execute(
                        "UPDATE appointments SET status = 'quality_check', updated_at = NOW() WHERE id = ?",
                        [(int) $appt['id']]
                    );
                    Database::execute(
                        'INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
                         VALUES (?, ?, ?, ?, NOW())',
                        [(int) $appt['id'], 'quality_check', 'Report file replaced — awaiting re-verification', (int) $actor['id']]
                    );
                }

                Audit::log((int) $actor['id'], 'report.uploaded', 'reports', $reportId, [
                    'version' => $version,
                    'file_name' => $stored['file_name'],
                    'original_name' => $stored['original_name'],
                ]);
            });
        } catch (Throwable $e) {
            @unlink($storedPath);
            throw $e;
        }

        return self::detail($reportId);
    }

    public static function verify(int $reportId, array $actor): array
    {
        Database::transaction(function () use ($reportId, $actor): void {
            $locked = Database::fetchOne(
                'SELECT r.*, (SELECT COUNT(*) FROM report_files rf WHERE rf.report_id = r.id) AS file_count
                 FROM reports r WHERE r.id = ? FOR UPDATE',
                [$reportId]
            );
            if ($locked === null) {
                throw new HttpException('Report not found.', 404);
            }
            $appt = Database::fetchOne('SELECT status, deleted_at FROM appointments WHERE id = ?', [(int) $locked['appointment_id']]);
            if ($appt === null || $appt['deleted_at'] !== null || $appt['status'] === 'cancelled') {
                throw new HttpException('This appointment is cancelled or no longer available.', 409);
            }
            if ((int) $locked['file_count'] < 1) {
                throw new HttpException('Upload a report file before verifying.', 422);
            }
            if ($locked['status'] === 'pending') {
                throw new HttpException('Upload a report file before verifying.', 422);
            }
            if (!in_array($locked['status'], ['uploaded'], true)) {
                $label = Constants::reportStatusLabel((string) $locked['status']);
                throw new HttpException("Only an uploaded report can be verified. This report is currently {$label}.", 409);
            }
            Database::execute(
                "UPDATE reports SET status = 'verified', verified_by_user_id = ?, verified_at = NOW(), updated_at = NOW() WHERE id = ?",
                [(int) $actor['id'], $reportId]
            );
            Audit::log((int) $actor['id'], 'report.verified', 'reports', $reportId);
        });

        return self::detail($reportId);
    }

    public static function publish(int $reportId, array $actor): array
    {
        Database::transaction(function () use ($reportId, $actor): void {
            $locked = Database::fetchOne('SELECT * FROM reports WHERE id = ? FOR UPDATE', [$reportId]);
            if ($locked === null) {
                throw new HttpException('Report not found.', 404);
            }
            $appt = Database::fetchOne('SELECT status, deleted_at FROM appointments WHERE id = ?', [(int) $locked['appointment_id']]);
            if ($appt === null || $appt['deleted_at'] !== null || $appt['status'] === 'cancelled') {
                throw new HttpException('This appointment is cancelled or no longer available.', 409);
            }
            $fileCount = (int) (Database::fetchOne('SELECT COUNT(*) AS c FROM report_files WHERE report_id = ?', [$reportId])['c'] ?? 0);
            if ($fileCount < 1) {
                throw new HttpException('Upload a report file before publishing.', 422);
            }
            if ($locked['status'] !== 'verified') {
                $label = Constants::reportStatusLabel((string) $locked['status']);
                throw new HttpException($locked['status'] === 'published' || $locked['status'] === 'delivered'
                    ? 'This report has already been published.'
                    : "Verify the report before publishing. This report is currently {$label}.", 409);
            }
            Database::execute(
                "UPDATE reports SET status = 'published', published_at = NOW(), updated_at = NOW() WHERE id = ?",
                [$reportId]
            );
            AppointmentService::advanceStatusIfBehind((int) $locked['appointment_id'], 'report_ready', 'Report published to patient account', $actor);
            Audit::log((int) $actor['id'], 'report.published', 'reports', $reportId);
        });

        return self::detail($reportId);
    }

    public static function deliver(int $reportId, array $actor): array
    {
        Database::transaction(function () use ($reportId, $actor): void {
            $locked = Database::fetchOne('SELECT * FROM reports WHERE id = ? FOR UPDATE', [$reportId]);
            if ($locked === null) {
                throw new HttpException('Report not found.', 404);
            }
            $appt = Database::fetchOne('SELECT status, deleted_at FROM appointments WHERE id = ?', [(int) $locked['appointment_id']]);
            if ($appt === null || $appt['deleted_at'] !== null || $appt['status'] === 'cancelled') {
                throw new HttpException('This appointment is cancelled or no longer available.', 409);
            }
            if ($locked['status'] !== 'published') {
                $label = Constants::reportStatusLabel((string) $locked['status']);
                throw new HttpException($locked['status'] === 'delivered'
                    ? 'This report has already been marked as delivered.'
                    : "Publish the report before marking it delivered. This report is currently {$label}.", 409);
            }
            Database::execute(
                "UPDATE reports SET status = 'delivered', delivered_at = NOW(), updated_at = NOW() WHERE id = ?",
                [$reportId]
            );
            AppointmentService::advanceStatusIfBehind((int) $locked['appointment_id'], 'report_delivered', 'Report marked as delivered', $actor);
            Audit::log((int) $actor['id'], 'report.delivered', 'reports', $reportId);
        });

        return self::detail($reportId);
    }

    public static function patientReports(int $patientId): array
    {
        $rows = Database::fetchAll(
            "SELECT r.id, r.report_number, r.status, r.published_at, r.delivered_at, r.updated_at,
                    a.appointment_ref, a.appointment_date,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR ', ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests_summary,
                    (SELECT rf.original_name FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_file_name,
                    (SELECT rf.file_size FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_file_size,
                    (SELECT rf.id FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_file_id,
                    (SELECT rf.created_at FROM report_files rf WHERE rf.report_id = r.id ORDER BY rf.version DESC LIMIT 1) AS latest_uploaded_at
             FROM reports r
             JOIN appointments a ON a.id = r.appointment_id
             WHERE r.patient_id = ? AND a.deleted_at IS NULL AND r.status IN ('published','delivered')
             ORDER BY r.updated_at DESC, r.id DESC",
            [$patientId]
        );
        foreach ($rows as &$row) {
            $row['status_label'] = Constants::reportStatusLabel((string) $row['status']);
        }
        return $rows;
    }

    /**
     * Stream a report PDF. Staff mode is authorised by the controller (reports.view);
     * patient mode enforces ownership and publication status here.
     */
    public static function download(int $reportId, ?int $fileId, array $actor, ?int $patientId = null): void
    {
        $report = Database::fetchOne(
            'SELECT r.*, a.deleted_at AS appointment_deleted_at FROM reports r JOIN appointments a ON a.id = r.appointment_id WHERE r.id = ?',
            [$reportId]
        );
        if ($report === null || $report['appointment_deleted_at'] !== null) {
            throw new HttpException('Report not found.', 404);
        }

        if ($patientId !== null) {
            if ((int) $report['patient_id'] !== $patientId) {
                throw new HttpException('Report not found.', 404);
            }
            if (!in_array($report['status'], ['published', 'delivered'], true)) {
                throw new HttpException('This report is not available for download yet.', 403);
            }
        }

        if ($fileId !== null) {
            $file = Database::fetchOne('SELECT * FROM report_files WHERE id = ? AND report_id = ?', [$fileId, $reportId]);
        } else {
            $file = Database::fetchOne('SELECT * FROM report_files WHERE report_id = ? ORDER BY version DESC LIMIT 1', [$reportId]);
        }
        if ($file === null) {
            throw new HttpException('Report file not found.', 404);
        }

        $dir = rtrim((string) config('storage.reports'), '/\\');
        $safeName = basename((string) $file['file_name']);
        $path = $dir . '/' . $safeName;
        if (!is_file($path) || !is_readable($path)) {
            Logger::error('Report file missing on disk', ['report_id' => $reportId, 'file' => $safeName]);
            throw new HttpException('The report file is not available on the server.', 404);
        }

        $downloadName = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string) $file['original_name']) ?: ('report-' . $report['report_number'] . '.pdf');
        if (!str_ends_with(strtolower($downloadName), '.pdf')) {
            $downloadName .= '.pdf';
        }

        Audit::log((int) $actor['id'], 'report.downloaded', 'reports', $reportId, ['file_id' => (int) $file['id']]);

        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        http_response_code(200);
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="' . $downloadName . '"');
        header('Content-Length: ' . (string) filesize($path));
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, no-store');
        readfile($path);
        exit;
    }
}
