<?php

declare(strict_types=1);

class AdminDashboardController
{
    public function index(array $params = []): void
    {
        $user = Auth::requirePermission('dashboard.view');
        Response::success(DashboardService::forAdmin($user));
    }
}
