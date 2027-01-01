'use client';

import { useState } from 'react';
import { Link } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { Pencil, Plus, Power, UserCheck } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatDateTime, getErrorMessage, getFieldErrors } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/common/Modal';

const emptyCollector = {
  name: '',
  email: '',
  phone: '',
  password: '',
  password_confirmation: '',
  status: 'active',
};

export default function AdminCollectorsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('users.manage');
  const { data: collectors, loading, error, reload } = useApi('/admin/collectors');
  const { data: roles } = useApi('/admin/roles');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCollector);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const collectorRole = (roles || []).find((r) => r.name === 'collection_staff');

  const openNew = () => {
    setEditing(null);
    setForm(emptyCollector);
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (collector) => {
    setEditing(collector);
    setForm({
      name: collector.name || '',
      email: collector.email || '',
      phone: collector.mobile || '',
      password: '',
      password_confirmation: '',
      status: collector.status || 'active',
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.phone.trim()) errs.phone = 'Mobile number is required.';
    if (!editing) {
      if (!collectorRole) errs.form = 'Collection staff role is not configured.';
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
        await api.put(`/admin/users/${editing.user_id}`, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          status: form.status,
        });
        toast.success('Collector updated.');
      } else {
        await api.post('/admin/users', {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          role_id: Number(collectorRole.id),
          status: form.status,
          password: form.password,
          password_confirmation: form.password_confirmation,
        });
        toast.success('Sample collector created.');
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (collector) => {
    if (!collector.user_id) return;
    setTogglingId(collector.id);
    try {
      const nextStatus = collector.status === 'active' ? 'inactive' : 'active';
      await api.put(`/admin/users/${collector.user_id}`, {
        name: collector.name,
        email: collector.email,
        phone: collector.mobile || '',
        status: nextStatus,
      });
      toast.success(nextStatus === 'active' ? 'Collector activated.' : 'Collector deactivated.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update collector status.'));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title"><UserCheck size={20} style={{ verticalAlign: '-3px', marginRight: 6 }} />Sample collectors</h1>
          <p className="page-sub">
            Sample collection staff members who visit customer homes. Collectors are staff accounts of the single laboratory â€” not separate centres.
          </p>
        </div>
        <div className="head-actions">
          <Link to="/admin/home-collections" className="btn btn-ghost">Home collections</Link>
          {canManage && (
            <button type="button" className="btn btn-primary" onClick={openNew}>
              <Plus size={15} /> New collector
            </button>
          )}
        </div>
      </div>

      {loading && <LoadingState label="Loading sample collectorsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && collectors && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Collector</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Assigned</th>
                <th style={{ textAlign: 'right' }}>Upcoming</th>
                <th style={{ textAlign: 'right' }}>Pending</th>
                <th style={{ textAlign: 'right' }}>Completed</th>
                <th>Last login</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {collectors.length === 0 && (
                <tr><td colSpan={10} className="table-empty">No sample collectors yet. Create the first collector account.</td></tr>
              )}
              {collectors.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="cell-strong">{c.name}</span>
                    <div className="cell-sub">Collector #{c.id}</div>
                  </td>
                  <td>{c.mobile || 'â€”'}</td>
                  <td>{c.email || 'â€”'}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td style={{ textAlign: 'right' }}>{c.assigned_count}</td>
                  <td style={{ textAlign: 'right' }}>{c.upcoming_count}</td>
                  <td style={{ textAlign: 'right' }}>{c.pending_count}</td>
                  <td style={{ textAlign: 'right' }}>{c.completed_count}</td>
                  <td>{c.last_login_at ? formatDateTime(c.last_login_at) : 'Never'}</td>
                  <td>
                    <div className="table-actions">
                      <Link to={`/admin/home-collections?agent_id=${c.id}`} className="btn btn-ghost btn-sm">Collections</Link>
                      {canManage && c.user_id && (
                        <>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}>
                            <Pencil size={13} /> Edit
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleStatus(c)} disabled={togglingId === c.id}>
                            <Power size={13} /> {c.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Edit collector â€” ${editing.name}` : 'New sample collector'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="collector-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Savingâ€¦' : editing ? 'Save collector' : 'Create collector'}
            </button>
          </>
        }
      >
        <form id="collector-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          {errors.form && <div className="alert alert-error" role="alert">{errors.form}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="col-name">Full name *</label>
              <input id="col-name" name="name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={onChange} maxLength={150} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="col-email">Email address * (login)</label>
              <input id="col-email" name="email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={onChange} maxLength={190} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="col-phone">Mobile number *</label>
              <input id="col-phone" name="phone" className={`input ${errors.phone ? 'has-error' : ''}`} value={form.phone} onChange={onChange} maxLength={20} inputMode="tel" />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>
            <div className="field">
              <label htmlFor="col-status">Account status</label>
              <select id="col-status" name="status" className="select" value={form.status} onChange={onChange}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            {!editing && (
              <>
                <div className="field">
                  <label htmlFor="col-password">Password *</label>
                  <input id="col-password" name="password" type="password" className={`input ${errors.password ? 'has-error' : ''}`} value={form.password} onChange={onChange} autoComplete="new-password" />
                  <span className="hint">Minimum 8 characters. The collector signs in and sees only their assigned collections.</span>
                  {errors.password && <span className="field-error">{errors.password}</span>}
                </div>
                <div className="field">
                  <label htmlFor="col-confirm">Confirm password *</label>
                  <input id="col-confirm" name="password_confirmation" type="password" className={`input ${errors.password_confirmation ? 'has-error' : ''}`} value={form.password_confirmation} onChange={onChange} autoComplete="new-password" />
                  {errors.password_confirmation && <span className="field-error">{errors.password_confirmation}</span>}
                </div>
              </>
            )}
          </div>
        </form>
      </Modal>
    </>
  );
}
