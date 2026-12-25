import { useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Mail, Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import api, { formatDateTime, getErrorMessage } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';

export default function AdminContactMessagesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('contact.manage');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useApi('/admin/contact-messages', {
    search: filters.search,
    status: filters.status,
    page,
    per_page: 15,
  });

  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const updateStatus = async (status) => {
    if (!selected) return;
    setUpdating(true);
    try {
      await api.put(`/admin/contact-messages/${selected.id}`, { status });
      toast.success('Message status updated.');
      setSelected((prev) => (prev ? { ...prev, status } : prev));
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Contact messages</h1>
          <p className="page-sub">Enquiries submitted through the public Contact Us page.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, search: searchInput.trim() })); setPage(1); }}>
            <div className="search-box" style={{ flex: '1 1 260px' }}>
              <Search size={16} />
              <input className="input" type="search" placeholder="Search name, email, subject or message…" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="cm-status">Status</label>
              <select id="cm-status" className="select" value={filters.status} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value })); setPage(1); }}>
                <option value="">All</option>
                <option value="new">New</option>
                <option value="read">Read</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading messages…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No contact messages" message="Enquiries sent from the public contact page will appear here." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sender</th>
                    <th>Subject</th>
                    <th>Message</th>
                    <th>Received</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className="cell-strong">{m.name}</span>
                        <div className="cell-sub">{m.email}{m.phone ? ` · ${m.phone}` : ''}</div>
                      </td>
                      <td>{m.subject}</td>
                      <td style={{ maxWidth: 300 }}>{m.message.length > 100 ? `${m.message.slice(0, 100)}…` : m.message}</td>
                      <td>{formatDateTime(m.created_at)}</td>
                      <td><StatusBadge status={m.status} label={m.status} /></td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(m)}><Eye size={13} /> View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Contact message"
        size="lg"
        footer={
          <>
            {canManage && selected?.status !== 'read' && (
              <button type="button" className="btn btn-secondary" onClick={() => updateStatus('read')} disabled={updating}>Mark as read</button>
            )}
            {canManage && selected?.status !== 'resolved' && (
              <button type="button" className="btn btn-primary" onClick={() => updateStatus('resolved')} disabled={updating}>Mark as resolved</button>
            )}
            <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
          </>
        }
      >
        {selected && (
          <>
            <div className="info-list mb-2">
              <div className="row"><dt>From</dt><dd>{selected.name}</dd></div>
              <div className="row"><dt>Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div>
              <div className="row"><dt>Phone</dt><dd>{selected.phone || '—'}</dd></div>
              <div className="row"><dt>Subject</dt><dd>{selected.subject}</dd></div>
              <div className="row"><dt>Received</dt><dd>{formatDateTime(selected.created_at)}</dd></div>
              <div className="row"><dt>Status</dt><dd><StatusBadge status={selected.status} label={selected.status} /></dd></div>
            </div>
            <div className="section-label"><Mail size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Message</div>
            <div style={{ background: '#f7fbfc', border: '1px solid var(--line-soft)', borderRadius: 10, padding: '0.9rem', fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
              {selected.message}
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
