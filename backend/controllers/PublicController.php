<?php

declare(strict_types=1);

class PublicController
{
    /**
     * Public forms, cart checkouts and tracking were retired in favour of
     * dynamic WhatsApp enquiry links (no prices in outgoing messages).
     */
    public function retiredEnquiry(array $params = []): void
    {
        http_response_code(410);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'status' => 'error',
            'code' => 'RETIRED_PUBLIC_ENQUIRY',
            'message' => 'Public forms, bookings, payments and tracking have been replaced by WhatsApp enquiries.',
            'whatsappUrl' => 'https://wa.me/917447441116?text=' . rawurlencode('Hello Avinya Diagnostics, I would like to enquire about a diagnostic test or service.'),
        ]);
    }

    public function health(array $params = []): void
    {
        Database::fetchOne('SELECT 1 AS ok');
        Response::success([
            'status' => 'ok',
            'time' => date('c'),
            'php_version' => PHP_VERSION,
        ], 'API is healthy.');
    }

    public function home(array $params = []): void
    {
        $popular = TestService::publicTests(['popular' => 1], 1, 6, 0);
        if ($popular['items'] === []) {
            // No tests flagged as popular yet — fall back to the active catalogue
            // so the home page never renders empty placeholder cards.
            $popular = TestService::publicTests([], 1, 6, 0);
        }
        $packages = TestService::publicPackages();
        $popularPackages = array_slice(array_values(array_filter($packages, static fn ($p) => (int) $p['is_popular'] === 1)), 0, 3);
        $faqs = array_slice(TestService::publicFaqs(), 0, 6);

        Response::success([
            'settings' => SettingsService::publicSettings(),
            'categories' => TestService::publicCategories(),
            'popular_tests' => $popular['items'],
            'packages' => array_slice($packages, 0, 6),
            'popular_packages' => $popularPackages,
            'faqs' => $faqs,
        ]);
    }

    public function categories(array $params = []): void
    {
        Response::success(TestService::publicCategories());
    }

    public function tests(array $params = []): void
    {
        [$page, $perPage, $offset] = Pagination::params(12);
        $result = TestService::publicTests(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function test(array $params = []): void
    {
        Response::success(TestService::publicTest((int) ($params['id'] ?? 0)));
    }

    public function packages(array $params = []): void
    {
        Response::success(TestService::publicPackages());
    }

    public function package(array $params = []): void
    {
        Response::success(TestService::publicPackage((string) ($params['id'] ?? '')));
    }

    public function faqs(array $params = []): void
    {
        Response::success(TestService::publicFaqs());
    }

    public function timeSlots(array $params = []): void
    {
        $date = (string) (Request::queryParam('date') ?? date('Y-m-d'));
        Response::success(SettingsService::slotAvailability($date));
    }

    public function contact(array $params = []): void
    {
        RateLimiter::guard('contact:' . Request::ip(), 5, 600, 600);
        $result = SettingsService::createContactMessage(Request::body());
        Response::created($result, $result['message']);
    }

    public function cartValidate(array $params = []): void
    {
        RateLimiter::guard('cart:' . Request::ip(), 60, 60, 60);
        $input = Request::body();
        $testIds = $input['test_ids'] ?? [];
        $packageIds = $input['package_ids'] ?? [];
        if (!is_array($testIds) || !is_array($packageIds)) {
            throw new HttpException('Cart items are invalid.', 422, ['items' => 'Invalid cart items.']);
        }
        if (count($testIds) > 50 || count($packageIds) > 20) {
            throw new HttpException('Too many items in the cart.', 422, ['items' => 'Please reduce the number of items in the cart.']);
        }
        Response::success(TestService::publicCartQuote($testIds, $packageIds));
    }

    public function track(array $params = []): void
    {
        RateLimiter::guard('track:' . Request::ip(), 30, 300, 300);
        $ref = (string) ($params['ref'] ?? '');
        $mobile = (string) (Request::queryParam('mobile') ?? '');
        Response::success(AppointmentService::publicTracking($ref, $mobile));
    }

    public function meta(array $params = []): void
    {
        $pairs = static function (array $map): array {
            $out = [];
            foreach ($map as $value => $label) {
                $out[] = ['value' => $value, 'label' => $label];
            }
            return $out;
        };

        Response::success([
            'appointment_statuses' => $pairs(Constants::APPOINTMENT_STATUSES),
            'appointment_flow' => $pairs(Constants::TRACKING_FLOW),
            'sample_statuses' => $pairs(Constants::SAMPLE_COLLECTION_STATUSES),
            'lab_sample_statuses' => $pairs(Constants::LAB_SAMPLE_STATUSES),
            'report_statuses' => $pairs(Constants::REPORT_STATUSES),
            'payment_methods' => $pairs(Constants::PAYMENT_METHODS),
            'payment_statuses' => $pairs(Constants::PAYMENT_STATUSES),
            'payment_simulation' => PaymentService::isSimulationMode(),
            'payment_mode' => PaymentService::mode(),
            'collection_methods' => $pairs(Constants::COLLECTION_METHODS),
            'roles' => $pairs(Constants::ROLES),
            'settings' => SettingsService::publicSettings(),
        ]);
    }
}
