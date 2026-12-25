import { useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import useApi from '../../hooks/useApi';
import api, { formatDate, getErrorMessage, getFieldErrors } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import Modal from '../../components/common/Modal';

const empty = { full_name: '', relation: '', gender: '', date_of_birth: '', mobile: '' };

export default function PatientFamilyPage() {
  const { data: members, loading, error, reload } = useApi('/patient/family-members');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setForm(empty);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setForm({
      full_name: member.full_name || '',
      relation: member.relation || '',
      gender: member.gender || '',
      date_of_birth: member.date_of_birth || '',
      mobile: member.mobile || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.full_name.trim()) next.full_name = 'Full name is required.';
    if (!form.relation.trim()) next.relation = 'Relation is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        relation: form.relation.trim(),
        gender: form.gender || undefined,
        date_of_birth: form.date_of_birth || undefined,
        mobile: form.mobile.trim() || undefined,
      };
      if (editing) await api.put(`/patient/family-members/${editing.id}`, payload);
      else await api.post('/patient/family-members', payload);
      toast.success(editing ? 'Family member updated.' : 'Family member added.');
      setModalOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/patient/family-members/${deleteTarget.id}`);
      toast.success('Family member removed.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Family members</h1>
          <p className="page-sub">Keep patient details for family members in one place. Appointment booking is completed using the account holder profile.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add family member</button>
        </div>
      </div>

      {loading && <LoadingState label="Loading family members…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && members && (
        <>
          {members.length === 0 ? (
            <EmptyState
              title="No family members added"
              message="Add family member details to keep them ready for future appointments and reference."
              action={<button type="button" className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Add family member</button>}
            />
          ) : (
            <div className="grid-3">
              {members.map((m) => (
                <div className="card" key={m.id} style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div className="flex-row" style={{ justifyContent: 'space-between' }}>
                    <span className="feature-icon" style={{ width: 36, height: 36, marginBottom: 0 }}><Users size={17} /></span>
                    <span className="badge badge-teal">{m.relation}</span>
                  </div>
                  <div className="card-title">{m.full_name}</div>
                  <div className="small-muted">
                    {m.gender ? `${m.gender.charAt(0).toUpperCase()}${m.gender.slice(1)}` : 'Gender not specified'}
                    {m.date_of_birth ? ` · DOB ${formatDate(m.date_of_birth)}` : ''}
                  </div>
                  <div className="small-muted">Mobile: {m.mobile || 'Not provided'}</div>
                  <div className="card-actions" style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(m)}><Pencil size={13} /> Edit</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(m)}><Trash2 size={13} /> Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit family member' : 'Add family member'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="family-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add family member'}
            </button>
          </>
        }
      >
        <form id="family-form" onSubmit={save} noValidate>
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="fm-name">Full name *</label>
              <input id="fm-name" name="full_name" className={`input ${errors.full_name ? 'has-error' : ''}`} value={form.full_name} onChange={onChange} maxLength={150} />
              {errors.full_name && <span className="field-error">{errors.full_name}</span>}
            </div>
            <div className="field">
              <label htmlFor="fm-relation">Relation *</label>
              <input id="fm-relation" name="relation" className={`input ${errors.relation ? 'has-error' : ''}`} value={form.relation} onChange={onChange} placeholder="e.g. Spouse, Child, Parent" maxLength={50} />
              {errors.relation && <span className="field-error">{errors.relation}</span>}
            </div>
            <div className="field">
              <label htmlFor="fm-gender">Gender</label>
              <select id="fm-gender" name="gender" className="select" value={form.gender} onChange={onChange}>
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="fm-dob">Date of birth</label>
              <input id="fm-dob" name="date_of_birth" type="date" className="input" max={new Date().toISOString().slice(0, 10)} value={form.date_of_birth} onChange={onChange} />
              {errors.date_of_birth && <span className="field-error">{errors.date_of_birth}</span>}
            </div>
            <div className="field">
              <label htmlFor="fm-mobile">Mobile number</label>
              <input id="fm-mobile" name="mobile" className="input" value={form.mobile} onChange={onChange} maxLength={20} inputMode="tel" placeholder="Optional" />
              {errors.mobile && <span className="field-error">{errors.mobile}</span>}
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Remove family member"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Removing…' : 'Remove member'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Remove <strong>{deleteTarget?.full_name}</strong> from your saved family members? This does not affect past appointments.
        </p>
      </Modal>
    </>
  );
}
