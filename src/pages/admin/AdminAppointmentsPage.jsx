import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, Plus, Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { downloadFile, formatCurrency, formatDate, getErrorMessage } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';

export default function AdminAppointmentsPage() {
  const { hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    date: searchParams.get('date') || '',
    payment_status: searchParams.get('payment_status') || '',
    test_center_id: searchParams.get('test_center_id') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };
  const canViewCenters = hasPermission('centers.view');

  useEffect(() => {
    setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const { data: meta } = useApi('/public/meta');
  const { data: centers } = useApi(canViewCenters ? '/admin/test-centers' : null);
  const { data, loading, error, reload } = useApi('/admin/appointments', {
    search: filters.search,
    status: filters.status,
    date: filters.date,
    payment_status: filters.payment_status,
    test_center_id: filters.test_center_id,
    page: filters.page,
    per_page: 15,
  });

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setParam('search', searchInput.trim());
  };

  const clearFilters = () => setSearchParams({}, { replace: true });
  const hasFilters = Boolean(filters.search || filters.status || filters.date || filters.payment_status || filters.test_center_id);

  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadFile('/admin/appointments/export', 'appointments.csv', {
        search: filters.search || undefined,
        status: filters.status || undefined,
        date: filters.date || undefined,
        payment_status: filters.payment_status || undefined,
        test_center_id: filters.test_center_id || undefined,
      });
      toast.success('Appointment export started.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export appointments.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="page-sub">Search, filter, view and manage all laboratory appointments.</p>
        </div>
        <div className="head-actions">
          {hasPermission('appointments.export') && (
            <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={exporting}>
              <Download size={15} /> {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          )}
          {hasPermission('appointments.create') && (
            <Link to="/admin/appointments/new" className="btn btn-primary"><Plus size={15} /> New appointment</Link>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={onSearchSubmit}>
            <div className="search-box" style={{ flex: '1 1 260px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search appointment ID, patient name, mobile or email…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search appointments"
              />
            </div>
            <div className="field">
              <label htmlFor="apf-status" className="field-label">Status</label>
              <select id="apf-status" className="select" value={filters.status} onChange={(e) => setParam('status', e.target.value)}>
                <option value="">All statuses</option>
                {(meta?.appointment_statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="apf-date" className="field-label">Appointment date</label>
              <input id="apf-date" type="date" className="input" value={filters.date} onChange={(e) => setParam('date', e.target.value)} />
            </div>
            {canViewCenters && (
              <div className="field">
                <label htmlFor="apf-center" className="field-label">Test center</label>
                <select id="apf-center" className="select" value={filters.test_center_id} onChange={(e) => setParam('test_center_id', e.target.value)}>
                  <option value="">All centers</option>
                  {(centers || []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}{c.city ? ` — ${c.city}` : ''}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="apf-pay" className="field-label">Payment status</label>
              <select id="apf-pay" className="select" value={filters.payment_status} onChange={(e) => setParam('payment_status', e.target.value)}>
                <option value="">All payments</option>
                {(meta?.payment_statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {hasFilters && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>
            )}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading appointments…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="No appointments found"
              message={hasFilters ? 'Try changing your search or filters.' : 'Appointments created by patients or staff will appear here.'}
              action={hasFilters
                ? <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear filters</button>
                : hasPermission('appointments.create') ? <Link to="/admin/appointments/new" className="btn btn-primary btn-sm">Create appointment</Link> : null}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment</th>
                    <th>Test center</th>
                    <th>Patient</th>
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
                        <Link to={`/admin/appointments/${a.id}`} className="ref-link">{a.appointment_ref}</Link>
                        <div className="cell-sub">{a.tests_summary || '—'}</div>
                      </td>
                      <td>
                        <span className="cell-strong">{a.test_center_name || '—'}</span>
                        {a.test_center_city && <div className="cell-sub">{a.test_center_city}</div>}
                      </td>
                      <td>
                        <span className="cell-strong">{a.patient_name}</span>
                        <div className="cell-sub">{a.patient_mobile}</div>
                      </td>
                      <td>
                        {formatDate(a.appointment_date)}
                        <div className="cell-sub">{a.time_slot_label}</div>
                      </td>
                      <td>
                        {a.collection_method_label}
                        <div className="cell-sub">{a.agent_name || 'No agent assigned'}</div>
                      </td>
                      <td><StatusBadge type="appointment" status={a.status} label={a.status_label} /></td>
                      <td>
                        <StatusBadge type="payment" status={a.payment_status} label={a.payment_status_label} />
                        <div className="cell-sub">{formatCurrency(a.total_amount)}</div>
                      </td>
                      <td>
                        {a.report_status ? <StatusBadge type="report" status={a.report_status} label={a.report_status_label} /> : '—'}
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/appointments/${a.id}`} className="btn btn-secondary btn-sm">View</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            pagination={data.pagination}
            onPageChange={(p) => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(p));
              setSearchParams(next, { replace: true });
            }}
          />
        </>
      )}
    </>
  );
}
