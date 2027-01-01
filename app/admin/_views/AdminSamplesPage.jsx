'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { ClipboardList, Eye, Search, UserPlus } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatDate, formatDateTime, getErrorMessage, getFieldErrors } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';

export default function AdminSamplesPage() {
  const { hasPermission, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    date: searchParams.get('date') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };

  useEffect(() => {
    setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const { data: meta } = useApi('/public/meta');
  const { data, loading, error, reload } = useApi('/admin/samples', {
    search: filters.search,
    status: filters.status,
    date: filters.date,
    page: filters.page,
    per_page: 15,
  });
  const { data: staffList } = useApi(hasPermission('samples.assign') ? '/admin/collection-staff' : null);

  const [viewId, setViewId] = useState(null);
  const { data: detail, loading: detailLoading, error: detailError, reload: reloadDetail } = useApi(viewId ? `/admin/samples/${viewId}` : null);

  const [assignTarget, setAssignTarget] = useState(null);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);
  const [assignError, setAssignError] = useState('');

  const [statusTarget, setStatusTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState('');

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => setSearchParams({}, { replace: true });
  const hasFilters = Boolean(filters.search || filters.status || filters.date);

  const allowedStatuses = useMemo(() => {
    const all = meta?.sample_statuses || [];
    if (user?.role_name === 'collection_staff') {
      return all.filter((s) => ['collected', 'not_collected', 'rescheduled'].includes(s.value));
    }
    return all;
  }, [meta, user]);

  const openAssign = (sample) => {
    setAssignTarget(sample);
    setAssignStaffId(sample.staff_id ? String(sample.staff_id) : '');
    setAssignNote('');
    setAssignError('');
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!assignStaffId) errs.staff_id = 'Select collection staff.';
    if (Object.keys(errs).length) {
      setAssignError('Select a collection staff member.');
      return;
    }
    setAssignSaving(true);
    setAssignError('');
    try {
      await api.post(`/admin/samples/${assignTarget.id}/assign`, {
        staff_id: Number(assignStaffId),
        note: assignNote.trim() || undefined,
      });
      toast.success('Collection staff assigned.');
      setAssignTarget(null);
      reload();
    } catch (err) {
      setAssignError(getErrorMessage(err));
    } finally {
      setAssignSaving(false);
    }
  };

  const openStatus = (sample) => {
    setStatusTarget(sample);
    setNewStatus('');
    setStatusNote('');
    setStatusError('');
  };

  const submitStatus = async (e) => {
    e.preventDefault();
    if (!newStatus) {
      setStatusError('Select a status.');
      return;
    }
    setStatusSaving(true);
    setStatusError('');
    try {
      await api.post(`/admin/samples/${statusTarget.id}/status`, {
        status: newStatus,
        note: statusNote.trim() || undefined,
      });
      toast.success('Sample status updated.');
      setStatusTarget(null);
      reload();
    } catch (err) {
      setStatusError(getErrorMessage(err));
    } finally {
      setStatusSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Sample collections</h1>
          <p className="page-sub">
            {user?.role_name === 'collection_staff'
              ? 'Samples assigned to you â€” update status after collection visits.'
              : 'Track sample collection assignments, collection status and laboratory receipt.'}
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form
            className="filters-row"
            onSubmit={(e) => { e.preventDefault(); setParam('search', searchInput.trim()); }}
          >
            <div className="search-box" style={{ flex: '1 1 260px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search sample ref, appointment ID, patient or mobileâ€¦"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search sample collections"
              />
            </div>
            <div className="field">
              <label htmlFor="sf-status" className="field-label">Collection status</label>
              <select id="sf-status" className="select" value={filters.status} onChange={(e) => setParam('status', e.target.value)}>
                <option value="">All statuses</option>
                {(meta?.sample_statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="sf-date" className="field-label">Scheduled date</label>
              <input id="sf-date" type="date" className="input" value={filters.date} onChange={(e) => setParam('date', e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {hasFilters && <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading sample collectionsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No sample collections found" message={hasFilters ? 'Try adjusting the filters.' : 'Sample collection records are created when appointments are booked.'} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sample / Appointment</th>
                    <th>Patient</th>
                    <th>Scheduled</th>
                    <th>Method / Address</th>
                    <th>Collection staff</th>
                    <th>Status</th>
                    <th>Lab status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span className="cell-strong mono">{s.sample_ref}</span>
                        <div className="cell-sub">{s.appointment_ref}</div>
                      </td>
                      <td>
                        {s.patient_name}
                        <div className="cell-sub">{s.patient_mobile}</div>
                      </td>
                      <td>
                        {formatDate(s.scheduled_date)}
                        <div className="cell-sub">{s.scheduled_time || s.time_slot_label}</div>
                      </td>
                      <td>
                        {s.collection_method_label}
                        <div className="cell-sub" style={{ maxWidth: 220 }}>{s.collection_address || 'Laboratory visit'}</div>
                      </td>
                      <td>
                        {s.staff_name || <span className="small-muted">Not assigned</span>}
                        {s.staff_mobile && <div className="cell-sub">{s.staff_mobile}</div>}
                      </td>
                      <td><StatusBadge type="sample" status={s.status} label={s.status_label} /></td>
                      <td>{s.lab_status ? <StatusBadge status={s.lab_status} label={s.lab_status_label} /> : 'â€”'}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewId(s.id)}><Eye size={13} /> View</button>
                          {hasPermission('samples.assign') && s.appointment_status !== 'cancelled' && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openAssign(s)}><UserPlus size={13} /> Assign</button>
                          )}
                          {hasPermission('samples.update') && s.appointment_status !== 'cancelled' && (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => openStatus(s)}>Update</button>
                          )}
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

      {/* Detail modal */}
      <Modal
        open={Boolean(viewId)}
        onClose={() => setViewId(null)}
        title="Sample collection details"
        size="lg"
        footer={<button type="button" className="btn btn-ghost" onClick={() => setViewId(null)}>Close</button>}
      >
        {detailLoading && <LoadingState label="Loading sampleâ€¦" />}
        {detailError && <ErrorState error={detailError} onRetry={reloadDetail} />}
        {detail && (
          <>
            <div className="info-list mb-2">
              <div className="row"><dt>Sample reference</dt><dd className="mono">{detail.sample_ref}</dd></div>
              <div className="row"><dt>Appointment</dt><dd><span className="ref-link">{detail.appointment_ref}</span> Â· {detail.appointment_status_label}</dd></div>
              <div className="row"><dt>Patient</dt><dd>{detail.patient_name} Â· {detail.patient_mobile}</dd></div>
              <div className="row"><dt>Collection method</dt><dd>{detail.collection_method_label}</dd></div>
              {detail.collection_address && <div className="row"><dt>Address</dt><dd>{detail.collection_address}</dd></div>}
              <div className="row"><dt>Scheduled</dt><dd>{formatDate(detail.scheduled_date)} Â· {detail.scheduled_time || detail.time_slot_label}</dd></div>
              <div className="row"><dt>Assigned staff</dt><dd>{detail.staff_name || 'Not assigned'}{detail.staff_mobile ? ` Â· ${detail.staff_mobile}` : ''}</dd></div>
              <div className="row"><dt>Patient contact</dt><dd>{detail.patient_contact}</dd></div>
              <div className="row"><dt>Sample type</dt><dd>{detail.sample_type || 'â€”'}</dd></div>
              <div className="row"><dt>Remarks</dt><dd>{detail.remarks || 'â€”'}</dd></div>
              <div className="row"><dt>Assigned at</dt><dd>{detail.assigned_at ? formatDateTime(detail.assigned_at) : 'â€”'}</dd></div>
              <div className="row"><dt>Collected at</dt><dd>{detail.collected_at ? formatDateTime(detail.collected_at) : 'â€”'}</dd></div>
              <div className="row"><dt>Received at lab</dt><dd>{detail.received_at ? formatDateTime(detail.received_at) : 'â€”'}</dd></div>
              {detail.lab_status && <div className="row"><dt>Laboratory sample status</dt><dd>{detail.lab_status_label}</dd></div>}
            </div>
            {detail.items?.length > 0 && (
              <div className="mb-2">
                <div className="section-label">Tests on this appointment</div>
                <div className="chip-list">
                  {detail.items.map((i, idx) => <span className="chip" key={idx}>{i.test_name}</span>)}
                </div>
              </div>
            )}
            <div className="section-label">Tracking history</div>
            <div className="timeline">
              {[...(detail.tracking || [])].reverse().map((t, idx) => (
                <div className="timeline-item" key={idx}>
                  <span className="timeline-dot" />
                  <div className="timeline-title">{t.status_label}</div>
                  <div className="timeline-meta">{formatDateTime(t.created_at)}{t.created_by_name ? ` Â· ${t.created_by_name}` : ''}</div>
                  {t.note && <div className="timeline-note">{t.note}</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>

      {/* Assign modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => !assignSaving && setAssignTarget(null)}
        title="Assign collection staff"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAssignTarget(null)} disabled={assignSaving}>Cancel</button>
            <button type="submit" form="assign-form" className="btn btn-primary" disabled={assignSaving}>
              {assignSaving ? 'Assigningâ€¦' : 'Assign staff'}
            </button>
          </>
        }
      >
        {assignTarget && (
          <form id="assign-form" onSubmit={submitAssign} noValidate>
            <p className="small-muted mb-2">
              Assigning staff advances the appointment to <strong>Collection Agent Assigned</strong> (if not already further along).
            </p>
            <div className="field">
              <label htmlFor="as-staff">Collection staff *</label>
              <select id="as-staff" className="select" value={assignStaffId} onChange={(e) => setAssignStaffId(e.target.value)}>
                <option value="">Select staffâ€¦</option>
                {(staffList || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} Â· {s.mobile} ({s.upcoming_count} upcoming)</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="as-note">Note (optional)</label>
              <input id="as-note" className="input" value={assignNote} onChange={(e) => setAssignNote(e.target.value)} maxLength={255} />
            </div>
            {assignError && <div className="alert alert-error" role="alert">{assignError}</div>}
          </form>
        )}
      </Modal>

      {/* Status modal */}
      <Modal
        open={Boolean(statusTarget)}
        onClose={() => !statusSaving && setStatusTarget(null)}
        title="Update sample status"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setStatusTarget(null)} disabled={statusSaving}>Cancel</button>
            <button type="submit" form="sample-status-form" className="btn btn-primary" disabled={statusSaving}>
              {statusSaving ? 'Updatingâ€¦' : 'Update status'}
            </button>
          </>
        }
      >
        {statusTarget && (
          <form id="sample-status-form" onSubmit={submitStatus} noValidate>
            <div className="alert alert-info">
              <ClipboardList size={16} style={{ flex: 'none', marginTop: 2 }} />
              <span>{statusTarget.sample_ref} Â· {statusTarget.patient_name} Â· Current: {statusTarget.status_label}</span>
            </div>
            <div className="field">
              <label htmlFor="ss-status">New status *</label>
              <select id="ss-status" className="select" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                <option value="">Select statusâ€¦</option>
                {allowedStatuses.filter((s) => s.value !== statusTarget.status).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ss-note">Note (optional)</label>
              <input id="ss-note" className="input" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} maxLength={255} placeholder="Collection / lab remark" />
            </div>
            {statusError && <div className="alert alert-error" role="alert">{statusError}</div>}
          </form>
        )}
      </Modal>
    </>
  );
}
