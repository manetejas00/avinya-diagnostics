'use client';

import { useState } from 'react';
import { Link } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Search, UserRound } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatDate, formatDateTime, getErrorMessage, getFieldErrors } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';

const emptyPatient = {
  full_name: '',
  mobile: '',
  email: '',
  gender: '',
  date_of_birth: '',
  address_line: '',
  city: '',
  state: '',
  pincode: '',
};

export default function AdminPatientsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('patients.manage');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi('/admin/patients', { search, page, per_page: 15 });

  const [viewId, setViewId] = useState(null);
  const { data: detail, loading: detailLoading, error: detailError, reload: reloadDetail } = useApi(viewId ? `/admin/patients/${viewId}` : null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyPatient);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(emptyPatient);
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (patient) => {
    setEditing(patient);
    setForm({
      full_name: patient.full_name || '',
      mobile: patient.mobile || '',
      email: patient.email || '',
      gender: patient.gender || '',
      date_of_birth: patient.date_of_birth || '',
      address_line: patient.address_line || '',
      city: patient.city || '',
      state: patient.state || '',
      pincode: patient.pincode || '',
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
    if (!form.full_name.trim()) errs.full_name = 'Full name is required.';
    if (!form.mobile.trim()) errs.mobile = 'Mobile number is required.';
    else if (!/^[0-9+\-\s]{7,20}$/.test(form.mobile.trim())) errs.mobile = 'Enter a valid mobile number.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        full_name: form.full_name.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim() || undefined,
        gender: form.gender || undefined,
        date_of_birth: form.date_of_birth || undefined,
        address_line: form.address_line.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        pincode: form.pincode.trim() || undefined,
      };
      if (editing) await api.put(`/admin/patients/${editing.id}`, payload);
      else await api.post('/admin/patients', payload);
      toast.success(editing ? 'Patient updated.' : 'Patient created.');
      setModalOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="page-sub">Search patient records and view appointment history. Patient accounts are also created during online registration.</p>
        </div>
        <div className="head-actions">
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New patient</button>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form className="filters-row" onSubmit={(e) => { e.preventDefault(); setSearch(searchInput.trim()); setPage(1); }}>
            <div className="search-box" style={{ flex: '1 1 280px' }}>
              <Search size={16} />
              <input className="input" type="search" placeholder="Search by name, mobile or emailâ€¦" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {search && <button type="button" className="btn btn-ghost" onClick={() => { setSearch(''); setSearchInput(''); setPage(1); }}>Clear</button>}
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading patientsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No patients found" message="Try a different search, or add a new patient." action={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>New patient</button> : null} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Mobile</th>
                    <th>Email</th>
                    <th>Gender</th>
                    <th>City</th>
                    <th>Appointments</th>
                    <th>Created</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <span className="cell-strong">{p.full_name}</span>
                        <div className="cell-sub">Patient #{p.id}{p.user_id ? ` Â· linked account #${p.user_id}` : ' Â· counter patient'}</div>
                      </td>
                      <td>{p.mobile}</td>
                      <td>{p.email || 'â€”'}</td>
                      <td>{p.gender || 'â€”'}</td>
                      <td>{p.city || 'â€”'}</td>
                      <td>{p.appointment_count}</td>
                      <td>{formatDate(p.created_at)}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewId(p.id)}><Eye size={13} /> View</button>
                          {canManage && <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}><Pencil size={13} /> Edit</button>}
                        </div>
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
        open={Boolean(viewId)}
        onClose={() => setViewId(null)}
        title="Patient details"
        size="lg"
        footer={<button type="button" className="btn btn-ghost" onClick={() => setViewId(null)}>Close</button>}
      >
        {detailLoading && <LoadingState label="Loading patientâ€¦" />}
        {detailError && <ErrorState error={detailError} onRetry={reloadDetail} />}
        {detail && (
          <>
            <div className="info-list mb-2">
              <div className="row"><dt>Full name</dt><dd>{detail.full_name}</dd></div>
              <div className="row"><dt>Mobile</dt><dd>{detail.mobile}</dd></div>
              <div className="row"><dt>Email</dt><dd>{detail.email || 'â€”'}</dd></div>
              <div className="row"><dt>Gender</dt><dd>{detail.gender || 'â€”'}</dd></div>
              <div className="row"><dt>Date of birth</dt><dd>{detail.date_of_birth ? formatDate(detail.date_of_birth) : 'â€”'}</dd></div>
              <div className="row"><dt>Address</dt><dd>{[detail.address_line, detail.city, detail.state, detail.pincode].filter(Boolean).join(', ') || 'â€”'}</dd></div>
              <div className="row"><dt>Registered</dt><dd>{formatDateTime(detail.created_at)}</dd></div>
            </div>
            {detail.family_members?.length > 0 && (
              <div className="mb-2">
                <div className="section-label">Family members</div>
                <div className="chip-list">
                  {detail.family_members.map((m) => <span className="chip" key={m.id}>{m.full_name} ({m.relation})</span>)}
                </div>
              </div>
            )}
            <div className="section-label">Appointments ({detail.appointments?.length || 0})</div>
            {detail.appointments?.length === 0 ? (
              <p className="small-muted">No appointments recorded.</p>
            ) : (
              <div className="table-wrap" style={{ boxShadow: 'none' }}>
                <table className="data-table" style={{ minWidth: 560 }}>
                  <thead>
                    <tr>
                      <th>Appointment</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {detail.appointments.map((a) => (
                      <tr key={a.id}>
                        <td className="ref-link">{a.appointment_ref}</td>
                        <td>{formatDate(a.appointment_date)}<div className="cell-sub">{a.time_slot}</div></td>
                        <td><StatusBadge type="appointment" status={a.status} label={a.status_label || undefined} /></td>
                        <td><StatusBadge type="payment" status={a.payment_status} /></td>
                        <td><Link to={`/admin/appointments/view?id=${a.id}`} className="btn btn-ghost btn-sm">Open</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit patient' : 'New patient'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="patient-form" className="btn btn-primary" disabled={saving}>
              <UserRound size={15} /> {saving ? 'Savingâ€¦' : editing ? 'Save patient' : 'Create patient'}
            </button>
          </>
        }
      >
        <form id="patient-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="pt-name">Full name *</label>
              <input id="pt-name" name="full_name" className={`input ${errors.full_name ? 'has-error' : ''}`} value={form.full_name} onChange={onChange} maxLength={150} />
              {errors.full_name && <span className="field-error">{errors.full_name}</span>}
            </div>
            <div className="field">
              <label htmlFor="pt-mobile">Mobile number *</label>
              <input id="pt-mobile" name="mobile" className={`input ${errors.mobile ? 'has-error' : ''}`} value={form.mobile} onChange={onChange} maxLength={20} inputMode="tel" />
              {errors.mobile && <span className="field-error">{errors.mobile}</span>}
            </div>
            <div className="field">
              <label htmlFor="pt-email">Email</label>
              <input id="pt-email" name="email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={onChange} maxLength={190} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="pt-gender">Gender</label>
              <select id="pt-gender" name="gender" className="select" value={form.gender} onChange={onChange}>
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="pt-dob">Date of birth</label>
              <input id="pt-dob" name="date_of_birth" type="date" className={`input ${errors.date_of_birth ? 'has-error' : ''}`} max={new Date().toISOString().slice(0, 10)} value={form.date_of_birth} onChange={onChange} />
              {errors.date_of_birth && <span className="field-error">{errors.date_of_birth}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="pt-address">Address line</label>
              <input id="pt-address" name="address_line" className={`input ${errors.address_line ? 'has-error' : ''}`} value={form.address_line} onChange={onChange} maxLength={255} />
              {errors.address_line && <span className="field-error">{errors.address_line}</span>}
            </div>
            <div className="field">
              <label htmlFor="pt-city">City</label>
              <input id="pt-city" name="city" className={`input ${errors.city ? 'has-error' : ''}`} value={form.city} onChange={onChange} maxLength={100} />
            </div>
            <div className="field">
              <label htmlFor="pt-state">State</label>
              <input id="pt-state" name="state" className={`input ${errors.state ? 'has-error' : ''}`} value={form.state} onChange={onChange} maxLength={100} />
            </div>
            <div className="field">
              <label htmlFor="pt-pincode">Pincode</label>
              <input id="pt-pincode" name="pincode" className={`input ${errors.pincode ? 'has-error' : ''}`} value={form.pincode} onChange={onChange} maxLength={10} />
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
