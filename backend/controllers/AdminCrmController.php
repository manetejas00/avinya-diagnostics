<?php

declare(strict_types=1);

class AdminCrmController
{
    public function meta(array $params = []): void
    {
        Auth::requirePermission('crm.view');
        Response::success(CrmService::meta());
    }

    public function summary(array $params = []): void
    {
        Auth::requirePermission('crm.view');
        Response::success(CrmService::summary());
    }

    public function leads(array $params = []): void
    {
        Auth::requirePermission('crm.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = CrmService::listLeads(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function leadShow(array $params = []): void
    {
        Auth::requirePermission('crm.view');
        Response::success(CrmService::leadDetail((int) ($params['id'] ?? 0)));
    }

    public function leadStore(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        $lead = CrmService::createLead(Request::body(), $user);
        Response::created($lead, 'Lead created.');
    }

    public function leadUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        $lead = CrmService::updateLead((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($lead, 'Lead updated.');
    }

    public function leadDelete(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        CrmService::deleteLead((int) ($params['id'] ?? 0), $user);
        Response::success(null, 'Lead deleted.');
    }

    public function leadConvert(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        $lead = CrmService::convertLead((int) ($params['id'] ?? 0), $user);
        Response::success($lead, 'Lead converted to a patient record.');
    }

    public function activityStore(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        $lead = CrmService::createActivity((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($lead, 'Activity saved.');
    }

    public function activities(array $params = []): void
    {
        Auth::requirePermission('crm.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = CrmService::listActivities(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function activityComplete(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        $activity = CrmService::completeActivity((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($activity, 'Activity marked as completed.');
    }

    public function activityDelete(array $params = []): void
    {
        $user = Auth::requirePermission('crm.manage');
        CrmService::deleteActivity((int) ($params['id'] ?? 0), $user);
        Response::success(null, 'Activity deleted.');
    }
}
