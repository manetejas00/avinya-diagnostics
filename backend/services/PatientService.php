<?php

declare(strict_types=1);

class PatientService
{
    public static function findByUserId(int $userId): ?array
    {
        return Database::fetchOne(
            'SELECT * FROM patients WHERE user_id = ? AND deleted_at IS NULL LIMIT 1',
            [$userId]
        );
    }

    public static function getByUserId(int $userId): array
    {
        $patient = self::findByUserId($userId);
        if ($patient === null) {
            throw new HttpException('Patient profile not found for this account.', 404);
        }
        return $patient;
    }

    public static function ensureByUserId(int $userId): array
    {
        $existing = self::findByUserId($userId);
        if ($existing !== null) {
            return $existing;
        }

        $user = Database::fetchOne(
            "SELECT u.id, u.name, u.email, u.phone
             FROM users u
             JOIN roles r ON r.id = u.role_id
             WHERE u.id = ? AND u.deleted_at IS NULL AND u.status = 'active' AND r.name = 'patient'
             LIMIT 1",
            [$userId]
        );
        $name = $user !== null ? trim((string) $user['name']) : '';
        $phone = $user !== null ? trim((string) $user['phone']) : '';
        if ($user === null || $name === '' || $phone === '') {
            throw new HttpException('Patient profile not found for this account.', 404);
        }

        $email = isset($user['email']) && $user['email'] !== '' ? $user['email'] : null;

        return Database::transaction(function () use ($userId, $name, $phone, $email): array {
            $existing = self::findByUserId($userId);
            if ($existing !== null) {
                return $existing;
            }

            try {
                $patientId = self::create([
                    'full_name' => $name,
                    'mobile' => $phone,
                    'email' => $email,
                ], $userId);
            } catch (\PDOException $e) {
                // Concurrent first requests may race on uq_patients_user; return the winner's row.
                if (($e->errorInfo[1] ?? null) === 1062 || $e->getCode() === '23000') {
                    $created = self::findByUserId($userId);
                    if ($created !== null) {
                        return $created;
                    }
                }
                throw $e;
            }
            Audit::log($userId, 'patient.profile_provisioned', 'patients', $patientId);

            $patient = self::getById($patientId);
            if ($patient === null) {
                throw new HttpException('Patient profile not found for this account.', 404);
            }
            return $patient;
        });
    }

    public static function getById(int $id): ?array
    {
        return Database::fetchOne('SELECT * FROM patients WHERE id = ? AND deleted_at IS NULL', [$id]);
    }

    /** Normalise optional string fields so blank form values become SQL NULL. */
    private static function nullableString(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $value = trim((string) $value);
        return $value === '' ? null : $value;
    }

    /** Normalise optional date fields so blank form values become SQL NULL (not ''). */
    private static function nullableDate(mixed $value): ?string
    {
        return self::nullableString($value);
    }

