<?php

declare(strict_types=1);

class AdminAppointmentController
{
    private function staffRestriction(array $user): ?int
    {
        if ($user['role_name'] === 'collection_staff') {
            return AppointmentService::findCollectionStaffProfileIdForUser((int) $user['id']) ?? 0;
        }
        return null;
    }

    private function assertCanViewAppointment(array $user, array $appt): void
    {
        if ($user['role_name'] === 'collection_staff') {
            $staffId = AppointmentService::findCollectionStaffProfileIdForUser((int) $user['id']);
            if ($staffId === null || (int) ($appt['collection_agent_id'] ?? 0) !== $staffId) {
                throw new HttpException('You can only view appointments assigned to you.', 403);
            }
        }
    }

    public function index(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = AppointmentService::listAdmin(Request::query(), $page, $perPage, $offset, $this->staffRestriction($user));
        Response::paginated($result['items'], $result['pagination']);
    }

    public function homeCollections(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $filters = Request::query();
        $filters['collection_method'] = 'home_collection';
        $result = AppointmentService::listAdmin($filters, $page, $perPage, $offset, $this->staffRestriction($user));
        Response::paginated($result['items'], $result['pagination']);
    }

    public function show(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.view');
        $appt = AppointmentService::findDetailed((int) ($params['id'] ?? 0));
        $this->assertCanViewAppointment($user, $appt);
        Response::success($appt);
    }

    public function store(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.create');
        $input = Request::body();

        $newPatient = null;
        if (!empty($input['patient_id'])) {
            $patient = PatientService::getById((int) $input['patient_id']);
            if ($patient === null) {
                throw new HttpException('Please select a valid patient.', 422, ['patient_id' => 'Patient not found.']);
            }
            $input['patient_id'] = (int) $patient['id'];
        } elseif (isset($input['patient']) && is_array($input['patient'])) {
            $newPatient = $input['patient'];
            Validator::validateOrFail($newPatient, [
                'full_name' => 'required|string|max:150',
                'mobile' => 'required|regex:/^[0-9+\-\s]{7,20}$/',
                'email' => 'email|max:190',
                'gender' => 'in:male,female,other',
                'date_of_birth' => 'date',
            ]);
        } else {
            throw new HttpException('Select an existing patient or provide new patient details.', 422, ['patient_id' => 'Patient is required.']);
        }

        AppointmentService::validateBookingInput($input);
        $leadId = !empty($input['lead_id']) ? (int) $input['lead_id'] : null;
        if ($leadId !== null && $leadId < 1) {
            throw new HttpException('Invalid CRM lead selected.', 422, ['lead_id' => 'Invalid lead.']);
        }

        $actor = $user;
        $appt = Database::transaction(function () use ($input, $newPatient, $actor, $leadId): array {
            $patientId = isset($input['patient_id']) ? (int) $input['patient_id'] : PatientService::create($newPatient);
            $input['patient_id'] = $patientId;
            $appointment = AppointmentService::create($input, $actor);
            if ($leadId !== null) {
                CrmService::linkAppointment($leadId, $patientId, (int) $appointment['id'], (string) $appointment['appointment_ref'], $actor);
            }
            return $appointment;
        });

        Response::created($appt, 'Appointment created successfully.');
    }

    public function update(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.manage');
        $id = (int) ($params['id'] ?? 0);
        $existing = AppointmentService::findDetailed($id);
        $this->assertCanViewAppointment($user, $existing);
        $input = Request::body();
        $appt = AppointmentService::update($id, $input, $user);
        Response::success($appt, 'Appointment updated successfully.');
    }

    public function reschedule(array $params = []): void
    {
        $user = Auth::requireAnyPermission(['appointments.manage', 'appointments.status']);
        $id = (int) ($params['id'] ?? 0);
        $this->assertCanViewAppointment($user, AppointmentService::findDetailed($id));
        $appt = AppointmentService::reschedule($id, Request::body(), $user);
        Response::success($appt, 'Collection rescheduled successfully.');
    }

