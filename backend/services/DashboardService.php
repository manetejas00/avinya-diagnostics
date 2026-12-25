<?php

declare(strict_types=1);

class DashboardService
{
    public static function forAdmin(array $user): array
    {
        if ($user['role_name'] === 'collection_staff') {
            return self::collectionStaffDashboard($user);
        }
        $canViewPricing = in_array('pricing.view', $user['permissions'] ?? [], true);
        return self::generalDashboard($canViewPricing);
    }

    private static function count(string $sql, array $params = []): int
    {
        $row = Database::fetchOne($sql, $params);
        return (int) (array_values($row ?? [0])[0] ?? 0);
    }

    private static function generalDashboard(bool $canViewPricing = false): array
    {
        $totalAppointments = self::count('SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL');
        $todays = self::count('SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND appointment_date = CURDATE()');
        $upcoming = self::count(
            "SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND appointment_date >= CURDATE() AND status NOT IN ('cancelled','report_delivered')"
        );
        $upcomingHomeCollections = self::count(
            "SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND collection_method = 'home_collection'
             AND appointment_date >= CURDATE() AND status NOT IN ('cancelled','report_delivered')"
        );
        $completed = self::count("SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND status = 'report_delivered'");
        $cancelled = self::count("SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND status = 'cancelled'");

        $pendingCollections = self::count(
            "SELECT COUNT(*) FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             WHERE a.deleted_at IS NULL AND a.status <> 'cancelled' AND sc.status IN ('assigned','pending','not_collected','rescheduled')"
        );
        $completedCollections = self::count(
            "SELECT COUNT(*) FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             WHERE a.deleted_at IS NULL AND a.status <> 'cancelled' AND sc.status IN ('collected','received_at_lab')"
        );
        $samplesReceived = self::count("SELECT COUNT(*) FROM sample_collections WHERE status = 'received_at_lab'");
        $inProgress = self::count(
            "SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND status = 'testing_in_progress'"
        );
        $reportsPending = self::count(
            "SELECT COUNT(*) FROM reports r JOIN appointments a ON a.id = r.appointment_id
             WHERE a.deleted_at IS NULL AND r.status IN ('pending','uploaded','verified')"
        );
        $reportsReady = self::count(
            "SELECT COUNT(*) FROM reports r JOIN appointments a ON a.id = r.appointment_id
             WHERE a.deleted_at IS NULL AND r.status = 'published'"
        );
        $reportsCompleted = self::count(
            "SELECT COUNT(*) FROM reports r JOIN appointments a ON a.id = r.appointment_id
             WHERE a.deleted_at IS NULL AND r.status IN ('published','delivered')"
        );

        $revenueRow = Database::fetchOne("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'paid'");
        $totalRevenue = (float) ($revenueRow['total'] ?? 0);

        $pendingRevenueRow = Database::fetchOne("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'pending'");
        $pendingRevenue = (float) ($pendingRevenueRow['total'] ?? 0);

        $totalTests = self::count("SELECT COUNT(*) FROM tests WHERE deleted_at IS NULL AND status = 'active'");
        $pricingIssues = self::count("SELECT COUNT(*) FROM tests WHERE deleted_at IS NULL AND pricing_status <> 'valid'");
        $testsBelowMargin = self::count("SELECT COUNT(*) FROM tests WHERE deleted_at IS NULL AND pricing_status = 'below_minimum_margin'");

        $secondary = [
            'total_patients' => self::count('SELECT COUNT(*) FROM patients WHERE deleted_at IS NULL'),
            'total_tests' => $totalTests,
            'total_packages' => self::count("SELECT COUNT(*) FROM test_packages WHERE deleted_at IS NULL AND status = 'active'"),
            'total_collection_staff' => self::count("SELECT COUNT(*) FROM collection_staff WHERE deleted_at IS NULL AND status = 'active'"),
            'total_staff' => self::count(
                "SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE u.deleted_at IS NULL AND r.name IN ('super_admin','lab_admin','crm','lab_technician','collection_staff')"
            ),
            'pending_payment_amount' => round($pendingRevenue, 2),
            'new_contact_messages' => self::count("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'"),
        ];

        $cards = [
            ['key' => 'total_tests', 'label' => 'Total Tests', 'value' => $totalTests],
            ['key' => 'total_appointments', 'label' => 'Total Bookings', 'value' => $totalAppointments],
            ['key' => 'todays_appointments', 'label' => "Today's Bookings", 'value' => $todays],
            ['key' => 'upcoming_home_collections', 'label' => 'Upcoming Home Collections', 'value' => $upcomingHomeCollections],
            ['key' => 'pending_sample_collections', 'label' => 'Pending Collections', 'value' => $pendingCollections],
            ['key' => 'completed_collections', 'label' => 'Completed Collections', 'value' => $completedCollections],
            ['key' => 'samples_received', 'label' => 'Samples Received', 'value' => $samplesReceived],
            ['key' => 'reports_ready', 'label' => 'Reports Ready', 'value' => $reportsReady],
            ['key' => 'total_revenue', 'label' => 'Total Revenue (Paid)', 'value' => round($totalRevenue, 2), 'format' => 'currency'],
        ];
        if ($canViewPricing) {
            $cards[] = ['key' => 'pricing_issues', 'label' => 'Pricing Issues', 'value' => $pricingIssues];
            $cards[] = ['key' => 'tests_below_minimum_margin', 'label' => 'Tests Below Minimum Margin', 'value' => $testsBelowMargin];
        }

        $charts = [
            'daily_bookings' => self::dailyBookings(),
            'weekly_bookings' => self::weeklyBookings(),
            'monthly_bookings' => self::monthlyBookings(),
            'popular_tests' => self::popularTests(),
            'status_distribution' => self::statusDistribution(),
            'revenue_monthly' => self::revenueMonthly(),
        ];

        $recent = Database::fetchAll(
            "SELECT a.id, a.appointment_ref, a.appointment_date, a.status, a.payment_status, a.total_amount,
                    p.full_name AS patient_name, ts.label AS time_slot
             FROM appointments a
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             WHERE a.deleted_at IS NULL
             ORDER BY a.id DESC LIMIT 6"
        );
        foreach ($recent as &$row) {
            $row['status_label'] = Constants::appointmentStatusLabel((string) $row['status']);
            $row['payment_status_label'] = Constants::paymentStatusLabel((string) $row['payment_status']);
        }

        return [
            'role_scoped' => false,
            'cards' => $cards,
            'secondary' => $secondary,
            'charts' => $charts,
            'recent_appointments' => $recent,
        ];
    }