    public static function create(array $data, ?int $userId = null): int
    {
        return Database::insert(
            'INSERT INTO patients (user_id, full_name, mobile, email, gender, date_of_birth, address_line, city, state, pincode, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $userId,
                $data['full_name'],
                $data['mobile'],
                isset($data['email']) && $data['email'] !== '' ? strtolower((string) $data['email']) : null,
                self::nullableString($data['gender'] ?? null),
                self::nullableDate($data['date_of_birth'] ?? null),
                $data['address_line'] ?? null,
                $data['city'] ?? null,
                $data['state'] ?? null,
                $data['pincode'] ?? null,
            ]
        );
    }

    public static function updateProfile(array $user, array $input): array
    {
        $patient = self::getByUserId((int) $user['id']);

        $fullName = trim((string) ($input['full_name'] ?? $patient['full_name']));
        $mobile = trim((string) ($input['mobile'] ?? $patient['mobile']));
        $email = isset($input['email']) && $input['email'] !== '' ? strtolower(trim((string) $input['email'])) : null;

        if ($email !== null) {
            $existing = Database::fetchOne(
                'SELECT id FROM users WHERE email = ? AND id <> ?',
                [$email, (int) $user['id']]
            );
            if ($existing !== null) {
                throw new HttpException('This email address is already in use.', 422, ['email' => 'This email address is already in use.']);
            }
        }

        Database::execute(
            'UPDATE patients SET full_name = ?, mobile = ?, email = ?, gender = ?, date_of_birth = ?, address_line = ?, city = ?, state = ?, pincode = ?, updated_at = NOW()
             WHERE id = ?',
            [
                $fullName,
                $mobile,
                $email,
                self::nullableString($input['gender'] ?? $patient['gender']),
                self::nullableDate($input['date_of_birth'] ?? $patient['date_of_birth']),
                $input['address_line'] ?? $patient['address_line'],
                $input['city'] ?? $patient['city'],
                $input['state'] ?? $patient['state'],
                $input['pincode'] ?? $patient['pincode'],
                (int) $patient['id'],
            ]
        );

        Database::execute(
            'UPDATE users SET name = ?, phone = ?, email = COALESCE(?, email), updated_at = NOW() WHERE id = ?',
            [$fullName, $mobile, $email, (int) $user['id']]
        );

        Audit::log((int) $user['id'], 'patient.profile_updated', 'patients', $patient['id']);

        return self::getByUserId((int) $user['id']);
    }

    public static function listForAdmin(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['p.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(p.full_name LIKE ? OR p.mobile LIKE ? OR p.email LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like);
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne("SELECT COUNT(*) AS c FROM patients p WHERE {$whereSql}", $params)['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT p.*,
                    (SELECT COUNT(*) FROM appointments a WHERE a.patient_id = p.id AND a.deleted_at IS NULL) AS appointment_count
             FROM patients p
             WHERE {$whereSql}
             ORDER BY p.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['created_at'] = $row['created_at'];
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function detailForAdmin(int $id): array
    {
        $patient = self::getById($id);
        if ($patient === null) {
            throw new HttpException('Patient not found.', 404);
        }
        $patient['appointments'] = Database::fetchAll(
            'SELECT a.id, a.appointment_ref, a.appointment_date, a.status, a.payment_status, a.total_amount, ts.label AS time_slot
             FROM appointments a
             JOIN time_slots ts ON ts.id = a.time_slot_id
             WHERE a.patient_id = ? AND a.deleted_at IS NULL
             ORDER BY a.appointment_date DESC, a.id DESC',
            [$id]
        );
        $patient['family_members'] = self::familyList($id);
        return $patient;
    }

    public static function familyList(int $patientId): array
    {
        return Database::fetchAll(
            'SELECT id, patient_id, full_name, relation, gender, date_of_birth, mobile, created_at, updated_at
             FROM patient_family_members
             WHERE patient_id = ? AND deleted_at IS NULL
             ORDER BY id DESC',
            [$patientId]
        );
    }

    public static function familyFind(int $patientId, int $id): array
    {
        $member = Database::fetchOne(
            'SELECT * FROM patient_family_members WHERE id = ? AND patient_id = ? AND deleted_at IS NULL',
            [$id, $patientId]
        );
        if ($member === null) {
            throw new HttpException('Family member not found.', 404);
        }
        return $member;
    }

    public static function familyCreate(int $patientId, array $input): array
    {
        $id = Database::insert(
            'INSERT INTO patient_family_members (patient_id, full_name, relation, gender, date_of_birth, mobile, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $patientId,
                $input['full_name'],
                $input['relation'],
                self::nullableString($input['gender'] ?? null),
                self::nullableDate($input['date_of_birth'] ?? null),
                $input['mobile'] ?? null,
            ]
        );
        return self::familyFind($patientId, $id);
    }

    public static function familyUpdate(int $patientId, int $id, array $input): array
    {
        $member = self::familyFind($patientId, $id);
        Database::execute(
            'UPDATE patient_family_members SET full_name = ?, relation = ?, gender = ?, date_of_birth = ?, mobile = ?, updated_at = NOW()
             WHERE id = ? AND patient_id = ?',
            [
                $input['full_name'] ?? $member['full_name'],
                $input['relation'] ?? $member['relation'],
                self::nullableString($input['gender'] ?? $member['gender']),
                self::nullableDate($input['date_of_birth'] ?? $member['date_of_birth']),
                $input['mobile'] ?? $member['mobile'],
                $id,
                $patientId,
            ]
        );
        return self::familyFind($patientId, $id);
    }

    public static function familyDelete(int $patientId, int $id): void
    {
        self::familyFind($patientId, $id);
        Database::execute(
            'UPDATE patient_family_members SET deleted_at = NOW(), updated_at = NOW() WHERE id = ? AND patient_id = ?',
            [$id, $patientId]
        );
    }

    // ------------------------------------------------------------------
    // Admin patient management
    // ------------------------------------------------------------------
    private static function validatePatientFields(array $input): void
    {
        Validator::validateOrFail($input, [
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
    }

    public static function adminCreate(array $input, array $actor): array
    {
        self::validatePatientFields($input);
        $id = self::create($input);
        Audit::log((int) $actor['id'], 'patient.created', 'patients', $id, ['full_name' => $input['full_name']]);
        return self::getById($id);
    }

    public static function adminUpdate(int $id, array $input, array $actor): array
    {
        $patient = self::getById($id);
        if ($patient === null) {
            throw new HttpException('Patient not found.', 404);
        }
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
        self::validatePatientFields($merged);

        $email = $merged['email'] !== '' ? strtolower(trim((string) $merged['email'])) : null;
        if ($email !== null && !empty($patient['user_id'])) {
            $existing = Database::fetchOne('SELECT id FROM users WHERE email = ? AND id <> ?', [$email, (int) $patient['user_id']]);
            if ($existing !== null) {
                throw new HttpException('This email address is already in use.', 422, ['email' => 'Email address already in use.']);
            }
        }

        Database::execute(
            'UPDATE patients SET full_name = ?, mobile = ?, email = ?, gender = ?, date_of_birth = ?, address_line = ?, city = ?, state = ?, pincode = ?, updated_at = NOW()
             WHERE id = ?',
            [
                trim((string) $merged['full_name']),
                trim((string) $merged['mobile']),
                $email,
                $merged['gender'] !== '' ? $merged['gender'] : null,
                $merged['date_of_birth'] !== '' ? $merged['date_of_birth'] : null,
                $merged['address_line'] !== '' ? $merged['address_line'] : null,
                $merged['city'] !== '' ? $merged['city'] : null,
                $merged['state'] !== '' ? $merged['state'] : null,
                $merged['pincode'] !== '' ? $merged['pincode'] : null,
                $id,
            ]
        );

        if (!empty($patient['user_id'])) {
            Database::execute(
                'UPDATE users SET name = ?, phone = ?, email = COALESCE(?, email), updated_at = NOW() WHERE id = ?',
                [trim((string) $merged['full_name']), trim((string) $merged['mobile']), $email, (int) $patient['user_id']]
            );
        }

        Audit::log((int) $actor['id'], 'patient.updated', 'patients', $id);
        return self::getById($id);
    }
}
