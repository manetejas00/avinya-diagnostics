<?php

declare(strict_types=1);

class AdminTestCenterController
{
    public function index(array $params = []): void
    {
        Auth::requirePermission('centers.view');
        Response::success(TestCenterService::adminList());
    }

    public function store(array $params = []): void
    {
        $user = Auth::requirePermission('centers.manage');
        $center = TestCenterService::create(Request::body(), $user);
        Response::created($center, 'Test center created.');
    }

    public function update(array $params = []): void
    {
        $user = Auth::requirePermission('centers.manage');
        $center = TestCenterService::update((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($center, 'Test center updated.');
    }

    public function delete(array $params = []): void
    {
        $user = Auth::requirePermission('centers.manage');
        TestCenterService::delete((int) ($params['id'] ?? 0), $user);
        Response::success(null, 'Test center deleted.');
    }
}
