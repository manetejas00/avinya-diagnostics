<?php

declare(strict_types=1);

class AuthController
{
    private static function userPayload(int $userId): array
    {
        $user = Database::fetchOne(
            'SELECT u.id, u.name, u.email, u.phone, u.role_id, u.test_center_id, r.name AS role_name, r.label AS role_label,
                    tc.name AS test_center_name, u.is_demo, u.status, u.last_login_at, u.created_at
             FROM users u
             JOIN roles r ON r.id = u.role_id
             LEFT JOIN test_centers tc ON tc.id = u.test_center_id AND tc.deleted_at IS NULL
             WHERE u.id = ? AND u.deleted_at IS NULL',
            [$userId]
        );
        if ($user === null) {
            throw new HttpException('User account not found.', 404);
        }
        $permissions = Database::fetchAll(
            'SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?',
            [(int) $user['role_id']]
        );
        $user['permissions'] = array_values(array_column($permissions, 'code'));
        $patientId = null;
        if ($user['role_name'] === 'patient') {
            $patient = Database::fetchOne('SELECT id FROM patients WHERE user_id = ? AND deleted_at IS NULL', [$userId]);
            $patientId = $patient !== null ? (int) $patient['id'] : null;
        }
        $user['patient_id'] = $patientId;
        return $user;
    }

    public function register(array $params = []): void
    {
        RateLimiter::guard('register:' . Request::ip(), 10, 600, 600);

        $input = Request::body();
        Validator::validateOrFail($input, [
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:190',
            'mobile' => 'required|regex:/^[0-9+\-\s]{7,20}$/',
            'password' => 'required|string|min:8|max:100|confirmed',
            'gender' => 'in:male,female,other',
            'date_of_birth' => 'date',
        ]);

        $email = strtolower(trim((string) $input['email']));
        $existing = Database::fetchOne('SELECT id FROM users WHERE email = ?', [$email]);
        if ($existing !== null) {
            throw new HttpException('This email address is already registered.', 422, ['email' => 'This email address is already registered.']);
        }

        $patientRole = Database::fetchOne("SELECT id FROM roles WHERE name = 'patient'");
        if ($patientRole === null) {
            throw new HttpException('Patient role is not configured.', 500);
        }

        $name = trim((string) $input['name']);
        $mobile = trim((string) $input['mobile']);

        [$userId, $patientId] = Database::transaction(function () use ($input, $patientRole, $email, $name, $mobile): array {
            $userId = Database::insert(
                'INSERT INTO users (role_id, name, email, phone, password_hash, status, is_demo, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, 0, NOW(), NOW())',
                [
                    (int) $patientRole['id'],
                    $name,
                    $email,
                    $mobile,
                    password_hash((string) $input['password'], PASSWORD_BCRYPT),
                    'active',
                ]
            );
            $patientId = PatientService::create([
                'full_name' => $name,
                'mobile' => $mobile,
                'email' => $email,
                'gender' => $input['gender'] ?? null,
                'date_of_birth' => $input['date_of_birth'] ?? null,
            ], $userId);
            return [$userId, $patientId];
        });

        $token = TokenService::issue($userId);
        Audit::log($userId, 'auth.registered', 'users', $userId, ['patient_id' => $patientId]);

        Response::created([
            'user' => self::userPayload($userId),
            'token' => $token['token'],
            'token_expires_at' => $token['expires_at'],
        ], 'Account created successfully.');
    }

    public function login(array $params = []): void
    {
        $input = Request::body();
        Validator::validateOrFail($input, [
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $email = strtolower(trim((string) $input['email']));
        $rateKey = 'login:' . Request::ip() . ':' . sha1($email);
        RateLimiter::guard($rateKey, 5, 900, 900);

        $user = Database::fetchOne(
            'SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id
             WHERE u.email = ? AND u.deleted_at IS NULL LIMIT 1',
            [$email]
        );

        if ($user === null || !password_verify((string) $input['password'], (string) $user['password_hash'])) {
            Audit::log($user['id'] ?? null, 'auth.login_failed', 'users', $user['id'] ?? null, ['email' => $email]);
            throw new HttpException('Invalid email or password.', 401);
        }

        if ($user['status'] !== 'active') {
            throw new HttpException('Your account is inactive. Please contact the laboratory administrator.', 403);
        }

        RateLimiter::clear($rateKey);

        Database::execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [(int) $user['id']]);
        $token = TokenService::issue((int) $user['id']);
        Audit::log((int) $user['id'], 'auth.login', 'users', (int) $user['id']);

        Response::success([
            'user' => self::userPayload((int) $user['id']),
            'token' => $token['token'],
            'token_expires_at' => $token['expires_at'],
        ], 'Signed in successfully.');
    }

    public function logout(array $params = []): void
    {
        $user = Auth::requireUser();
        $raw = Request::bearerToken();
        if ($raw !== null) {
            TokenService::revoke($raw);
        }
        Audit::log((int) $user['id'], 'auth.logout', 'users', (int) $user['id']);
        Response::success(null, 'Signed out successfully.');
    }

    public function me(array $params = []): void
    {
        $user = Auth::requireUser();
        Response::success(self::userPayload((int) $user['id']));
    }

    public function changePassword(array $params = []): void
    {
        $user = Auth::requireUser();
        $input = Request::body();
        Validator::validateOrFail($input, [
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|max:100|confirmed',
        ]);

        $row = Database::fetchOne('SELECT password_hash FROM users WHERE id = ?', [(int) $user['id']]);
        if ($row === null || !password_verify((string) $input['current_password'], (string) $row['password_hash'])) {
            throw new HttpException('Your current password is incorrect.', 422, ['current_password' => 'Current password is incorrect.']);
        }

        Database::transaction(function () use ($user, $input): void {
            Database::execute(
                'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
                [password_hash((string) $input['password'], PASSWORD_BCRYPT), (int) $user['id']]
            );
            TokenService::revokeAllForUser((int) $user['id']);
        });

        $token = TokenService::issue((int) $user['id']);
        Audit::log((int) $user['id'], 'auth.password_changed', 'users', (int) $user['id']);

        Response::success([
            'user' => self::userPayload((int) $user['id']),
            'token' => $token['token'],
            'token_expires_at' => $token['expires_at'],
        ], 'Password updated successfully.');
    }
}
