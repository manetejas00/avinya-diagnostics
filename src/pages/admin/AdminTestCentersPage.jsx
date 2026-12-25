import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage, getFieldErrors } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

const emptyCenter = {
  name: '',
  code: '',
  city: '',
  address: '',
  phone: '',
  email: '',
  status: 'active',
};

export default function AdminTestCentersPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('centers.manage');
  const { data: centers, loading, error, reload } = useApi('/admin/test-centers');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCenter);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!deleteTarget) setDeleteError('');
  }, [deleteTarget]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyCenter);
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (center) => {
    setEditing(center);
    setForm({
      name: center.name || '',
      code: center.code || '',
      city: center.city || '',
      address: center.address || '',
      phone: center.phone || '',
      email: center.email || '',
      status: center.status || 'active',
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
    if (!form.name.trim()) errs.name = 'Center name is required.';
    if (!form.code.trim()) errs.code = 'Center code is required.';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (form.phone.trim() && !/^[0-9+\-\s]{7,20}$/.test(form.phone.trim())) errs.phone = 'Enter a valid phone number.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        city: form.city.trim() || undefined,
        address: form.address.trim() || undefined,
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
        status: form.status,
      };
      if (editing) await api.put(`/admin/test-centers/${editing.id}`, payload);
      else await api.post('/admin/test-centers', payload);
      toast.success(editing ? 'Test center updated.' : 'Test center created.');
      setModalOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err, 'Could not save the test center.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/admin/test-centers/${deleteTarget.id}`);
      toast.success('Test center deleted.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Could not delete the test center.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Test centers</h1>
          <p className="page-sub">
            Manage the laboratory test centers. Each Test Center account can only see and manage appointments that belong to its own center; Admins and Super Admins see every center.
          </p>
        </div>
        <div className="head-actions">
          {canManage && (
            <button type="button" className="btn btn-primary" onClick={openNew}>
              <Plus size={15} /> New test center
            </button>
          )}
        </div>
      </div>

      {loading && <LoadingState label="Loading test centers…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && centers && (
        <div className="table-wrap">
          {centers.length === 0 ? (
            <EmptyState
              title="No test centers yet"
              message="Create the first test center so appointments can be assigned to it."
              action={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> New test center</button> : null}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Center</th>
                  <th>Code</th>
                  <th>Location</th>
                  <th>Contact</th>
                  <th>Users</th>
                  <th>Appointments</th>
                  <th>Status</th>
                  {canManage && <th />}
                </tr>
              </thead>
              <tbody>
                {centers.map((center) => (
                  <tr key={center.id}>
                    <td>
                      <span className="cell-strong"><Building2 size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />{center.name}</span>
                      <div className="cell-sub">Center #{center.id}</div>
                    </td>
                    <td><span className="mono">{center.code}</span></td>
                    <td>
                      {center.city || '—'}
                      {center.address && <div className="cell-sub">{center.address}</div>}
                    </td>
                    <td>
                      {center.phone || '—'}
                      {center.email && <div className="cell-sub">{center.email}</div>}
                    </td>
                    <td>{center.user_count}</td>
                    <td>{center.appointment_count}</td>
                    <td><StatusBadge status={center.status} /></td>
                    {canManage && (
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(center)}>
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={center.appointment_count > 0 || center.user_count > 0}
                            title={center.appointment_count > 0 || center.user_count > 0 ? 'Mark inactive instead (center has appointments or staff)' : 'Delete center'}
                            onClick={() => { setDeleteError(''); setDeleteTarget(center); }}
                            aria-label={`Delete ${center.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit test center' : 'New test center'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="center-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create center'}
            </button>
          </>
        }
      >
        <form id="center-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="tc-name">Center name *</label>
              <input id="tc-name" name="name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={onChange} maxLength={150} placeholder="e.g. Demo Test Center West" />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="tc-code">Center code *</label>
              <input id="tc-code" name="code" className={`input ${errors.code ? 'has-error' : ''}`} value={form.code} onChange={onChange} maxLength={30} placeholder="e.g. DTC-W" />
              {errors.code && <span className="field-error">{errors.code}</span>}
              <span className="hint">Short unique code used in admin lists.</span>
            </div>
            <div className="field">
              <label htmlFor="tc-city">City</label>
              <input id="tc-city" name="city" className="input" value={form.city} onChange={onChange} maxLength={100} />
            </div>
            <div className="field">
              <label htmlFor="tc-phone">Phone</label>
              <input id="tc-phone" name="phone" className={`input ${errors.phone ? 'has-error' : ''}`} value={form.phone} onChange={onChange} maxLength={20} inputMode="tel" />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>
            <div className="field">
              <label htmlFor="tc-email">Email</label>
              <input id="tc-email" name="email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={onChange} maxLength={190} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="tc-status">Status</label>
              <select id="tc-status" name="status" className="select" value={form.status} onChange={onChange}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <span className="hint">Only active centers can be chosen for new bookings.</span>
            </div>
            <div className="field span-2">
              <label htmlFor="tc-address">Address</label>
              <input id="tc-address" name="address" className="input" value={form.address} onChange={onChange} maxLength={255} />
            </div>
          </div>
          <p className="small-muted"><MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Use fictional/demo details during development and QA. Real center addresses should only be added once confirmed.</p>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete test center"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete center'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Delete test center <strong>{deleteTarget?.name}</strong> ({deleteTarget?.code})? This is only allowed when it has no appointments or staff accounts.
        </p>
        {deleteError && <div className="alert alert-error mt-2" role="alert">{deleteError}</div>}
      </Modal>
    </>
  );
}