    private static function dailyBookings(): array
    {
        $rows = Database::fetchAll(
            'SELECT DATE(created_at) AS k, COUNT(*) AS c
             FROM appointments
             WHERE deleted_at IS NULL AND created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
             GROUP BY DATE(created_at)'
        );
        $map = [];
        foreach ($rows as $row) {
            $map[$row['k']] = (int) $row['c'];
        }
        $out = [];
        for ($i = 13; $i >= 0; $i--) {
            $ts = strtotime("-{$i} day");
            $key = date('Y-m-d', $ts);
            $out[] = ['key' => $key, 'label' => date('d M', $ts), 'value' => $map[$key] ?? 0];
        }
        return $out;
    }

    private static function weeklyBookings(): array
    {
        $rows = Database::fetchAll(
            "SELECT DATE_FORMAT(created_at, '%x-W%v') AS k, COUNT(*) AS c
             FROM appointments
             WHERE deleted_at IS NULL AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)
             GROUP BY k"
        );
        $map = [];
        foreach ($rows as $row) {
            $map[$row['k']] = (int) $row['c'];
        }
        $out = [];
        for ($i = 7; $i >= 0; $i--) {
            $d = (new DateTimeImmutable('now'))->modify("-{$i} week");
            $key = $d->format('o-\\WW');
            $out[] = ['key' => $key, 'label' => 'W' . $d->format('W') . ' ' . $d->format('o'), 'value' => $map[$key] ?? 0];
        }
        return $out;
    }

    private static function monthlyBookings(): array
    {
        $rows = Database::fetchAll(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS k, COUNT(*) AS c
             FROM appointments
             WHERE deleted_at IS NULL AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
             GROUP BY k"
        );
        $map = [];
        foreach ($rows as $row) {
            $map[$row['k']] = (int) $row['c'];
        }
        $out = [];
        $start = new DateTimeImmutable('first day of this month');
        for ($i = 11; $i >= 0; $i--) {
            $d = $start->modify("-{$i} month");
            $key = $d->format('Y-m');
            $out[] = ['key' => $key, 'label' => $d->format('M Y'), 'value' => $map[$key] ?? 0];
        }
        return $out;
    }

    private static function revenueMonthly(): array
    {
        $rows = Database::fetchAll(
            "SELECT DATE_FORMAT(COALESCE(paid_at, created_at), '%Y-%m') AS k, SUM(amount) AS total
             FROM payments
             WHERE status = 'paid' AND COALESCE(paid_at, created_at) >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
             GROUP BY k"
        );
        $map = [];
        foreach ($rows as $row) {
            $map[$row['k']] = (float) $row['total'];
        }
        $out = [];
        $start = new DateTimeImmutable('first day of this month');
        for ($i = 11; $i >= 0; $i--) {
            $d = $start->modify("-{$i} month");
            $key = $d->format('Y-m');
            $out[] = ['key' => $key, 'label' => $d->format('M Y'), 'value' => round($map[$key] ?? 0.0, 2)];
        }
        return $out;
    }

    private static function popularTests(): array
    {
        $rows = Database::fetchAll(
            "SELECT at.test_name AS name, COUNT(*) AS c
             FROM appointment_tests at
             JOIN appointments a ON a.id = at.appointment_id
             WHERE a.deleted_at IS NULL AND a.status <> 'cancelled'
             GROUP BY at.test_name
             ORDER BY c DESC, at.test_name ASC
             LIMIT 8"
        );
        return array_map(static fn ($row) => [
            'label' => $row['name'],
            'value' => (int) $row['c'],
        ], $rows);
    }

    private static function statusDistribution(): array
    {
        $rows = Database::fetchAll(
            'SELECT status, COUNT(*) AS c FROM appointments WHERE deleted_at IS NULL GROUP BY status'
        );
        $out = [];
        foreach ($rows as $row) {
            $out[] = [
                'status' => $row['status'],
                'label' => Constants::appointmentStatusLabel((string) $row['status']),
                'value' => (int) $row['c'],
            ];
        }
        usort($out, static fn ($a, $b) => $b['value'] <=> $a['value']);
        return $out;
    }

    private static function collectionStaffDashboard(array $user): array
    {
        $staffId = AppointmentService::findCollectionStaffProfileIdForUser((int) $user['id']);

        if ($staffId === null) {
            return [
                'role_scoped' => true,
                'cards' => [
                    ['key' => 'assigned_collections', 'label' => 'Assigned Collections', 'value' => 0],
                    ['key' => 'pending_collections', 'label' => 'Pending Collections', 'value' => 0],
                    ['key' => 'collected', 'label' => 'Samples Collected', 'value' => 0],
                    ['key' => 'not_collected', 'label' => 'Not Collected', 'value' => 0],
                    ['key' => 'todays_collections', 'label' => "Today's Collections", 'value' => 0],
                ],
                'secondary' => [],
                'charts' => ['collection_status_distribution' => []],
                'recent_appointments' => [],
            ];
        }

        $assigned = self::count(
            "SELECT COUNT(*) FROM appointments WHERE deleted_at IS NULL AND status <> 'cancelled' AND collection_agent_id = ?",
            [$staffId]
        );
        $pending = self::count(
            "SELECT COUNT(*) FROM sample_collections WHERE staff_id = ? AND status IN ('assigned','pending')",
            [$staffId]
        );
        $collected = self::count(
            "SELECT COUNT(*) FROM sample_collections WHERE staff_id = ? AND status IN ('collected','received_at_lab')",
            [$staffId]
        );
        $notCollected = self::count(
            "SELECT COUNT(*) FROM sample_collections WHERE staff_id = ? AND status = 'not_collected'",
            [$staffId]
        );
        $todays = self::count(
            "SELECT COUNT(*) FROM sample_collections WHERE staff_id = ? AND scheduled_date = CURDATE() AND status IN ('assigned','pending','rescheduled')",
            [$staffId]
        );
        $upcoming = self::count(
            "SELECT COUNT(*) FROM sample_collections WHERE staff_id = ? AND scheduled_date > CURDATE() AND status IN ('assigned','pending','rescheduled')",
            [$staffId]
        );

        $cards = [
            ['key' => 'assigned_collections', 'label' => 'Assigned Collections', 'value' => $assigned],
            ['key' => 'pending_collections', 'label' => 'Pending Collections', 'value' => $pending],
            ['key' => 'collected', 'label' => 'Samples Collected', 'value' => $collected],
            ['key' => 'not_collected', 'label' => 'Not Collected', 'value' => $notCollected],
            ['key' => 'todays_collections', 'label' => "Today's Collections", 'value' => $todays],
        ];

        $rows = Database::fetchAll(
            'SELECT status, COUNT(*) AS c FROM sample_collections WHERE staff_id = ? GROUP BY status',
            [$staffId]
        );
        $dist = [];
        foreach ($rows as $row) {
            $dist[] = [
                'status' => $row['status'],
                'label' => Constants::sampleStatusLabel((string) $row['status']),
                'value' => (int) $row['c'],
            ];
        }

        $recent = Database::fetchAll(
            "SELECT a.id, a.appointment_ref, a.appointment_date, a.collection_method, a.status,
                    p.full_name AS patient_name, p.mobile AS patient_mobile, sc.status AS sample_status
             FROM sample_collections sc
             JOIN appointments a ON a.id = sc.appointment_id
             JOIN patients p ON p.id = a.patient_id
             WHERE sc.staff_id = ? AND a.deleted_at IS NULL AND a.status <> 'cancelled'
             ORDER BY sc.scheduled_date ASC, sc.id ASC LIMIT 6",
            [$staffId]
        );
        foreach ($recent as &$row) {
            $row['status_label'] = Constants::appointmentStatusLabel((string) $row['status']);
            $row['sample_status_label'] = Constants::sampleStatusLabel((string) $row['sample_status']);
            $row['collection_method_label'] = Constants::collectionMethodLabel((string) $row['collection_method']);
        }

        return [
            'role_scoped' => true,
            'cards' => $cards,
            'secondary' => ['upcoming_collections' => $upcoming],
            'charts' => ['collection_status_distribution' => $dist],
            'recent_appointments' => $recent,
        ];
    }
}
