<?php

declare(strict_types=1);

class PatientController
{
    /** @return array{0: array, 1: array} [user, patient] */
    private function context(): array
    {
        $user = Auth::requireRole(['patient']);
        $patient = PatientService::ensureByUserId((int) $user['id']);
        return [$user, $patient];
    }

    private function ownedAppointment(int $id, int $patientId): array
    {
        $appt = AppointmentService::findDetailed($id);
        if ((int) $appt['patient_id'] !== $patientId) {
            throw new HttpException('Appointment not found.', 404);
        }
        return $appt;
    }

    public function profile(array $params = []): void
    {
        [, $patient] = $this->context();
        Response::success($patient);
    }

    public function updateProfile(array $params = []): void
    {
        [$user, $patient] = $this->context();
        $input = Request::body();
        $merged = array_merge([
            'full_name' => $patient['full_name'],
            'mobile' => $patient['mobile'],
            'email' => $patient['email'] ?? '',
            'gender' => $patient['gender'] ?? '',
            'date_of_birth' => $patient['date_of_birth'] ?? '',
            'address_line' => $patient['address_line'] ?? '',
            'city' => $patient['city'] ?? '',
            'state' => $patient['state'] ?? '',
            'pincode' => $patient['pincode'] ?? '',
        ], $input);

        Validator::validateOrFail($merged, [
            'full_name' => 'required|string|max:150',
            'mobile' => 'required|regex:/^[0-9+\-\s]{7,20}$/',
            'email' => 'email|max:190',
            'gender' => 'in:male,female,other',
            'date_of_birth' => 'date',
            'address_line' => 'max:255',
            'city' => 'max:100',
            'state' => 'max:100',
            'pincode' => 'max:10',
        ]);

        $updated = PatientService::updateProfile($user, $merged);
        Response::success($updated, 'Profile updated successfully.');
    }

    public function familyList(array $params = []): void
    {
        [, $patient] = $this->context();
        Response::success(PatientService::familyList((int) $patient['id']));
    }

    public function familyStore(array $params = []): void
    {
        [, $patient] = $this->context();
        $input = Request::body();
        Validator::validateOrFail($input, [
            'full_name' => 'required|string|max:150',
            'relation' => 'required|string|max:50',
            'gender' => 'in:male,female,other',
            'date_of_birth' => 'date',
            'mobile' => 'regex:/^[0-9+\-\s]{0,20}$/',
        ]);
        $member = PatientService::familyCreate((int) $patient['id'], $input);
        Response::created($member, 'Family member added.');
    }

    public function familyUpdate(array $params = []): void
    {
        [, $patient] = $this->context();
        $id = (int) ($params['id'] ?? 0);
        $existing = PatientService::familyFind((int) $patient['id'], $id);
        $input = Request::body();
        $merged = array_merge([
            'full_name' => $existing['full_name'],
            'relation' => $existing['relation'],
            'gender' => $existing['gender'] ?? '',
            'date_of_birth' => $existing['date_of_birth'] ?? '',
            'mobile' => $existing['mobile'] ?? '',
        ], $input);
        Validator::validateOrFail($merged, [
            'full_name' => 'required|string|max:150',
            'relation' => 'required|string|max:50',
            'gender' => 'in:male,female,other',
            'date_of_birth' => 'date',
            'mobile' => 'regex:/^[0-9+\-\s]{0,20}$/',
        ]);
        Response::success(PatientService::familyUpdate((int) $patient['id'], $id, $merged), 'Family member updated.');
    }

    public function familyDelete(array $params = []): void
    {
        [, $patient] = $this->context();
        PatientService::familyDelete((int) $patient['id'], (int) ($params['id'] ?? 0));
        Response::success(null, 'Family member removed.');
    }

    public function appointments(array $params = []): void
    {
        [, $patient] = $this->context();
        [$page, $perPage, $offset] = Pagination::params(10);
        $result = AppointmentService::listPatient((int) $patient['id'], Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function appointmentShow(array $params = []): void
    {
        [, $patient] = $this->context();
        $appt = $this->ownedAppointment((int) ($params['id'] ?? 0), (int) $patient['id']);
        Response::success($appt);
    }

    public function appointmentStore(array $params = []): void
    {
        [$user, $patient] = $this->context();
        RateLimiter::guard('booking:' . $user['id'], 15, 600, 600);
        $input = Request::body();
        $input['patient_id'] = (int) $patient['id'];
        $appt = AppointmentService::create($input, $user);
        Response::created($appt, 'Appointment booked successfully.');
    }

    public function appointmentCancel(array $params = []): void
    {
        [$user, $patient] = $this->context();
        $id = (int) ($params['id'] ?? 0);
        $this->ownedAppointment($id, (int) $patient['id']);
        $input = Request::body();
        $reason = isset($input['reason']) ? mb_substr(trim((string) $input['reason']), 0, 255) : null;
        $appt = AppointmentService::cancel($id, $reason, $user, true);
        Response::success($appt, 'Appointment cancelled.');
    }

    public function appointmentTrack(array $params = []): void
    {
        [, $patient] = $this->context();
        $appt = $this->ownedAppointment((int) ($params['id'] ?? 0), (int) $patient['id']);
        Response::success($appt);
    }

    public function reports(array $params = []): void
    {
        [, $patient] = $this->context();
        Response::success(ReportService::patientReports((int) $patient['id']));
    }

    public function reportDownload(array $params = []): void
    {
        [$user, $patient] = $this->context();
        $fileId = Request::queryParam('file_id');
        ReportService::download(
            (int) ($params['id'] ?? 0),
            $fileId !== null && $fileId !== '' ? (int) $fileId : null,
            $user,
            (int) $patient['id']
        );
    }

    public function invoices(array $params = []): void
    {
        [, $patient] = $this->context();
        [$page, $perPage, $offset] = Pagination::params(10);
        $result = PaymentService::patientInvoices((int) $patient['id'], $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function invoiceShow(array $params = []): void
    {
        [, $patient] = $this->context();
        Response::success(PaymentService::invoiceDetail((int) ($params['id'] ?? 0), (int) $patient['id']));
    }

    public function payments(array $params = []): void
    {
        [, $patient] = $this->context();
        Response::success(PaymentService::patientPayments((int) $patient['id']));
    }

    public function notifications(array $params = []): void
    {
        $user = Auth::requireRole(['patient']);
        $items = Database::fetchAll(
            'SELECT id, title, message, type, read_at, created_at
             FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50',
            [(int) $user['id']]
        );
        $unread = (int) (Database::fetchOne(
            'SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at IS NULL',
            [(int) $user['id']]
        )['c'] ?? 0);
        Response::success(['items' => $items, 'unread_count' => $unread]);
    }

    public function notificationRead(array $params = []): void
    {
        $user = Auth::requireRole(['patient']);
        $id = (int) ($params['id'] ?? 0);
        $row = Database::fetchOne('SELECT id FROM notifications WHERE id = ? AND user_id = ?', [$id, (int) $user['id']]);
        if ($row === null) {
            throw new HttpException('Notification not found.', 404);
        }
        Database::execute('UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ?', [$id]);
        Response::success(null, 'Notification marked as read.');
    }

    public function notificationsReadAll(array $params = []): void
    {
        $user = Auth::requireRole(['patient']);
        Database::execute('UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL', [(int) $user['id']]);
        Response::success(null, 'All notifications marked as read.');
    }
}
