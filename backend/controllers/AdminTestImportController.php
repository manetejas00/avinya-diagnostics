<?php

declare(strict_types=1);

class AdminTestImportController
{
    private function requireImportAccess(): array
    {
        $user = Auth::requirePermission('tests.manage');
        Auth::requirePermission('pricing.manage', $user);
        return $user;
    }

    private function requireUploadedFile(): array
    {
        $files = Request::files();
        $file = $files['file'] ?? null;
        if (!is_array($file)) {
            throw new HttpException('Please choose a CSV or Excel (.xlsx) file to upload.', 422, ['file' => 'No file was uploaded.']);
        }
        return $file;
    }

    public function template(array $params = []): void
    {
        Auth::requirePermission('tests.manage');
        $format = strtolower((string) (Request::queryParam('format') ?? 'csv'));
        $file = TestImportService::template($format);
        $this->streamDownload($file['filename'], $file['mime'], $file['content']);
    }

    public function preview(array $params = []): void
    {
        $this->requireImportAccess();
        $file = $this->requireUploadedFile();
        $result = TestImportService::preview($file, Request::body());
        Response::success($result, 'File validated. Review the preview before importing.');
    }

    public function import(array $params = []): void
    {
        $user = $this->requireImportAccess();
        RateLimiter::guard('test-import:' . (int) $user['id'], 30, 600, 600);
        $file = $this->requireUploadedFile();
        $result = TestImportService::import($file, Request::body(), $user);
        $message = sprintf(
            'Import complete: %d imported, %d updated, %d skipped, %d failed.',
            $result['imported_count'],
            $result['updated_count'],
            $result['skipped_count'],
            $result['failed_count']
        );
        Response::success($result, $message);
    }

    public function history(array $params = []): void
    {
        Auth::requirePermission('tests.manage');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = TestImportService::history($page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function errorReport(array $params = []): void
    {
        Auth::requirePermission('tests.manage');
        $report = TestImportService::errorReportCsv((int) ($params['id'] ?? 0));
        $this->streamDownload($report['filename'], 'text/csv; charset=utf-8', $report['content']);
    }

    private function streamDownload(string $filename, string $mime, string $content): void
    {
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        http_response_code(200);
        header('Content-Type: ' . $mime);
        header('Content-Disposition: attachment; filename="' . str_replace('"', '', $filename) . '"');
        header('Content-Length: ' . strlen($content));
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: no-store');
        echo $content;
        exit;
    }
}
