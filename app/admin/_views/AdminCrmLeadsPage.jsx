'use client';

import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDateTime } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import LeadFormModal from '@/components/crm/LeadFormModal';

export default function AdminCrmLeadsPage() {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManage = hasPermission('crm.manage');

  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    source: searchParams.get('source') || '',
    priority: searchParams.get('priority') || '',
    assigned_to: searchParams.get('assigned_to') || '',
    due: searchParams.get('due') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };

  const [searchInput, setSearchInput] = useState(filters.search);
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');

  useEffect(() => {
    setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const { data: meta } = useApi('/admin/crm/meta');
  const { data, loading, error, reload } = useApi('/admin/crm/leads', {
    search: filters.search,
    status: filters.status,
    source: filters.source,
    priority: filters.priority,
    assigned_to: filters.assigned_to,
    due: filters.due,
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

  const clearFilters = () => setSearchParams({}, { replace: true });
  const hasFilters = Boolean(filters.search || filters.status || filters.source || filters.priority || filters.assigned_to || filters.due);

  const openNew = () => setModalOpen(true);
  const closeNew = () => {
    setModalOpen(false);
    if (searchParams.get('new')) {
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">CRM leads</h1>
          <p className="page-sub">All enquiries and prospective patients. Open a lead to log calls, schedule follow-ups, convert to a patient or book an appointment.</p>
        </div>
        <div className="head-actions">
          <Link to="/admin/crm" className="btn btn-ghost">CRM overview</Link>
          <Link to="/admin/crm/activities" className="btn btn-secondary">Follow-ups</Link>
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New lead</button>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setParam('search', searchInput.trim()); }}>
            <div className="search-box" style={{ flex: '1 1 220px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search name, mobile, email, lead ID or notesâ€¦"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search CRM leads"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="lf-status">Status</label>
              <select id="lf-status" className="select" value={filters.status} onChange={(e) => setParam('status', e.target.value)}>
                <option value="">All statuses</option>
                {(meta?.lead_statuses || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="lf-source">Source</label>
              <select id="lf-source" className="select" value={filters.source} onChange={(e) => setParam('source', e.target.value)}>
                <option value="">All sources</option>
                {(meta?.lead_sources || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="lf-priority">Priority</label>
              <select id="lf-priority" className="select" value={filters.priority} onChange={(e) => setParam('priority', e.target.value)}>
                <option value="">All priorities</option>
                {(meta?.lead_priorities || []).map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="lf-assigned">Assigned to</label>
              <select id="lf-assigned" className="select" value={filters.assigned_to} onChange={(e) => setParam('assigned_to', e.target.value)}>
                <option value="">Anyone</option>
                {(meta?.staff || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="lf-due">Follow-up</label>
              <select id="lf-due" className="select" value={filters.due} onChange={(e) => setParam('due', e.target.value)}>
                <option value="">Any</option>
                <option value="overdue">Overdue</option>
                <option value="today">Due today</option>
                <option value="upcoming">Upcoming</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {hasFilters && <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading CRM leadsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="No leads found"
              message={hasFilters ? 'Try adjusting your search or filters.' : 'Create your first lead or receive enquiries from the website contact form.'}
              action={hasFilters
                ? <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear filters</button>
                : canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> New lead</button> : null}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Interest</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assigned</th>
                    <th>Next follow-up</th>
                    <th>Open tasks</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <Link to={`/admin/crm/leads/view?id=${lead.id}`} className="ref-link">{lead.lead_ref}</Link>
                        <div className="cell-sub">{lead.full_name}{lead.mobile ? ` Â· ${lead.mobile}` : ''}</div>
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        {lead.interest_label && <div className="cell-sub">{lead.interest_label}</div>}
                        {lead.estimated_value !== null ? <div>{formatCurrency(lead.estimated_value)}</div> : (!lead.interest_label && <span>{lead.interest_notes ? `${lead.interest_notes.slice(0, 60)}${lead.interest_notes.length > 60 ? 'â€¦' : ''}` : 'â€”'}</span>)}
                      </td>
                      <td>{lead.source_label}</td>
                      <td><StatusBadge type="lead" status={lead.status} label={lead.status_label} /></td>
                      <td><StatusBadge type="priority" status={lead.priority} label={lead.priority_label} /></td>
                      <td>{lead.assigned_to_name || 'Unassigned'}</td>
                      <td>
                        {lead.next_follow_up_at ? (
                          <>
                            {formatDateTime(lead.next_follow_up_at)}
                            <div className="cell-sub">
                              <StatusBadge type="followup" status={lead.follow_up_state} label={lead.follow_up_state === 'overdue' ? 'Overdue' : lead.follow_up_state === 'today' ? 'Today' : 'Upcoming'} />
                            </div>
                          </>
                        ) : 'â€”'}
                      </td>
                      <td>{lead.open_activity_count}</td>
                      <td>
                        <Link to={`/admin/crm/leads/view?id=${lead.id}`} className="btn btn-secondary btn-sm">Open</Link>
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
              next.delete('new');
              setSearchParams(next, { replace: true });
            }}
          />
        </>
      )}

      {canManage && (
        <LeadFormModal
          open={modalOpen}
          onClose={closeNew}
          meta={meta}
          onSaved={(lead) => {
            closeNew();
            navigate(`/admin/crm/leads/view?id=${lead.id}`);
          }}
        />
      )}
    </>
  );
}
