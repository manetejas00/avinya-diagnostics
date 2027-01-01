'use client';

import { useState } from 'react';
import { useSearchParams } from '@/lib/router-compat';
import { formatDateTime } from '@/lib/api';
import useApi from '@/hooks/useApi';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import Pagination from '@/components/common/Pagination';

export default function AdminAuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = {
    action: searchParams.get('action') || '',
    entity_type: searchParams.get('entity_type') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };
  const [actionInput, setActionInput] = useState(filters.action);
  const [entityInput, setEntityInput] = useState(filters.entity_type);

  const { data, loading, error, reload } = useApi('/admin/audit-logs', {
    action: filters.action,
    entity_type: filters.entity_type,
    page: filters.page,
    per_page: 25,
  });

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Audit logs</h1>
          <p className="page-sub">Read-only record of sensitive administrative actions (bookings, status changes, reports, payments, users, settings).</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form
            className="filters-row"
            onSubmit={(e) => {
              e.preventDefault();
              const next = new URLSearchParams();
              if (actionInput.trim()) next.set('action', actionInput.trim());
              if (entityInput.trim()) next.set('entity_type', entityInput.trim());
              setSearchParams(next, { replace: true });
            }}
          >
            <div className="field">
              <label htmlFor="al-action" className="field-label">Action contains</label>
              <input id="al-action" className="input" value={actionInput} onChange={(e) => setActionInput(e.target.value)} placeholder="e.g. appointment.status_updated" />
            </div>
            <div className="field">
              <label htmlFor="al-entity" className="field-label">Entity type</label>
              <input id="al-entity" className="input" value={entityInput} onChange={(e) => setEntityInput(e.target.value)} placeholder="e.g. appointments" />
            </div>
            <button type="submit" className="btn btn-primary">Filter</button>
            {(filters.action || filters.entity_type) && (
              <button type="button" className="btn btn-ghost" onClick={() => { setActionInput(''); setEntityInput(''); setSearchParams({}, { replace: true }); }}>Clear</button>
            )}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading audit logsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No audit entries found" message="Audit log entries are recorded automatically for sensitive actions." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>IP address</th>
                    <th>Metadata</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((log) => (
                    <tr key={log.id}>
                      <td>{formatDateTime(log.created_at)}</td>
                      <td>{log.user_name || 'System / anonymous'}{log.user_id ? <div className="cell-sub">User #{log.user_id}</div> : null}</td>
                      <td>
                        <span className="badge badge-teal">{log.action}</span>
                        {log.user_agent && <div className="cell-sub" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.user_agent}</div>}
                      </td>
                      <td>{log.entity_type || 'â€”'}{log.entity_id ? <div className="cell-sub">#{log.entity_id}</div> : null}</td>
                      <td className="mono">{log.ip_address || 'â€”'}</td>
                      <td>
                        {log.metadata ? (
                          <code style={{ fontSize: '0.74rem', background: '#fbf6f0', padding: '0.15rem 0.35rem', borderRadius: 5 }}>
                            {JSON.stringify(log.metadata).slice(0, 140)}
                          </code>
                        ) : 'â€”'}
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
