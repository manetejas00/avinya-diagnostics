<?php

declare(strict_types=1);

/**
 * Versioned server-to-server integration API for the Avinya Care Foundation.
 * Authenticated with a shared server-only key (X-Integration-Key header).
 * Exposes sanitized public catalogue data only — never patients, reports,
 * payments or internal margin/B2B pricing fields.
 */
class IntegrationController
{
    private static function authorize(): void
    {
        $configured = trim((string) (Env::get('INTEGRATION_API_KEY', '') ?? ''));
        if ($configured === '') {
            throw new HttpException('Integration API is not configured.', 503);
        }
        $provided = trim((string) ($_SERVER['HTTP_X_INTEGRATION_KEY'] ?? ''));
        if ($provided === '') {
            $auth = trim((string) ($_SERVER['HTTP_AUTHORIZATION'] ?? ''));
            if (stripos($auth, 'Bearer ') === 0) {
                $provided = trim(substr($auth, 7));
            }
        }
        if ($provided === '' || !hash_equals($configured, $provided)) {
            throw new HttpException('Unauthorized integration request.', 401);
        }
        RateLimiter::guard('integration:' . Request::ip(), 120, 60, 60);
    }

    public function health(array $params = []): void
    {
        self::authorize();
        Response::success([
            'service' => 'avinya-diagnostics',
            'version' => 'v1',
            'status' => 'ok',
            'time' => date('c'),
        ]);
    }

    public function tests(array $params = []): void
    {
        self::authorize();
        $result = TestService::publicTests([], 1, 60, 0);
        $tests = array_map(static function (array $t): array {
            return [
                'id' => (int) ($t['id'] ?? 0),
                'name' => (string) ($t['name'] ?? ''),
                'category' => (string) ($t['category_name'] ?? $t['category'] ?? ''),
                'description' => (string) ($t['description'] ?? ''),
                'price' => isset($t['price']) ? (float) $t['price'] : null,
                'sample_type' => (string) ($t['sample_type'] ?? ''),
                'report_turnaround_hours' => isset($t['report_turnaround_hours']) ? (int) $t['report_turnaround_hours'] : null,
                'home_collection_available' => !empty($t['home_collection_available']),
            ];
        }, $result['items'] ?? []);
        Response::success([
            'source' => 'avinya-diagnostics',
            'version' => 'v1',
            'updated_at' => date('c'),
            'tests' => $tests,
            'count' => count($tests),
        ]);
    }

    public function packages(array $params = []): void
    {
        self::authorize();
        $packages = array_map(static function (array $p): array {
            return [
                'id' => (int) ($p['id'] ?? 0),
                'name' => (string) ($p['name'] ?? ''),
                'slug' => (string) ($p['slug'] ?? ''),
                'description' => (string) ($p['description'] ?? ''),
                'price' => isset($p['price']) ? (float) $p['price'] : null,
                'test_count' => (int) ($p['test_count'] ?? 0),
                'report_turnaround_hours' => isset($p['report_turnaround_hours']) ? (int) $p['report_turnaround_hours'] : null,
                'home_collection_available' => !empty($p['home_collection_available']),
            ];
        }, TestService::publicPackages());
        Response::success([
            'source' => 'avinya-diagnostics',
            'version' => 'v1',
            'updated_at' => date('c'),
            'packages' => $packages,
            'count' => count($packages),
        ]);
    }
}
