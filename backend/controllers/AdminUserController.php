<?php

declare(strict_types=1);

class AdminUserController
{
    public function index(array $params = []): void
    {
        Auth::requirePermission('users.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = UserService::list(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function store(array $params = []): void
    {
        $user = Auth::requirePermission('users.manage');
        $created = UserService::create(Request::body(), $user);
        Response::created($created, 'Staff user created.');
    }

    public function update(array $params = []): void
    {
        $user = Auth::requirePermission('users.manage');
        $updated = UserService::update((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($updated, 'Staff user updated.');
    }

    public function delete(array $params = []): void
    {
        $user = Auth::requirePermission('users.manage');
        UserService::delete((int) ($params['id'] ?? 0), $user);
        Response::success(null, 'Staff user deleted.');
    }

    public function resetPassword(array $params = []): void
    {
        $user = Auth::requirePermission('users.manage');
        UserService::resetPassword((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success(null, 'Password reset successfully. The user will need to sign in again.');
    }

    public function roles(array $params = []): void
    {
        Auth::requirePermission('users.view');
        Response::success(UserService::rolesWithPermissions());
    }

    public function collectionStaff(array $params = []): void
    {
        Auth::requireAnyPermission(['appointments.view', 'appointments.assign', 'samples.view', 'samples.assign']);
        Response::success(UserService::collectionStaffList());
    }

    public function collectors(array $params = []): void
    {
        Auth::requireAnyPermission(['users.view', 'appointments.view']);
        Response::success(UserService::collectorsList());
    }
}
