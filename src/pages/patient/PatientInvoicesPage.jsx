import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ReceiptText } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { formatCurrency, formatDate, formatDateTime } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import InvoiceModal from '../../components/common/InvoiceModal';

export default function PatientInvoicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const { data, loading, error, reload } = useApi('/patient/invoices', { page, per_page: 8 });
  const { data: payments } = useApi('/patient/payments');
  const [invoiceId, setInvoiceId] = useState(null);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Invoices &amp; payments</h1>
          <p className="page-sub">View invoice details for your appointments and review recorded payment entries.</p>
        </div>
      </div>

      {loading && <LoadingState label="Loading invoices…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No invoices yet" message="An invoice is created automatically when you book an appointment." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Appointment</th>
                    <th>Date</th>
                    <th>Tests</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th>Status</th>
                    <th>Payment mode</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((inv) => (
                    <tr key={inv.id}>
                      <td><span className="cell-strong mono">{inv.invoice_number}</span></td>
                      <td><span className="ref-link">{inv.appointment_ref}</span></td>
                      <td>
                        {formatDate(inv.appointment_date)}
                        <div className="cell-sub">Issued {formatDate(inv.issued_at)}</div>
                      </td>
                      <td style={{ maxWidth: 240 }}>{inv.tests_summary || '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(inv.total)}</td>
                      <td><StatusBadge type="payment" status={inv.status} label={inv.status_label} /></td>
                      <td>{inv.payment_method_label || '—'}</td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInvoiceId(inv.id)}>
                          <ReceiptText size={14} /> View invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={data.pagination} onPageChange={(p) => setSearchParams({ page: String(p) }, { replace: true })} />
        </>
      )}

      {Array.isArray(payments) && payments.length > 0 && (
        <div className="panel">
          <div className="panel-head"><h2>Payment records</h2></div>
          <div className="panel-body" style={{ padding: 0 }}>
            <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment</th>
                    <th>Invoice</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Reference / notes</th>
                    <th>Paid at</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td><span className="ref-link">{p.appointment_ref}</span><div className="cell-sub">{formatDate(p.appointment_date)}</div></td>
                      <td className="mono">{p.invoice_number || '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
                      <td>{p.method_label}</td>
                      <td><StatusBadge type="payment" status={p.status} label={p.status_label} /></td>
                      <td>{p.reference || p.notes || '—'}</td>
                      <td>{p.paid_at ? formatDateTime(p.paid_at) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {invoiceId && (
        <InvoiceModal invoiceId={invoiceId} endpoint="/patient/invoices" onClose={() => setInvoiceId(null)} />
      )}
    </>
  );
}
