import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi';
import { formatCurrency, formatDate } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { TRACKING_COMING_SOON } from '../../lib/features';

export default function PatientAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const { data: meta } = useApi('/public/meta');
  const { data, loading, error, reload } = useApi('/patient/appointments', { status, page, per_page: 8 });

  const setStatus = (value) => {
    const next = new URLSearchParams();
    if (value) next.set('status', value);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">My appointments</h1>
          <p className="page-sub">
            {TRACKING_COMING_SOON ? 'View appointment history and manage upcoming bookings.' : 'View appointment history, track progress and manage upcoming bookings.'}
          </p>
        </div>
        <div className="head-actions">
          <Link to="/book" className="btn btn-primary">Book new appointment</Link>
          <Link to="/track" className="btn btn-ghost">Public tracker</Link>
        </div>
      </div>

      <div className="toolbar">
        <div className="filters-row">
          <div className="field">
            <label htmlFor="pa-status" className="field-label">Filter by status</label>
            <select id="pa-status" className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {(meta?.appointment_statuses || []).map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
        <span className="result-count">{data ? `${data.pagination.total} appointments` : ''}</span>
      </div>

      {loading && <LoadingState label="Loading appointments…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="No appointments found"
              message={status ? 'No appointments match this status filter.' : 'Book your first laboratory test to see it here.'}
              action={status
                ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatus('')}>Clear filter</button>
                : <Link to="/book" className="btn btn-primary btn-sm">Book appointment</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment</th>
                    <th>Date &amp; slot</th>
                    <th>Collection</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Report</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link to={`/account/appointments/${a.id}`} className="ref-link">{a.appointment_ref}</Link>
                        <div className="cell-sub">{a.tests_summary}</div>
                      </td>
                      <td>
                        {formatDate(a.appointment_date)}
                        <div className="cell-sub">{a.time_slot_label}</div>
                        {a.address_city && <div className="cell-sub">{a.address_city}</div>}
                      </td>
                      <td>{a.collection_method_label}</td>
                      <td><StatusBadge type="appointment" status={a.status} label={a.status_label} /></td>
                      <td>
                        <StatusBadge type="payment" status={a.payment_status} label={a.payment_status_label} />
                        <div className="cell-sub">{formatCurrency(a.total_amount)}</div>
                      </td>
                      <td>
                        {a.report_status ? (
                          <StatusBadge type="report" status={a.report_status} label={a.report_status_label} />
                        ) : '—'}
                      </td>
                      <td>
                        <Link to={`/account/appointments/${a.id}`} className="btn btn-secondary btn-sm">Track</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={data.pagination} onPageChange={(p) => {
            const next = new URLSearchParams(searchParams);
            next.set('page', String(p));
            setSearchParams(next, { replace: true });
          }} />
        </>
      )}
    </>
  );
}
