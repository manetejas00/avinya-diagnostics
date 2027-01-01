'use client';

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { Pencil, ReceiptText, Search } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatCurrency, formatDate, formatDateTime, getErrorMessage, getFieldErrors } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';
import InvoiceModal from '@/components/common/InvoiceModal';

export default function AdminPaymentsPage() {
  const { hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'invoices' ? 'invoices' : 'payments');

  const [paySearchInput, setPaySearchInput] = useState(searchParams.get('search') || '');
  const payFilters = {
    search: tab === 'payments' ? (searchParams.get('search') || '') : '',
    status: tab === 'payments' ? (searchParams.get('status') || '') : '',
    method: tab === 'payments' ? (searchParams.get('method') || '') : '',
    page: tab === 'payments' ? Math.max(1, Number(searchParams.get('page') || 1)) : 1,
  };
  const invFilters = {
    search: tab === 'invoices' ? (searchParams.get('search') || '') : '',
    status: tab === 'invoices' ? (searchParams.get('status') || '') : '',
    page: tab === 'invoices' ? Math.max(1, Number(searchParams.get('page') || 1)) : 1,
  };

  useEffect(() => {
    setPaySearchInput(searchParams.get('search') || '');
  }, [searchParams]);

  const { data: meta } = useApi('/public/meta');
  const { data: payData, loading: payLoading, error: payError, reload: reloadPay } = useApi(
    tab === 'payments' ? '/admin/payments' : null,
    { search: payFilters.search, status: payFilters.status, method: payFilters.method, page: payFilters.page, per_page: 15 }
  );
  const { data: invData, loading: invLoading, error: invError, reload: reloadInv } = useApi(
    tab === 'invoices' ? '/admin/invoices' : null,
    { search: invFilters.search, status: invFilters.status, page: invFilters.page, per_page: 15 }
  );

  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'cash', status: 'pending', reference: '', notes: '' });
  const [payErrors, setPayErrors] = useState({});
  const [payServerError, setPayServerError] = useState('');
  const [paySaving, setPaySaving] = useState(false);
  const [invoiceId, setInvoiceId] = useState(null);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams(nextTab === 'invoices' ? { tab: 'invoices' } : {}, { replace: true });
  };

  const setParam = (key, value) => {
    // Read the live URL so rapid filter changes never rebuild from a stale render closure.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    if (tab === 'invoices') next.set('tab', 'invoices');
    setSearchParams(next, { replace: true });
  };

  const openPayment = (payment) => {
    setPayTarget(payment);
    setPayForm({
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
      reference: payment.reference || '',
      notes: payment.notes || '',
    });
    setPayErrors({});
    setPayServerError('');
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    if (payForm.amount === '' || Number.isNaN(Number(payForm.amount)) || Number(payForm.amount) < 0) {
      setPayErrors({ amount: 'Enter a valid amount.' });
      return;
    }
    setPaySaving(true);
    setPayServerError('');
    try {
      await api.put(`/admin/payments/${payTarget.id}`, {
        amount: Number(payForm.amount),
        method: payForm.method,
        status: payForm.status,
        reference: payForm.reference.trim() || undefined,
        notes: payForm.notes.trim() || undefined,
      });
      toast.success('Payment updated.');
      setPayTarget(null);
      reloadPay();
    } catch (err) {
      setPayErrors(getFieldErrors(err));
      setPayServerError(getErrorMessage(err));
    } finally {
      setPaySaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Payments &amp; invoices</h1>
          <p className="page-sub">Review payment records and invoices. Staff should update payment status only after verifying receipt.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={() => (tab === 'payments' ? reloadPay() : reloadInv())}>Refresh</button>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab ${tab === 'payments' ? 'active' : ''}`} onClick={() => switchTab('payments')}>Payments</button>
        <button type="button" className={`tab ${tab === 'invoices' ? 'active' : ''}`} onClick={() => switchTab('invoices')}>Invoices</button>
      </div>

      {tab === 'payments' && (
        <>
          <div className="panel">
            <div className="panel-body">
              <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setParam('search', paySearchInput.trim()); }}>
                <div className="search-box" style={{ flex: '1 1 280px' }}>
                  <Search size={16} />
                  <input
                    className="input"
                    type="search"
                    placeholder="Search appointment ID, patient, invoice or referenceâ€¦"
                    value={paySearchInput}
                    onChange={(e) => setPaySearchInput(e.target.value)}
                    aria-label="Search payments"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pmf-status">Status</label>
                  <select id="pmf-status" className="select" value={payFilters.status} onChange={(e) => setParam('status', e.target.value)}>
                    <option value="">All statuses</option>
                    {(meta?.payment_statuses || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pmf-method">Method</label>
                  <select id="pmf-method" className="select" value={payFilters.method} onChange={(e) => setParam('method', e.target.value)}>
                    <option value="">All methods</option>
                    {(meta?.payment_methods || []).map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary">Search</button>
                {(payFilters.search || payFilters.status || payFilters.method) && (
                  <button type="button" className="btn btn-ghost" onClick={() => setSearchParams({}, { replace: true })}>Clear</button>
                )}
              </form>
            </div>
          </div>

          {payLoading && <LoadingState label="Loading paymentsâ€¦" />}
          {payError && <ErrorState error={payError} onRetry={reloadPay} />}
          {!payLoading && !payError && payData && (
            <>
              {payData.items.length === 0 ? (
                <EmptyState title="No payments found" message="Try changing the filters." />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Appointment</th>
                        <th>Patient</th>
                        <th>Invoice</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th>Reference / notes</th>
                        <th>Paid at</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {payData.items.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <Link to={`/admin/appointments/view?id=${p.appointment_id}`} className="ref-link">{p.appointment_ref}</Link>
                            <div className="cell-sub">{formatDate(p.appointment_date)}</div>
                          </td>
                          <td>{p.patient_name}<div className="cell-sub">{p.patient_mobile}</div></td>
                          <td className="mono">{p.invoice_number || 'â€”'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
                          <td>{p.method_label}</td>
                          <td><StatusBadge type="payment" status={p.status} label={p.status_label} /></td>
                          <td>
                            {p.reference || 'â€”'}
                            {p.notes && <div className="cell-sub">{p.notes}</div>}
                          </td>
                          <td>{p.paid_at ? formatDateTime(p.paid_at) : 'â€”'}</td>
                          <td>
                            {hasPermission('payments.manage') && (
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openPayment(p)}>
                                <Pencil size={13} /> Update
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pagination
                pagination={payData.pagination}
                onPageChange={(p) => {
                  const next = new URLSearchParams(window.location.search);
                  next.set('page', String(p));
                  setSearchParams(next, { replace: true });
                }}
              />
            </>
          )}
        </>
      )}

      {tab === 'invoices' && (
        <>
          <div className="panel">
            <div className="panel-body">
              <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setParam('search', paySearchInput.trim()); }}>
                <div className="search-box" style={{ flex: '1 1 280px' }}>
                  <Search size={16} />
                  <input
                    className="input"
                    type="search"
                    placeholder="Search invoice number, appointment ID, patient or mobileâ€¦"
                    value={paySearchInput}
                    onChange={(e) => setPaySearchInput(e.target.value)}
                    aria-label="Search invoices"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="invf-status">Invoice status</label>
                  <select id="invf-status" className="select" value={invFilters.status} onChange={(e) => setParam('status', e.target.value)}>
                    <option value="">All statuses</option>
                    {(meta?.payment_statuses || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary">Search</button>
                {(invFilters.search || invFilters.status) && (
                  <button type="button" className="btn btn-ghost" onClick={() => setSearchParams({ tab: 'invoices' }, { replace: true })}>Clear</button>
                )}
              </form>
            </div>
          </div>

          {invLoading && <LoadingState label="Loading invoicesâ€¦" />}
          {invError && <ErrorState error={invError} onRetry={reloadInv} />}
          {!invLoading && !invError && invData && (
            <>
              {invData.items.length === 0 ? (
                <EmptyState title="No invoices found" />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Appointment</th>
                        <th>Patient</th>
                        <th>Tests</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                        <th>Status</th>
                        <th>Issued</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {invData.items.map((inv) => (
                        <tr key={inv.id}>
                          <td className="mono cell-strong">{inv.invoice_number}</td>
                          <td>
                            <Link to={`/admin/appointments/view?id=${inv.appointment_id}`} className="ref-link">{inv.appointment_ref}</Link>
                            <div className="cell-sub">{formatDate(inv.appointment_date)}</div>
                          </td>
                          <td>{inv.patient_name}<div className="cell-sub">{inv.patient_mobile}</div></td>
                          <td style={{ maxWidth: 250 }}>{inv.tests_summary || 'â€”'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(inv.total)}</td>
                          <td><StatusBadge type="payment" status={inv.status} label={inv.status_label} /></td>
                          <td>{formatDate(inv.issued_at)}</td>
                          <td>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInvoiceId(inv.id)}>
                              <ReceiptText size={13} /> View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pagination
                pagination={invData.pagination}
                onPageChange={(p) => {
                  const next = new URLSearchParams(window.location.search);
                  next.set('page', String(p));
                  next.set('tab', 'invoices');
                  setSearchParams(next, { replace: true });
                }}
              />
            </>
          )}
        </>
      )}

      <Modal
        open={Boolean(payTarget)}
        onClose={() => !paySaving && setPayTarget(null)}
        title="Update payment record"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPayTarget(null)} disabled={paySaving}>Cancel</button>
            <button type="submit" form="admin-pay-form" className="btn btn-primary" disabled={paySaving}>
              {paySaving ? 'Savingâ€¦' : 'Save payment'}
            </button>
          </>
        }
      >
        {payTarget && (
          <form id="admin-pay-form" onSubmit={submitPayment} noValidate>
            <div className="alert alert-info">
              <span>{payTarget.appointment_ref} Â· {payTarget.patient_name} Â· {payTarget.invoice_number}</span>
            </div>
            {payServerError && <div className="alert alert-error" role="alert">{payServerError}</div>}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="ap-amount">Amount (â‚¹) *</label>
                <input id="ap-amount" type="number" step="0.01" min="0" className={`input ${payErrors.amount ? 'has-error' : ''}`} value={payForm.amount} onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))} />
                {payErrors.amount && <span className="field-error">{payErrors.amount}</span>}
              </div>
              <div className="field">
                <label htmlFor="ap-method">Method</label>
                <select id="ap-method" className="select" value={payForm.method} onChange={(e) => setPayForm((p) => ({ ...p, method: e.target.value }))}>
                  {(meta?.payment_methods || [
                    { value: 'cod', label: 'Cash on Delivery (COD)' },
                    { value: 'card', label: 'Card Payment' },
                    { value: 'online', label: 'Pay Now / Online Payment' },
                    { value: 'cash', label: 'Cash' },
                    { value: 'pay_at_lab', label: 'Pay at Lab' },
                  ]).map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ap-status">Status</label>
                <select id="ap-status" className="select" value={payForm.status} onChange={(e) => setPayForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="refunded">Refunded</option>
                </select>
                {payErrors.status && <span className="field-error">{payErrors.status}</span>}
              </div>
              <div className="field">
                <label htmlFor="ap-reference">Reference</label>
                <input id="ap-reference" className="input" value={payForm.reference} onChange={(e) => setPayForm((p) => ({ ...p, reference: e.target.value }))} maxLength={100} />
              </div>
              <div className="field span-2">
                <label htmlFor="ap-notes">Notes</label>
                <textarea id="ap-notes" className="textarea" value={payForm.notes} onChange={(e) => setPayForm((p) => ({ ...p, notes: e.target.value }))} maxLength={255} />
              </div>
            </div>
            <p className="small-muted">
              {meta?.payment_simulation
                ? 'Payment simulation mode is active for QA (PAYMENT_MODE=simulation). Updated status also updates the appointment and invoice.'
                : 'No live payment gateway is connected â€” updating the status also updates the appointment and invoice.'}
            </p>
          </form>
        )}
      </Modal>

      {invoiceId && (
        <InvoiceModal invoiceId={invoiceId} endpoint="/admin/invoices" onClose={() => setInvoiceId(null)} />
      )}
    </>
  );
}
