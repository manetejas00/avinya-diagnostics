<?php

declare(strict_types=1);

class AdminReportController
{
    public function index(array $params = []): void
    {
        Auth::requirePermission('reports.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = ReportService::listAdmin(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function show(array $params = []): void
    {
        Auth::requirePermission('reports.view');
        Response::success(ReportService::detail((int) ($params['id'] ?? 0)));
    }

    public function upload(array $params = []): void
    {
        $user = Auth::requirePermission('reports.manage');
        $files = Request::files();
        $file = $files['file'] ?? null;
        if (!is_array($file)) {
            throw new HttpException('Please choose a PDF report file to upload.', 422, ['file' => 'No file was uploaded.']);
        }
        $report = ReportService::upload((int) ($params['id'] ?? 0), $file, $user);
        Response::success($report, 'Report uploaded successfully.');
    }

    public function verify(array $params = []): void
    {
        $user = Auth::requirePermission('reports.verify');
        $report = ReportService::verify((int) ($params['id'] ?? 0), $user);
        Response::success($report, 'Report verified.');
    }

    public function publish(array $params = []): void
    {
        $user = Auth::requirePermission('reports.publish');
        $report = ReportService::publish((int) ($params['id'] ?? 0), $user);
        Response::success($report, 'Report published to the patient account.');
    }

    public function deliver(array $params = []): void
    {
        $user = Auth::requirePermission('reports.publish');
        $report = ReportService::deliver((int) ($params['id'] ?? 0), $user);
        Response::success($report, 'Report marked as delivered.');
    }

    public function download(array $params = []): void
    {
        $user = Auth::requirePermission('reports.view');
        $fileId = isset($params['fileId']) ? (int) $params['fileId'] : null;
        ReportService::download((int) ($params['id'] ?? 0), $fileId, $user, null);
    }
}