    public function status(array $params = []): void
    {
        $user = Auth::requireUser();
        $id = (int) ($params['id'] ?? 0);
        $appt = AppointmentService::findDetailed($id);
        $input = Request::body();
        $targetStatus = (string) ($input['status'] ?? '');

        if ($user['role_name'] === 'collection_staff') {
            $this->assertCanViewAppointment($user, $appt);
            $collectorStatuses = ['collector_on_the_way', 'collector_arrived', 'sample_collected'];
            if (!in_array($targetStatus, $collectorStatuses, true)) {
                throw new HttpException('Collection staff can only update the collection status to on the way, arrived or sample collected.', 403);
            }
        } else {
            Auth::requirePermission('appointments.status');
            $this->assertCanViewAppointment($user, $appt);
        }

        Validator::validateOrFail($input, [
            'status' => 'required|in:' . implode(',', array_keys(Constants::APPOINTMENT_STATUSES)),
            'note' => 'max:255',
        ]);
        $note = isset($input['note']) ? trim((string) $input['note']) : null;
        $appt = AppointmentService::updateStatus($id, (string) $input['status'], $note, $user);
        Response::success($appt, 'Appointment status updated.');
    }

    public function assignAgent(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.assign');
        $id = (int) ($params['id'] ?? 0);
        $this->assertCanViewAppointment($user, AppointmentService::findDetailed($id));
        $input = Request::body();
        Validator::validateOrFail($input, [
            'staff_id' => 'required|integer',
            'note' => 'max:255',
        ]);
        $note = isset($input['note']) ? trim((string) $input['note']) : null;
        $appt = AppointmentService::assignAgent($id, (int) $input['staff_id'], $note, $user);
        Response::success($appt, 'Collection staff assigned.');
    }

    public function cancel(array $params = []): void
    {
        $user = Auth::requireAnyPermission(['appointments.manage', 'appointments.status']);
        $id = (int) ($params['id'] ?? 0);
        $this->assertCanViewAppointment($user, AppointmentService::findDetailed($id));
        $input = Request::body();
        Validator::validateOrFail($input, ['reason' => 'max:255']);
        $reason = isset($input['reason']) ? trim((string) $input['reason']) : null;
        $appt = AppointmentService::cancel($id, $reason, $user, false);
        Response::success($appt, 'Appointment cancelled.');
    }

    public function export(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.export');
        $rows = AppointmentService::exportRows(Request::query(), $this->staffRestriction($user));

        $filename = 'appointments-' . date('Ymd-His') . '.csv';
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        http_response_code(200);
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: no-store');

        $out = fopen('php://output', 'w');
        if ($out === false) {
            throw new HttpException('Could not generate the export file.', 500);
        }
        fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, [
            'Appointment ID', 'Patient Name', 'Patient Mobile', 'Patient Email', 'Contact Name', 'Contact Mobile',
            'Alternate Mobile', 'Appointment Date', 'Time Slot', 'Collection Method', 'Collection Address', 'PIN Code',
            'Tests / Packages', 'Status', 'Payment Method', 'Payment Status', 'Total Amount', 'Collection Fee',
            'Collection Agent', 'Special Instructions', 'Booked At', 'Expected Report At', 'Cancelled At', 'Cancellation Reason',
        ], ',', '"', '');
        foreach ($rows as $row) {
            fputcsv($out, [
                $row['appointment_ref'],
                $row['patient_name'],
                $row['patient_mobile'],
                $row['patient_email'],
                $row['contact_name'] ?? '',
                $row['contact_mobile'] ?? '',
                $row['alternate_mobile'] ?? '',
                $row['appointment_date'],
                $row['time_slot'],
                Constants::collectionMethodLabel((string) $row['collection_method']),
                $row['collection_address'] ?? '',
                $row['address_pincode'] ?? '',
                $row['tests'] ?? '',
                Constants::appointmentStatusLabel((string) $row['status']),
                Constants::paymentMethodLabel((string) $row['payment_method']),
                Constants::paymentStatusLabel((string) $row['payment_status']),
                $row['total_amount'],
                $row['collection_fee'] ?? '0.00',
                $row['agent_name'] ?? '',
                $row['special_instructions'] ?? '',
                $row['created_at'],
                $row['expected_report_at'] ?? '',
                $row['cancelled_at'] ?? '',
                $row['cancellation_reason'] ?? '',
            ], ',', '"', '');
        }
        fclose($out);
        Audit::log((int) $user['id'], 'appointments.exported', 'appointments', null, ['filters' => Request::query()]);
        exit;
    }

    public function receipt(array $params = []): void
    {
        $user = Auth::requirePermission('appointments.view');
        $appt = AppointmentService::receipt((int) ($params['id'] ?? 0));
        $this->assertCanViewAppointment($user, $appt);
        Response::success($appt);
    }

    public function collectionStaff(array $params = []): void
    {
        Auth::requireAnyPermission(['appointments.view', 'appointments.assign', 'samples.view', 'samples.assign']);
        Response::success(UserService::collectionStaffList());
    }
}
