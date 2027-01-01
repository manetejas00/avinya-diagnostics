'use client';

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { Download, Eye, Search, Upload } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { downloadFile, formatDate, formatDateTime, getErrorMessage } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';

export default function AdminReportsPage() {
  const { hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    page: Math.max(1, Number(searchParams.get('page') || 1)),
  };

  useEffect(() => {
    setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const { data: meta } = useApi('/public/meta');
  const { data, loading, error, reload } = useApi('/admin/reports', {
    search: filters.search,
    status: filters.status,
    page: filters.page,
    per_page: 15,
  });

  const [viewId, setViewId] = useState(null);
  const { data: detail, loading: detailLoading, error: detailError, reload: reloadDetail } = useApi(viewId ? `/admin/reports/${viewId}` : null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState('');
  const [fileInputKey, setFileInputKey] = useState(0);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => setSearchParams({}, { replace: true });

  const upload = async (e) => {
    e.preventDefault();
    if (!detail) return;
    if (!file) {
      toast.error('Choose a PDF file to upload.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post(`/admin/reports/${detail.id}/upload`, fd);
      toast.success('Report uploaded.');
      setFile(null);
      setFileInputKey((k) => k + 1);
      reloadDetail();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not upload the report.'));
    } finally {
      setUploading(false);
    }
  };

  const runAction = async (action, message) => {
    if (!detail) return;
    setBusy(action);
    try {
      await api.post(`/admin/reports/${detail.id}/${action}`);
      toast.success(message);
      reloadDetail();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const downloadFileRow = async (reportId, fileRow) => {
    try {
      await downloadFile(`/admin/reports/${reportId}/files/${fileRow.id}/download`, fileRow.original_name);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download the report file.'));
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Report management</h1>
          <p className="page-sub">Upload PDF reports, verify them, publish to patient accounts and track delivery.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setParam('search', searchInput.trim()); }}>
            <div className="search-box" style={{ flex: '1 1 280px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search report number, appointment ID, patient or mobileâ€¦"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search reports"
              />
            </div>
            <div className="field">
              <label htmlFor="rf-status" className="field-label">Report status</label>
              <select id="rf-status" className="select" value={filters.status} onChange={(e) => setParam('status', e.target.value)}>
                <option value="">All statuses</option>
                {(meta?.report_statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {(filters.search || filters.status) && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>
            )}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading reportsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No reports found" message={filters.search || filters.status ? 'Try changing your filters.' : 'Report records are created automatically with appointments.'} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Report / Appointment</th>
                    <th>Patient</th>
                    <th>Appointment date</th>
                    <th>Appointment status</th>
                    <th>Report status</th>
                    <th>Files</th>
                    <th>Last updated</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <span className="cell-strong mono">{r.report_number}</span>
                        <div className="cell-sub">
                          <Link to={`/admin/appointments/view?id=${r.appointment_id}`} className="ref-link">{r.appointment_ref}</Link>
                        </div>
                      </td>
                      <td>
                        {r.patient_name}
                        <div className="cell-sub">{r.patient_mobile}</div>
                      </td>
                      <td>{formatDate(r.appointment_date)}</td>
                      <td><StatusBadge type="appointment" status={r.appointment_status} label={r.appointment_status_label} /></td>
                      <td><StatusBadge type="report" status={r.status} label={r.status_label} /></td>
                      <td>
                        {r.file_count > 0 ? `v${r.latest_version}` : 'â€”'}
                        {r.latest_file_name && <div className="cell-sub">{r.latest_file_name}</div>}
                      </td>
                      <td>{formatDateTime(r.updated_at)}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setViewId(r.id); setFile(null); setFileInputKey((k) => k + 1); }}>
                            <Eye size={13} /> Manage
                          </button>
                          <Link to={`/admin/appointments/view?id=${r.appointment_id}`} className="btn btn-ghost btn-sm">Appointment</Link>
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
        open={Boolean(viewId)}
        onClose={() => setViewId(null)}
        title="Manage report"
        size="lg"
        footer={<button type="button" className="btn btn-ghost" onClick={() => setViewId(null)}>Close</button>}
      >
        {detailLoading && <LoadingState label="Loading reportâ€¦" />}
        {detailError && <ErrorState error={detailError} onRetry={reloadDetail} />}
        {detail && (
          <>
            <div className="flex-row mb-2" style={{ justifyContent: 'space-between' }}>
              <div>
                <div className="small-muted">Report number</div>
                <h3 className="mono" style={{ fontSize: '1.05rem' }}>{detail.report_number}</h3>
              </div>
              <StatusBadge type="report" status={detail.status} label={detail.status_label} />
            </div>
            <div className="info-list mb-2">
              <div className="row"><dt>Patient</dt><dd>{detail.patient_name} Â· {detail.patient_mobile}</dd></div>
              <div className="row"><dt>Appointment</dt><dd><Link to={`/admin/appointments/view?id=${detail.appointment_id}`} className="ref-link">{detail.appointment_ref}</Link> Â· {formatDate(detail.appointment_date)}</dd></div>
              <div className="row"><dt>Appointment status</dt><dd>{detail.appointment_status_label}</dd></div>
              <div className="row"><dt>Tests</dt><dd>{(detail.items || []).map((i) => i.test_name).join(', ') || 'â€”'}</dd></div>
              <div className="row"><dt>Verified by</dt><dd>{detail.verified_by_name || 'â€”'}{detail.verified_at ? ` Â· ${formatDateTime(detail.verified_at)}` : ''}</dd></div>
              <div className="row"><dt>Published</dt><dd>{detail.published_at ? formatDateTime(detail.published_at) : 'â€”'}</dd></div>
              <div className="row"><dt>Delivered</dt><dd>{detail.delivered_at ? formatDateTime(detail.delivered_at) : 'â€”'}</dd></div>
            </div>

            {detail.appointment_status === 'cancelled' && (
              <div className="alert alert-warn">This appointment is cancelled. Report files cannot be uploaded or published.</div>
            )}

            {(detail.files || []).length > 0 && (
              <div className="mb-2">
                <div className="section-label">Upload history</div>
                {detail.files.map((f) => (
                  <div key={f.id} className="flex-row" style={{ justifyContent: 'space-between', borderBottom: '1px dashed var(--line-soft)', padding: '0.45rem 0', fontSize: '0.84rem' }}>
                    <div>
                      <strong>v{f.version}</strong> Â· {f.original_name}
                      <div className="small-muted">{formatDateTime(f.created_at)}{f.uploaded_by_name ? ` Â· ${f.uploaded_by_name}` : ''} Â· {(Number(f.file_size) / 1024).toFixed(1)} KB</div>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadFileRow(detail.id, f)}>
                      <Download size={13} /> Download
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="form-actions mb-2">
              {hasPermission('reports.verify') && detail.status === 'uploaded' && (
                <button type="button" className="btn btn-secondary" onClick={() => runAction('verify', 'Report verified.')} disabled={busy !== ''}>
                  {busy === 'verify' ? 'Verifyingâ€¦' : 'Verify report'}
                </button>
              )}
              {hasPermission('reports.publish') && detail.status === 'verified' && (
                <button type="button" className="btn btn-primary" onClick={() => runAction('publish', 'Report published.')} disabled={busy !== ''}>
                  {busy === 'publish' ? 'Publishingâ€¦' : 'Publish to patient account'}
                </button>
              )}
              {hasPermission('reports.publish') && detail.status === 'published' && (
                <button type="button" className="btn btn-primary" onClick={() => runAction('deliver', 'Report marked as delivered.')} disabled={busy !== ''}>
                  {busy === 'deliver' ? 'Updatingâ€¦' : 'Mark as delivered'}
                </button>
              )}
            </div>

            {hasPermission('reports.manage') && detail.status !== 'delivered' && detail.appointment_status !== 'cancelled' && (
              <form onSubmit={upload} className="inline-form">
                <div className="field" style={{ flex: '1 1 260px' }}>
                  <label htmlFor="report-upload-file">Upload PDF {detail.files?.length ? '(replaces report; re-verification required)' : ''}</label>
                  <input
                    key={fileInputKey}
                    id="report-upload-file"
                    type="file"
                    accept="application/pdf,.pdf"
                    className="input"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  <span className="hint">PDF only Â· maximum 5 MB.</span>
                </div>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  <Upload size={14} /> {uploading ? 'Uploadingâ€¦' : 'Upload report'}
                </button>
              </form>
            )}
            {detail.status === 'delivered' && (
              <p className="small-muted" style={{ marginTop: '0.6rem' }}>Delivered reports are locked and cannot be replaced.</p>
            )}
          </>
        )}
      </Modal>
    </>
  );
}
