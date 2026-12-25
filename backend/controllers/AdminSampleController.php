<?php

declare(strict_types=1);

class AdminSampleController
{
    private function staffRestriction(array $user): ?int
    {
        if ($user['role_name'] === 'collection_staff') {
            return AppointmentService::findCollectionStaffProfileIdForUser((int) $user['id']) ?? 0;
        }
        return null;
    }

    public function index(array $params = []): void
    {
        $user = Auth::requirePermission('samples.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = SampleService::listAdmin(Request::query(), $page, $perPage, $offset, $this->staffRestriction($user));
        Response::paginated($result['items'], $result['pagination']);
    }

    public function show(array $params = []): void
    {
        $user = Auth::requirePermission('samples.view');
        $sample = SampleService::detail((int) ($params['id'] ?? 0));
        if ($user['role_name'] === 'collection_staff') {
            $ownId = AppointmentService::findCollectionStaffProfileIdForUser((int) $user['id']);
            if ($ownId === null || (int) ($sample['staff_id'] ?? 0) !== $ownId) {
                throw new HttpException('You can only view sample collections assigned to you.', 403);
            }
        }
        Response::success($sample);
    }

    public function assign(array $params = []): void
    {
        $user = Auth::requirePermission('samples.assign');
        $input = Request::body();
        Validator::validateOrFail($input, [
            'staff_id' => 'required|integer',
            'note' => 'max:255',
        ]);
        $note = isset($input['note']) ? trim((string) $input['note']) : null;
        $sample = SampleService::assign((int) ($params['id'] ?? 0), (int) $input['staff_id'], $note, $user);
        Response::success($sample, 'Collection staff assigned.');
    }

    public function status(array $params = []): void
    {
        $user = Auth::requirePermission('samples.update');
        $input = Request::body();
        Validator::validateOrFail($input, [
            'status' => 'required|in:' . implode(',', array_keys(Constants::SAMPLE_COLLECTION_STATUSES)),
            'note' => 'max:255',
            'handover_notes' => 'max:1000',
        ]);
        $note = isset($input['note']) ? trim((string) $input['note']) : null;
        $handoverNotes = isset($input['handover_notes']) && trim((string) $input['handover_notes']) !== '' ? trim((string) $input['handover_notes']) : null;
        $sample = SampleService::updateStatus((int) ($params['id'] ?? 0), (string) $input['status'], $note, $user, $handoverNotes);
        Response::success($sample, 'Sample status updated.');
    }
}
