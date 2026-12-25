<?php

declare(strict_types=1);

class AdminPatientController
{
    public function index(array $params = []): void
    {
        Auth::requirePermission('patients.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = PatientService::listForAdmin(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function show(array $params = []): void
    {
        Auth::requirePermission('patients.view');
        Response::success(PatientService::detailForAdmin((int) ($params['id'] ?? 0)));
    }

    public function store(array $params = []): void
    {
        $user = Auth::requirePermission('patients.manage');
        $patient = PatientService::adminCreate(Request::body(), $user);
        Response::created($patient, 'Patient created successfully.');
    }

    public function update(array $params = []): void
    {
        $user = Auth::requirePermission('patients.manage');
        $patient = PatientService::adminUpdate((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($patient, 'Patient updated successfully.');
    }
}
