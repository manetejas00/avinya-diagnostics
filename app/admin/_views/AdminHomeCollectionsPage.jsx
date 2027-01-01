'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { MapPin, Search, Truck, UserCheck } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatCurrency, formatDate, getErrorMessage } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';

export default function AdminHomeCollectionsPage() {
  const { hasPermission } = useAuth();
  const canAssign = hasPermission('appointments.assign');
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    payment_status: searchParams.get('payment_status') || '',
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || '',
    agent_id: searchParams.get('agent_id') || '',
    unassigned: searchParams.get('unassigned') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };

  useEffect(() => {
    setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const { data: meta } = useApi('/public/meta');
  const { data: staffList } = useApi(canAssign ? '/admin/collection-staff' : null);
  const { data, loading, error, reload } = useApi('/admin/home-collections', {
    search: filters.search,
    status: filters.status,
    payment_status: filters.payment_status,
    date_from: filters.date_from,
    date_to: filters.date_to,
    agent_id: filters.agent_id,
    unassigned: filters.unassigned,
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

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    setSearchInput('');
  };

  const hasFilters = Boolean(
    filters.search || filters.status || filters.payment_status || filters.date_from || filters.date_to || filters.agent_id || filters.unassigned
  );

  // Assignment modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);

  const openAssign = (booking) => {
    setAssignTarget(booking);
    setAssignStaffId(booking.collection_agent_id ? String(booking.collection_agent_id) : '');
    setAssignNote('');
    setAssignError('');
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    if (!assignStaffId) {
      setAssignError('Select a sample collector.');
      return;
    }
    setAssignSaving(true);
    setAssignError('');
    try {
      await api.post(`/admin/appointments/view?id=${assignTarget.id}/assign-agent`, {
        staff_id: Number(assignStaffId),
        note: assignNote.trim() || undefined,
      });
      toast.success('Collector assigned.');
      setAssignTarget(null);
      reload();
    } catch (err) {
      setAssignError(getErrorMessage(err));
    } finally {
      setAssignSaving(false);
    }
  };

  const staffOptions = useMemo(() => staffList || [], [staffList]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title"><Truck size={20} style={{ verticalAlign: '-3px', marginRight: 6 }} />Home collections</h1>
          <p className="page-sub">Bookings that requested home sample collection â€” customer contact, address, tests, collector and status.</p>
        </div>
        <div className="head-actions">
          <Link to="/admin/collectors" className="btn btn-ghost"><UserCheck size={15} /> Sample collectors</Link>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form
            className="filters-row"
            onSubmit={(e) => { e.preventDefault(); setParam('search', searchInput.trim()); }}
          >
            <div className="search-box" style={{ flex: '1 1 240px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search booking ID, customer name or mobileâ€¦"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search home collections"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="hc-status">Booking status</label>
              <select id="hc-status" className="select" value={filters.status} onChange={(e) => setParam('status', e.target.value)}>
                <option value="">All statuses</option>
                {(meta?.appointment_statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="hc-from">From date</label>
              <input id="hc-from" type="date" className="input" value={filters.date_from} onChange={(e) => setParam('date_from', e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="hc-to">To date</label>
              <input id="hc-to" type="date" className="input" value={filters.date_to} onChange={(e) => setParam('date_to', e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="hc-pay">Payment</label>
              <select id="hc-pay" className="select" value={filters.payment_status} onChange={(e) => setParam('payment_status', e.target.value)}>
                <option value="">All payments</option>
                {(meta?.payment_statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="hc-agent">Collector</label>
              <select id="hc-agent" className="select" value={filters.agent_id} onChange={(e) => { setParam('agent_id', e.target.value); }}>
                <option value="">All collectors</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="hc-unassigned">Assignment</label>
              <select id="hc-unassigned" className="select" value={filters.unassigned} onChange={(e) => setParam('unassigned', e.target.value)}>
                <option value="">Any</option>
                <option value="1">Unassigned only</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {hasFilters && <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading home collectionsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="No home collections found"
              message={hasFilters ? 'Try changing your filters.' : 'Home sample collection bookings will appear here.'}
              action={hasFilters ? <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear filters</button> : null}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table home-collections-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Customer</th>
                    <th>Address</th>
                    <th>Tests</th>
                    <th>Collection date</th>
                    <th>Time slot</th>
                    <th>Collector</th>
                    <th>Payment</th>
                    <th>Booking status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link to={`/admin/appointments/view?id=${a.id}`} className="ref-link">{a.appointment_ref}</Link>
                        <div className="cell-sub">Booked {formatDate(a.created_at)}</div>
                      </td>
                      <td>
                        <span className="cell-strong">{a.contact_name || a.patient_name}</span>
                        <div className="cell-sub">{a.contact_mobile || a.patient_mobile}</div>
                      </td>
                      <td style={{ maxWidth: 260 }}>
                        {a.collection_address || [a.address_flat, a.address_area, a.address_city, a.address_pincode].filter(Boolean).join(', ') || 'â€”'}
                        {a.address_pincode && <div className="cell-sub">PIN {a.address_pincode}</div>}
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        <div className="cell-sub">{a.tests_summary || 'â€”'}</div>
                        {Number(a.item_count) > 1 && <div className="cell-sub">{a.item_count} items</div>}
                      </td>
                      <td>{formatDate(a.appointment_date)}</td>
                      <td>{a.time_slot_label}</td>
                      <td>
                        {a.agent_name ? (
                          <span className="cell-strong">{a.agent_name}</span>
                        ) : (
                          <span className="badge badge-warn">Unassigned</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge type="payment" status={a.payment_status} label={a.payment_status_label} />
                        <div className="cell-sub">{formatCurrency(a.total_amount)}</div>
                      </td>
                      <td><StatusBadge type="appointment" status={a.status} label={a.status_label} /></td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/appointments/view?id=${a.id}`} className="btn btn-secondary btn-sm">Open</Link>
                          {canAssign && a.status !== 'cancelled' && (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openAssign(a)}>
                              <UserCheck size={13} /> {a.agent_name ? 'Reassign' : 'Assign'}
                            </button>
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

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => !assignSaving && setAssignTarget(null)}
        title={assignTarget ? `${assignTarget.agent_name ? 'Reassign' : 'Assign'} collector â€” ${assignTarget.appointment_ref}` : 'Assign collector'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAssignTarget(null)} disabled={assignSaving}>Cancel</button>
            <button type="submit" form="assign-collector-form" className="btn btn-primary" disabled={assignSaving}>
              {assignSaving ? 'Assigningâ€¦' : 'Assign collector'}
            </button>
          </>
        }
      >
        {assignTarget && (
          <form id="assign-collector-form" onSubmit={submitAssign} noValidate>
            {assignError && <div className="alert alert-error" role="alert">{assignError}</div>}
            <div className="info-list mb-2">
              <div className="row"><dt><MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Collection</dt><dd>{formatDate(assignTarget.appointment_date)} Â· {assignTarget.time_slot_label}</dd></div>
              <div className="row"><dt>Address</dt><dd>{assignTarget.collection_address || 'â€”'}</dd></div>
            </div>
            <div className="field">
              <label htmlFor="hc-collector">Sample collector *</label>
              <select id="hc-collector" className="select" value={assignStaffId} onChange={(e) => { setAssignStaffId(e.target.value); setAssignError(''); }}>
                <option value="">Select collectorâ€¦</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} Â· {s.mobile} ({s.upcoming_count} upcoming)</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="hc-note">Assignment note (optional)</label>
              <input id="hc-note" className="input" value={assignNote} onChange={(e) => setAssignNote(e.target.value)} maxLength={255} placeholder="Instruction for the collector" />
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
