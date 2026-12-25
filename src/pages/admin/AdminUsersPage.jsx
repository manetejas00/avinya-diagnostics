import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import api, { formatDateTime, getErrorMessage, getFieldErrors } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';

const emptyUser = {
  name: '',
  email: '',
  phone: '',
  role_id: '',
  test_center_id: '',
  status: 'active',
  password: '',
  password_confirmation: '',
};

export default function AdminUsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const canManage = hasPermission('users.manage');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', role_id: '', status: '' });
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useApi('/admin/users', {
    search: filters.search,
    role_id: filters.role_id,
    status: filters.status,
    page,
    per_page: 15,
  });
  const { data: roles } = useApi('/admin/roles');
  const { data: centers } = useApi(hasPermission('centers.view') ? '/admin/test-centers' : null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyUser);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [pwForm, setPwForm] = useState({ password: '', password_confirmation: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // Keep the role select valid once roles load
    if (!editing && roles && !form.role_id) {
      const pickable = roles.filter((r) => r.name !== 'patient');
      if (pickable.length) setForm((prev) => ({ ...prev, role_id: prev.role_id || pickable[0].id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roles]);

  const pickableRoles = useMemo(() => {
    const list = (roles || []).filter((r) => r.name !== 'patient');
    if (currentUser?.role_name === 'super_admin') return list;
    return list.filter((r) => !['super_admin', 'lab_admin'].includes(r.name));
  }, [roles, currentUser]);

  const selectedRole = useMemo(
    () => (roles || []).find((r) => Number(r.id) === Number(form.role_id)),
    [roles, form.role_id]
  );
  const needsCenter = selectedRole?.name === 'test_center';

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyUser, role_id: pickableRoles[0]?.id || '' });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role_id: u.role_id,
      test_center_id: u.test_center_id ? String(u.test_center_id) : '',
      status: u.status,
      password: '',
      password_confirmation: '',
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.phone.trim()) errs.phone = 'Phone is required.';
    if (!form.role_id) errs.role_id = 'Select a role.';
    if (needsCenter && !form.test_center_id) errs.test_center_id = 'Select a test center for this account.';
    if (!editing) {
      if (!form.password) errs.password = 'Password is required.';
      else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.';
      if (form.password !== form.password_confirmation) errs.password_confirmation = 'Passwords do not match.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await api.put(`/admin/users/${editing.id}`, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          role_id: Number(form.role_id),
          test_center_id: needsCenter ? Number(form.test_center_id) : undefined,
          status: form.status,
        });
      } else {
        await api.post('/admin/users', {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          role_id: Number(form.role_id),
          test_center_id: needsCenter ? Number(form.test_center_id) : undefined,
          status: form.status,
          password: form.password,
          password_confirmation: form.password_confirmation,
        });
      }
      toast.success(editing ? 'Staff user updated.' : 'Staff user created.');
      setModalOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openReset = (u) => {
    setResetTarget(u);
    setPwForm({ password: '', password_confirmation: '' });
    setPwErrors({});
    setPwError('');
  };

  const submitReset = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    const errs = {};
    if (!pwForm.password) errs.password = 'Password is required.';
    else if (pwForm.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (pwForm.password !== pwForm.password_confirmation) errs.password_confirmation = 'Passwords do not match.';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;
    setPwSaving(true);
    setPwError('');
    try {
      await api.post(`/admin/users/${resetTarget.id}/reset-password`, pwForm);
      toast.success('Password reset. The user must sign in again.');
      setResetTarget(null);
    } catch (err) {
      setPwErrors(getFieldErrors(err));
      setPwError(getErrorMessage(err));
    } finally {
      setPwSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/admin/users/${deleteTarget.id}`);
      toast.success('Staff user deleted.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Staff &amp; users</h1>
          <p className="page-sub">Manage Admin, CRM, Test Center, lab technician and sample collection staff accounts.</p>
        </div>
        <div className="head-actions">
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New staff user</button>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, search: searchInput.trim() })); setPage(1); }}>
            <div className="search-box" style={{ flex: '1 1 240px' }}>
              <Search size={16} />
              <input className="input" type="search" placeholder="Search by name, email or phone…" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="uf-role">Role</label>
              <select id="uf-role" className="select" value={filters.role_id} onChange={(e) => { setFilters((f) => ({ ...f, role_id: e.target.value })); setPage(1); }}>
                <option value="">All roles</option>
                {(roles || []).filter((r) => r.name !== 'patient').map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="uf-status">Status</label>
              <select id="uf-status" className="select" value={filters.status} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value })); setPage(1); }}>
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading staff users…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No users found" message="Adjust the filters or create a new staff user." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Test center</th>
                    <th>Status</th>
                    <th>Collection profile</th>
                    <th>Last login</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="cell-strong">{u.name}</span>
                        <div className="cell-sub">User #{u.id}{u.is_demo ? ' · demo' : ''}</div>
                      </td>
                      <td>{u.email}</td>
                      <td>{u.phone || '—'}</td>
                      <td><span className="badge badge-teal">{u.role_label}</span></td>
                      <td>{u.test_center_id ? (u.test_center_name || `Center #${u.test_center_id}`) : '—'}</td>
                      <td><StatusBadge status={u.status} /></td>
                      <td>
                        {u.collection_staff_id ? (
                          <span className="badge badge-info">Staff #{u.collection_staff_id} · {u.collection_staff_status}</span>
                        ) : '—'}
                      </td>
                      <td>{u.last_login_at ? formatDateTime(u.last_login_at) : 'Never'}</td>
                      <td>
                        {canManage && (
                          <div className="table-actions">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(u)}><Pencil size={13} /> Edit</button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openReset(u)}><KeyRound size={13} /> Reset</button>
                            {u.id !== currentUser?.id && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => { setDeleteError(''); setDeleteTarget(u); }}><Trash2 size={13} /></button>
                            )}
                          </div>
                        )}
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

      {roles && (
        <div className="panel">
          <div className="panel-head">
            <h2><ShieldCheck size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Roles &amp; permissions</h2>
            <span className="small-muted">Enforced by the PHP API on every protected endpoint</span>
          </div>
          <div className="panel-body">
            <div className="grid-2">
              {roles.filter((r) => r.name !== 'patient').map((role) => (
                <div key={role.id} style={{ border: '1px solid var(--line-soft)', borderRadius: 10, padding: '0.85rem' }}>
                  <div className="flex-row" style={{ justifyContent: 'space-between' }}>
                    <strong>{role.label}</strong>
                    <span className="badge badge-neutral">{role.name}</span>
                  </div>
                  <div className="small-muted" style={{ margin: '0.25rem 0 0.5rem' }}>{role.description}</div>
                  <div className="chip-list">
                    {role.permissions.map((p) => <span className="chip" key={p.code}>{p.code}</span>)}
                    {role.permissions.length === 0 && <span className="small-muted">No admin permissions (patient routes only)</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit staff user' : 'New staff user'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save user' : 'Create user'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="us-name">Full name *</label>
              <input id="us-name" name="name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={onChange} maxLength={150} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="us-email">Email address *</label>
              <input id="us-email" name="email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={onChange} maxLength={190} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="us-phone">Phone *</label>
              <input id="us-phone" name="phone" className={`input ${errors.phone ? 'has-error' : ''}`} value={form.phone} onChange={onChange} maxLength={20} inputMode="tel" />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>
            <div className="field">
              <label htmlFor="us-role">Role *</label>
              <select
                id="us-role"
                name="role_id"
                className={`select ${errors.role_id ? 'has-error' : ''}`}
                value={form.role_id}
                onChange={onChange}
                disabled={Boolean(editing && editing.id === currentUser?.id)}
              >
                <option value="">Select role…</option>
                {pickableRoles.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
                {editing && !pickableRoles.some((r) => Number(r.id) === Number(form.role_id)) && (
                  <option value={form.role_id}>{editing.role_label} (current)</option>
                )}
              </select>
              {errors.role_id && <span className="field-error">{errors.role_id}</span>}
              <span className="hint">Collection staff get a collection profile; Test Center accounts are linked to one center.</span>
            </div>
            {needsCenter && (
              <div className="field">
                <label htmlFor="us-center">Test center *</label>
                <select
                  id="us-center"
                  name="test_center_id"
                  className={`select ${errors.test_center_id ? 'has-error' : ''}`}
                  value={form.test_center_id}
                  onChange={onChange}
                >
                  <option value="">Select a test center…</option>
                  {(centers || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.city ? ` — ${c.city}` : ''}{c.status !== 'active' ? ' (inactive)' : ''}
                    </option>
                  ))}
                </select>
                {errors.test_center_id && <span className="field-error">{errors.test_center_id}</span>}
                <span className="hint">This account will only see and manage appointments belonging to this center.</span>
              </div>
            )}
            <div className="field">
              <label htmlFor="us-status">Status</label>
              <select id="us-status" name="status" className="select" value={form.status} onChange={onChange} disabled={Boolean(editing && editing.id === currentUser?.id)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            {!editing && (
              <>
                <div className="field">
                  <label htmlFor="us-password">Password *</label>
                  <input id="us-password" name="password" type="password" className={`input ${errors.password ? 'has-error' : ''}`} value={form.password} onChange={onChange} autoComplete="new-password" />
                  <span className="hint">Minimum 8 characters.</span>
                  {errors.password && <span className="field-error">{errors.password}</span>}
                </div>
                <div className="field">
                  <label htmlFor="us-confirm">Confirm password *</label>
                  <input id="us-confirm" name="password_confirmation" type="password" className={`input ${errors.password_confirmation ? 'has-error' : ''}`} value={form.password_confirmation} onChange={onChange} autoComplete="new-password" />
                  {errors.password_confirmation && <span className="field-error">{errors.password_confirmation}</span>}
                </div>
              </>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => !pwSaving && setResetTarget(null)}
        title="Reset user password"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setResetTarget(null)} disabled={pwSaving}>Cancel</button>
            <button type="submit" form="reset-pw-form" className="btn btn-primary" disabled={pwSaving}>
              {pwSaving ? 'Resetting…' : 'Reset password'}
            </button>
          </>
        }
      >
        {resetTarget && (
          <form id="reset-pw-form" onSubmit={submitReset} noValidate>
            <p className="small-muted mb-2">Reset password for <strong>{resetTarget.name}</strong> ({resetTarget.email}). All of their sessions will be signed out.</p>
            {pwError && <div className="alert alert-error" role="alert">{pwError}</div>}
            <div className="field">
              <label htmlFor="rp-password">New password *</label>
              <input id="rp-password" type="password" className={`input ${pwErrors.password ? 'has-error' : ''}`} value={pwForm.password} onChange={(e) => setPwForm((p) => ({ ...p, password: e.target.value }))} autoComplete="new-password" />
              {pwErrors.password && <span className="field-error">{pwErrors.password}</span>}
            </div>
            <div className="field">
              <label htmlFor="rp-confirm">Confirm password *</label>
              <input id="rp-confirm" type="password" className={`input ${pwErrors.password_confirmation ? 'has-error' : ''}`} value={pwForm.password_confirmation} onChange={(e) => setPwForm((p) => ({ ...p, password_confirmation: e.target.value }))} autoComplete="new-password" />
              {pwErrors.password_confirmation && <span className="field-error">{pwErrors.password_confirmation}</span>}
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete staff user"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete user'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Delete staff user <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email})? Their account will be deactivated and signed out. Historical appointment records remain intact.
        </p>
        {deleteError && <div className="alert alert-error mt-2" role="alert">{deleteError}</div>}
      </Modal>
    </>
  );
}
