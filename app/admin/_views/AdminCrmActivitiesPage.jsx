'use client';

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { CheckCircle2, Search, Trash2 } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatDateTime, getErrorMessage } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';

const VIEWS = [
  { value: 'open', label: 'Open' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'completed', label: 'Completed' },
  { value: 'all', label: 'All' },
];

export default function AdminCrmActivitiesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('crm.manage');
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = {
    view: searchParams.get('view') || 'open',
    type: searchParams.get('type') || '',
    assigned_to: searchParams.get('assigned_to') || '',
    search: searchParams.get('search') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };
  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const { data: meta } = useApi('/admin/crm/meta');
  const { data, loading, error, reload } = useApi('/admin/crm/activities', {
    view: filters.view,
    type: filters.type,
    assigned_to: filters.assigned_to,
    search: filters.search,
    page: filters.page,
    per_page: 15,
  });

  const [completeTarget, setCompleteTarget] = useState(null);
  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const setView = (view) => {
    const next = new URLSearchParams(searchParams);
    if (view && view !== 'open') next.set('view', view);
    else next.delete('view');
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (filters.view !== 'open') next.set('view', filters.view);
    setSearchParams(next, { replace: true });
  };

  const openComplete = (activity) => {
    setCompleteTarget(activity);
    setOutcome('');
    setNotes('');
    setCompleteError('');
  };

  const submitComplete = async (e) => {
    e.preventDefault();
    if (!completeTarget) return;
    setCompleting(true);
    setCompleteError('');
    try {
      await api.post(`/admin/crm/activities/${completeTarget.id}/complete`, {
        outcome: outcome.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success('Activity marked as completed.');
      setCompleteTarget(null);
      reload();
    } catch (err) {
      setCompleteError(getErrorMessage(err));
    } finally {
      setCompleting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/crm/activities/${deleteTarget.id}`);
      toast.success('Activity deleted.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(filters.type || filters.assigned_to || filters.search);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Follow-ups &amp; tasks</h1>
          <p className="page-sub">All scheduled follow-ups and logged interactions across CRM leads. Complete next actions and keep the pipeline moving.</p>
        </div>
        <div className="head-actions">
          <Link to="/admin/crm" className="btn btn-ghost">CRM overview</Link>
          <Link to="/admin/crm/leads" className="btn btn-primary">Manage leads</Link>
        </div>
      </div>

      <div className="tabs">
        {VIEWS.map((v) => (
          <button key={v.value} type="button" className={`tab ${filters.view === v.value ? 'active' : ''}`} onClick={() => setView(v.value)}>
            {v.label}
          </button>
        ))}
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setParam('search', searchInput.trim()); }}>
            <div className="search-box" style={{ flex: '1 1 240px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search task, notes, lead ID, name or mobileâ€¦"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search CRM follow-ups"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="af-type">Activity type</label>
              <select id="af-type" className="select" value={filters.type} onChange={(e) => setParam('type', e.target.value)}>
                <option value="">All types</option>
                {(meta?.activity_types || []).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="af-assigned">Assigned to</label>
              <select id="af-assigned" className="select" value={filters.assigned_to} onChange={(e) => setParam('assigned_to', e.target.value)}>
                <option value="">Anyone</option>
                {(meta?.staff || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {hasFilters && <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading follow-upsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="No activities found"
              message={hasFilters ? 'Try adjusting your search or filters.' : filters.view === 'completed' ? 'No completed activities yet.' : 'No open follow-ups. Schedule one from a lead detail page.'}
              action={hasFilters ? <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear filters</button> : <Link to="/admin/crm/leads" className="btn btn-primary btn-sm">Open leads</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Activity</th>
                    <th>Due / completed</th>
                    <th>Assigned</th>
                    <th>State</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link to={`/admin/crm/leads/view?id=${a.lead_id}`} className="ref-link">{a.lead_name}</Link>
                        <div className="cell-sub">{a.lead_ref}{a.lead_mobile ? ` Â· ${a.lead_mobile}` : ''}</div>
                        <div className="cell-sub"><StatusBadge type="lead" status={a.lead_status} label={a.lead_status_label} /></div>
                      </td>
                      <td style={{ maxWidth: 300 }}>
                        <div className="flex-row" style={{ gap: '0.35rem' }}>
                          <span className="badge badge-neutral">{a.type_label}</span>
                          <span className="cell-strong">{a.subject}</span>
                        </div>
                        {a.notes && <div className="cell-sub" style={{ whiteSpace: 'pre-wrap' }}>{a.notes.length > 160 ? `${a.notes.slice(0, 160)}â€¦` : a.notes}</div>}
                        {a.outcome && <div className="cell-sub">Outcome: {a.outcome}</div>}
                      </td>
                      <td>
                        {a.completed_at
                          ? formatDateTime(a.completed_at)
                          : a.due_at
                            ? formatDateTime(a.due_at)
                            : formatDateTime(a.created_at)}
                        <div className="cell-sub">
                          {a.completed_at ? 'Completed' : a.due_at ? 'Scheduled due' : 'Created'}
                        </div>
                      </td>
                      <td>{a.assigned_to_name || 'â€”'}</td>
                      <td><StatusBadge type="activity" status={a.state} label={a.state_label} /></td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/crm/leads/view?id=${a.lead_id}`} className="btn btn-ghost btn-sm">Lead</Link>
                          {canManage && a.state !== 'completed' && (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => openComplete(a)}>
                              <CheckCircle2 size={13} /> Complete
                            </button>
                          )}
                          {canManage && (
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(a)} aria-label="Delete activity">
                              <Trash2 size={13} />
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
        open={Boolean(completeTarget)}
        onClose={() => !completing && setCompleteTarget(null)}
        title="Complete activity"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCompleteTarget(null)} disabled={completing}>Cancel</button>
            <button type="submit" form="crm-activity-complete-form" className="btn btn-primary" disabled={completing}>
              {completing ? 'Savingâ€¦' : 'Mark complete'}
            </button>
          </>
        }
      >
        {completeTarget && (
          <form id="crm-activity-complete-form" onSubmit={submitComplete} noValidate>
            <p className="small-muted mb-2">
              <strong>{completeTarget.lead_name}</strong> Â· {completeTarget.subject}
              {completeTarget.due_at ? ` Â· Due ${formatDateTime(completeTarget.due_at)}` : ''}
            </p>
            <div className="field">
              <label htmlFor="ac-outcome">Outcome (optional)</label>
              <input id="ac-outcome" className="input" value={outcome} onChange={(e) => setOutcome(e.target.value)} maxLength={200} placeholder="e.g. Patient confirmed appointment" />
            </div>
            <div className="field">
              <label htmlFor="ac-notes">Notes (optional)</label>
              <textarea id="ac-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} />
            </div>
            {completeError && <div className="alert alert-error" role="alert">{completeError}</div>}
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete activity"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deletingâ€¦' : 'Delete activity'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Delete <strong>â€œ{deleteTarget?.subject}â€</strong> from {deleteTarget?.lead_name}&apos;s timeline? This cannot be undone.
        </p>
      </Modal>
    </>
  );
}
