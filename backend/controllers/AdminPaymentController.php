<?php

declare(strict_types=1);

class AdminPaymentController
{
    public function payments(array $params = []): void
    {
        Auth::requirePermission('payments.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = PaymentService::listPayments(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function updatePayment(array $params = []): void
    {
        $user = Auth::requirePermission('payments.manage');
        $payment = PaymentService::updatePayment((int) ($params['id'] ?? 0), Request::body(), $user);
        Response::success($payment, 'Payment record updated.');
    }

    public function invoices(array $params = []): void
    {
        Auth::requirePermission('payments.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = PaymentService::listInvoices(Request::query(), $page, $perPage, $offset);
        Response::paginated($result['items'], $result['pagination']);
    }

    public function invoiceShow(array $params = []): void
    {
        Auth::requirePermission('payments.view');
        Response::success(PaymentService::invoiceDetail((int) ($params['id'] ?? 0)));
    }
}
