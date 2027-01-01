'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import useApi from '@/hooks/useApi';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';

const emptyForm = {
  full_name: '',
  mobile: '',
  email: '',
  city: '',
  source: 'phone',
  status: 'new',
  priority: 'medium',
  assigned_to_user_id: '',
  test_id: '',
  package_id: '',
  estimated_value: '',
  interest_notes: '',
  lost_reason: '',
  note: '',
};

/**
 * Create / edit CRM lead modal. Pass `lead` to edit; omit to create.
 * `onSaved(leadDetail)` is called with the API response after save.
 */
export default function LeadFormModal({ open, onClose, lead, meta, onSaved }) {
  const editing = Boolean(lead);
  const { data: testsData } = useApi(open ? '/admin/tests' : null, { per_page: 100 });
  const { data: packages } = useApi(open ? '/admin/packages' : null);
  const tests = (testsData?.items || []).filter((t) => t.status === 'active');
  const packageList = (packages || []).filter((p) => p.status === 'active');

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (lead) {
      setForm({
        full_name: lead.full_name || '',
        mobile: lead.mobile || '',
        email: lead.email || '',
        city: lead.city || '',
        source: lead.source || 'phone',
        status: lead.status || 'new',
        priority: lead.priority || 'medium',
        assigned_to_user_id: lead.assigned_to_user_id ? String(lead.assigned_to_user_id) : '',
        test_id: lead.test_id ? String(lead.test_id) : '',
        package_id: lead.package_id ? String(lead.package_id) : '',
        estimated_value: lead.estimated_value !== null && lead.estimated_value !== undefined ? String(lead.estimated_value) : '',
        interest_notes: lead.interest_notes || '',
        lost_reason: lead.lost_reason || '',
        note: '',
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
    setFormError('');
  }, [open, lead]);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.full_name.trim()) errs.full_name = 'Full name is required.';
    if (!form.mobile.trim() && !form.email.trim()) errs.mobile = 'Enter a mobile number or email address.';
    else if (form.mobile.trim() && !/^[0-9+\-\s]{7,20}$/.test(form.mobile.trim())) errs.mobile = 'Enter a valid mobile number.';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (form.estimated_value !== '' && (Number.isNaN(Number(form.estimated_value)) || Number(form.estimated_value) < 0)) {
      errs.estimated_value = 'Enter a valid estimated value.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        full_name: form.full_name.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim() || undefined,
        city: form.city.trim() || undefined,
        source: form.source,
        status: form.status,
        priority: form.priority,
        assigned_to_user_id: form.assigned_to_user_id ? Number(form.assigned_to_user_id) : undefined,
        test_id: form.test_id ? Number(form.test_id) : undefined,
        package_id: form.package_id ? Number(form.package_id) : undefined,
        estimated_value: form.estimated_value === '' ? undefined : Number(form.estimated_value),
        interest_notes: form.interest_notes.trim() || undefined,
        lost_reason: form.status === 'lost' ? (form.lost_reason.trim() || undefined) : undefined,
        note: form.note.trim() || undefined,
      };
      const { data } = editing
        ? await api.put(`/admin/crm/leads/${lead.id}`, payload)
        : await api.post('/admin/crm/leads', payload);
      toast.success(editing ? 'Lead updated.' : 'Lead created.');
      onSaved?.(data.data);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err, 'Could not save the lead.'));
    } finally {
      setSaving(false);
    }
  };

  const statusOptions = (meta?.lead_statuses || []).filter((s) => s.value !== 'converted' || lead?.status === 'converted');
  const showLost = form.status === 'lost';

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose?.()}
      title={editing ? `Edit lead ${lead?.lead_ref || ''}` : 'New CRM lead'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="crm-lead-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Savingâ€¦' : editing ? 'Save changes' : 'Create lead'}
          </button>
        </>
      }
    >
      <form id="crm-lead-form" onSubmit={save} noValidate>
        {formError && <div className="alert alert-error" role="alert">{formError}</div>}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="crm-l-name">Full name *</label>
            <input id="crm-l-name" name="full_name" className={`input ${errors.full_name ? 'has-error' : ''}`} value={form.full_name} onChange={onChange} maxLength={150} />
            {errors.full_name && <span className="field-error">{errors.full_name}</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-mobile">Mobile number</label>
            <input id="crm-l-mobile" name="mobile" className={`input ${errors.mobile ? 'has-error' : ''}`} value={form.mobile} onChange={onChange} maxLength={20} inputMode="tel" />
            {errors.mobile ? <span className="field-error">{errors.mobile}</span> : <span className="hint">Mobile or email is required.</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-email">Email address</label>
            <input id="crm-l-email" name="email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={onChange} maxLength={190} />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-city">City</label>
            <input id="crm-l-city" name="city" className={`input ${errors.city ? 'has-error' : ''}`} value={form.city} onChange={onChange} maxLength={100} />
            {errors.city && <span className="field-error">{errors.city}</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-source">Source *</label>
            <select id="crm-l-source" name="source" className={`select ${errors.source ? 'has-error' : ''}`} value={form.source} onChange={onChange}>
              {(meta?.lead_sources || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            {errors.source && <span className="field-error">{errors.source}</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-status">Status *</label>
            <select id="crm-l-status" name="status" className={`select ${errors.status ? 'has-error' : ''}`} value={form.status} onChange={onChange} disabled={editing && lead?.status === 'converted'}>
              {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            {errors.status && <span className="field-error">{errors.status}</span>}
            {editing && lead?.status === 'converted' && <span className="hint">Converted leads keep this status.</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-priority">Priority</label>
            <select id="crm-l-priority" name="priority" className="select" value={form.priority} onChange={onChange}>
              {(meta?.lead_priorities || []).map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="crm-l-assigned">Assigned to</label>
            <select id="crm-l-assigned" name="assigned_to_user_id" className={`select ${errors.assigned_to_user_id ? 'has-error' : ''}`} value={form.assigned_to_user_id} onChange={onChange}>
              <option value="">Unassigned</option>
              {(meta?.staff || []).map((s) => <option key={s.id} value={s.id}>{s.name} Â· {s.role_label}</option>)}
            </select>
            {errors.assigned_to_user_id && <span className="field-error">{errors.assigned_to_user_id}</span>}
          </div>
          <div className="field">
            <label htmlFor="crm-l-test">Interested test (optional)</label>
            <select id="crm-l-test" name="test_id" className="select" value={form.test_id} onChange={onChange}>
              <option value="">None</option>
              {tests.map((t) => <option key={t.id} value={t.id}>{t.name} Â· â‚¹{t.price}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="crm-l-package">Interested package (optional)</label>
            <select id="crm-l-package" name="package_id" className="select" value={form.package_id} onChange={onChange}>
              <option value="">None</option>
              {packageList.map((p) => <option key={p.id} value={p.id}>{p.name} Â· â‚¹{p.price}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="crm-l-value">Estimated value (â‚¹)</label>
            <input id="crm-l-value" name="estimated_value" type="number" min="0" step="0.01" className={`input ${errors.estimated_value ? 'has-error' : ''}`} value={form.estimated_value} onChange={onChange} />
            {errors.estimated_value && <span className="field-error">{errors.estimated_value}</span>}
          </div>
          <div className="field span-2">
            <label htmlFor="crm-l-interest">Interest / requirements</label>
            <textarea id="crm-l-interest" name="interest_notes" className={`textarea ${errors.interest_notes ? 'has-error' : ''}`} value={form.interest_notes} onChange={onChange} maxLength={5000} placeholder="What tests or packages is the lead interested in?" />
            {errors.interest_notes && <span className="field-error">{errors.interest_notes}</span>}
          </div>
          {showLost && (
            <div className="field span-2">
              <label htmlFor="crm-l-lost">Lost reason</label>
              <input id="crm-l-lost" name="lost_reason" className={`input ${errors.lost_reason ? 'has-error' : ''}`} value={form.lost_reason} onChange={onChange} maxLength={255} placeholder="e.g. Chose another laboratory" />
              {errors.lost_reason && <span className="field-error">{errors.lost_reason}</span>}
            </div>
          )}
          <div className="field span-2">
            <label htmlFor="crm-l-note">{editing ? 'Note for status / assignment activity (optional)' : 'Initial note (optional)'}</label>
            <textarea id="crm-l-note" name="note" className="textarea" value={form.note} onChange={onChange} maxLength={2000} placeholder={editing ? 'Added to the activity timeline with status/assignment changes' : 'Recorded as the first note in the CRM timeline'} />
          </div>
        </div>
        <p className="small-muted">All CRM records and lead details should be fictional during development and QA.</p>
      </form>
    </Modal>
  );
}
