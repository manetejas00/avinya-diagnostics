<?php

declare(strict_types=1);

class AuthController
{
    public function bootstrapSuperAdmin(array $params = []): void
    {
        RateLimiter::guard('bootstrap-super-admin:' . Request::ip(), 5, 900, 1800);

        $configuredSecret = Env::get('ADMIN_BOOTSTRAP_SECRET');
        if ($configuredSecret === null || strlen($configuredSecret) < 32) {
            throw new HttpException('Super Admin bootstrap is unavailable.', 503);
        }

        $input = Request::body();
        $providedSecret = $input['bootstrap_secret'] ?? null;
        if (!is_string($providedSecret) || !hash_equals($configuredSecret, $providedSecret)) {
            throw new HttpException('Bootstrap authentication failed.', 403);
        }

        Validator::validateOrFail($input, [
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:190',
            'phone' => 'string|max:20',
            'password' => 'required|string|min:12|max:72|confirmed',
        ]);

        $name = trim((string) $input['name']);
        $email = strtolower(trim((string) $input['email']));
        $phone = isset($input['phone']) ? trim((string) $input['phone']) : null;
        if ($name === '') {
            throw new HttpException('The supplied data is invalid.', 422);
        }
        if (strlen((string) $input['password']) > 72) {
            throw new HttpException('The supplied data is invalid.', 422);
        }

        try {
            $user = Database::transaction(function () use ($input, $name, $email, $phone): array {
                // This row lock serializes bootstrap attempts even when no admin exists yet.
                $role = Database::fetchOne(
                    "SELECT id FROM roles WHERE name = 'super_admin' FOR UPDATE"
                );
                if ($role === null) {
                    throw new HttpException('Super Admin bootstrap is unavailable.', 503);
                }

                if (Database::fetchOne('SELECT id FROM users WHERE email = ? LIMIT 1', [$email]) !== null) {
                    throw new HttpException('This email address cannot be used.', 409);
                }
                $existingAdmin = Database::fetchOne(
                    "SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
                     WHERE r.name = 'super_admin' AND u.status = 'active'
                       AND u.is_demo = 0 AND u.deleted_at IS NULL LIMIT 1"
                );
                if ($existingAdmin !== null) {
                    throw new HttpException('Super Admin bootstrap has already been completed.', 409);
                }

                $userId = Database::insert(
                    "INSERT INTO users (role_id, name, email, phone, password_hash, status, is_demo, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, 'active', 0, NOW(), NOW())",
                    [
                        (int) $role['id'],
                        $name,
                        $email,
                        $phone,
                        password_hash((string) $input['password'], PASSWORD_BCRYPT),
                    ]
                );
                Database::execute(
                    'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address, user_agent, metadata, created_at)
                     VALUES (NULL, ?, ?, ?, ?, ?, ?, NOW())',
                    [
                        'auth.super_admin_bootstrapped',
                        'users',
                        (string) $userId,
                        Request::ip(),
                        Request::userAgent(),
                        json_encode(['role' => 'super_admin'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ]
                );

                return [
                    'id' => $userId,
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'role' => 'super_admin',
                    'status' => 'active',
                ];
            });
        } catch (HttpException $e) {
            throw $e;
        } catch (Throwable $e) {
            Logger::error('Super Admin bootstrap failed.');
            throw new HttpException('Super Admin bootstrap is unavailable.', 503);
        }

        Response::created(['user' => $user], 'Super Admin account created successfully.');
    }

    private static function userPayload(int $userId): array
    {
        $user = Database::fetchOne(
            'SELECT u.id, u.name, u.email, u.phone, u.role_id, r.name AS role_name, r.label AS role_label,
                    u.is_demo, u.status, u.last_login_at, u.created_at
             FROM users u
             JOIN roles r ON r.id = u.role_id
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

    /**
     * Single-use-equivalent signed handoff from the NGO central admin panel.
     * Verifies HMAC with SHARED_ADMIN_API_SECRET (min 32 chars, 90s TTL) and
     * never auto-provisions users: an active Diagnostics staff account with the
     * matching email must already exist.
     */
    public function sharedHandoff(array $params = []): void
    {
        $secret = (string) (getenv('SHARED_ADMIN_API_SECRET') ?: ($_ENV['SHARED_ADMIN_API_SECRET'] ?? ''));
        $sharedEnabled = strtolower((string) (getenv('SHARED_DB_ENABLED') ?: ($_ENV['SHARED_DB_ENABLED'] ?? ''))) === 'true';
        if (!$sharedEnabled || strlen($secret) < 32) {
            throw new HttpException('Shared admin handoff is unavailable.', 503);
        }

        $token = (string) (Request::body()['sharedToken'] ?? '');
        $parts = explode('.', $token);
        if (count($parts) !== 2) {
            throw new HttpException('Invalid handoff token.', 401);
        }
        [$payload, $signature] = $parts;
        $expected = rtrim(strtr(base64_encode(hash_hmac('sha256', $payload, $secret, true)), '+/', '-_'), '=');
        if (!hash_equals($expected, $signature)) {
            throw new HttpException('Invalid handoff signature.', 401);
        }
        $claims = json_decode((string) base64_decode(strtr($payload, '-_', '+/'), true), true);
        if (!is_array($claims) || empty($claims['email']) || empty($claims['exp']) || (int) $claims['exp'] < time()) {
            throw new HttpException('Handoff token expired or malformed.', 401);
        }

        $email = strtolower(trim((string) $claims['email']));
        $user = Database::fetchOne(
            'SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id
             WHERE u.email = ? AND u.status = \'active\' AND u.deleted_at IS NULL LIMIT 1',
            [$email]
        );
        if ($user === null || !in_array($user['role_name'], Constants::STAFF_ROLES, true)) {
            throw new HttpException('No authorised Diagnostics staff account matches this administrator.', 403);
        }

        $issued = TokenService::issue((int) $user['id']);
        Audit::log((int) $user['id'], 'auth.shared_handoff', 'users', (int) $user['id'], ['from_site' => 'ngo']);
        Response::success([
            'user' => self::userPayload((int) $user['id']),
            'token' => $issued['token'],
            'token_expires_at' => $issued['expires_at'],
        ], 'Shared administrator session established.');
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
