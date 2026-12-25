<?php

declare(strict_types=1);

class AdminSettingsController
{
    public function show(array $params = []): void
    {
        Auth::requirePermission('settings.view');
        Response::success(SettingsService::adminSettings());
    }

    public function update(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $settings = SettingsService::updateSettings(Request::body(), $user);
        Response::success($settings, 'Settings saved.');
    }

    public function contactMessages(array $params = []): void
    {
        Auth::requirePermission('contact.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = SettingsService::adminContactMessages(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function contactMessageUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('contact.manage');
        $input = Request::body();
        Validator::validateOrFail($input, ['status' => 'required|in:new,read,resolved']);
        $message = SettingsService::updateContactMessageStatus((int) ($params['id'] ?? 0), (string) $input['status'], $user);
        Response::success($message, 'Message status updated.');
    }

    public function faqs(array $params = []): void
    {
        Auth::requirePermission('settings.view');
        Response::success(SettingsService::adminFaqs());
    }

    public function faqStore(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $faq = SettingsService::faqCreate(Request::body());
        Audit::log((int) $user['id'], 'faq.created', 'faqs', $faq['id']);
        Response::created($faq, 'FAQ created.');
    }

    public function faqUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $id = (int) ($params['id'] ?? 0);
        $faq = SettingsService::faqUpdate($id, Request::body());
        Audit::log((int) $user['id'], 'faq.updated', 'faqs', $id);
        Response::success($faq, 'FAQ updated.');
    }

    public function faqDelete(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $id = (int) ($params['id'] ?? 0);
        SettingsService::faqDelete($id);
        Audit::log((int) $user['id'], 'faq.deleted', 'faqs', $id);
        Response::success(null, 'FAQ deleted.');
    }

    public function blockedDates(array $params = []): void
    {
        Auth::requirePermission('settings.view');
        Response::success(SettingsService::blockedDates());
    }

    public function blockedDateStore(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $created = SettingsService::createBlockedDate(Request::body(), $user);
        Response::created($created, 'Date marked unavailable.');
    }

    public function blockedDateDelete(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        SettingsService::deleteBlockedDate((int) ($params['id'] ?? 0), $user);
        Response::success(null, 'Blocked date removed.');
    }

    public function auditLogs(array $params = []): void
    {
        Auth::requirePermission('audit.view');
        [$page, $perPage, $offset] = Pagination::params(25);
        $result = SettingsService::auditLogs(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }
}
