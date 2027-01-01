'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarOff, Clock, Pencil, Plus, Save, Settings, Trash2 } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatDate, formatTime, getErrorMessage, getFieldErrors, todayISO } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/common/Modal';
import { BRAND } from '@/lib/brand';

const emptySlot = { label: '', start_time: '08:00', end_time: '09:00', max_appointments: 4, status: 'active', sort_order: 0 };

export default function AdminSettingsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('settings.manage');
  const [tab, setTab] = useState('settings');

  const { data: settings, loading, error, reload } = useApi('/admin/settings');
  const { data: slots, loading: slotsLoading, error: slotsError, reload: reloadSlots } = useApi('/admin/time-slots');

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        lab_name: settings.lab_name || '',
        slogan: settings.slogan || '',
        contact_phone: BRAND.phone,
        instagram_url: settings.instagram_url || '',
        facebook_url: settings.facebook_url || '',
        lab_address: settings.lab_address || '',
        lab_email: settings.lab_email || '',
        lab_operating_hours: settings.lab_operating_hours || '',
        report_contact_info: settings.report_contact_info || '',
        daily_capacity: settings.daily_capacity,
        home_collection_enabled: Boolean(settings.home_collection_enabled),
        home_collection_charge: settings.home_collection_charge,
        cancellation_policy: settings.cancellation_policy || '',
        report_note: settings.report_note || '',
      });
    }
  }, [settings]);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.lab_name.trim()) errs.lab_name = 'Laboratory name is required.';
    if (!/^\d+$/.test(String(form.daily_capacity)) || Number(form.daily_capacity) < 1) errs.daily_capacity = 'Enter a positive whole number.';
    if (Number(form.home_collection_charge) < 0 || Number.isNaN(Number(form.home_collection_charge))) errs.home_collection_charge = 'Enter zero or a positive amount.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      await api.put('/admin/settings', {
        ...form,
        daily_capacity: Number(form.daily_capacity),
        home_collection_charge: Number(form.home_collection_charge),
        home_collection_enabled: form.home_collection_enabled ? '1' : '0',
      });
      toast.success('Settings saved.');
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Time slots
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [slotEditing, setSlotEditing] = useState(null);
  const [slotForm, setSlotForm] = useState(emptySlot);
  const [slotErrors, setSlotErrors] = useState({});
  const [slotFormError, setSlotFormError] = useState('');
  const [slotSaving, setSlotSaving] = useState(false);
  const [slotDeleteTarget, setSlotDeleteTarget] = useState(null);
  const [slotDeleteError, setSlotDeleteError] = useState('');
  const [slotDeleting, setSlotDeleting] = useState(false);

  const openSlotNew = () => {
    setSlotEditing(null);
    setSlotForm({ ...emptySlot, sort_order: (slots?.length || 0) + 1 });
    setSlotErrors({});
    setSlotFormError('');
    setSlotModalOpen(true);
  };

  const openSlotEdit = (slot) => {
    setSlotEditing(slot);
    setSlotForm({
      label: slot.label,
      start_time: (slot.start_time || '').slice(0, 5),
      end_time: (slot.end_time || '').slice(0, 5),
      max_appointments: slot.max_appointments,
      status: slot.status,
      sort_order: slot.sort_order,
    });
    setSlotErrors({});
    setSlotFormError('');
    setSlotModalOpen(true);
  };

  const saveSlot = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!slotForm.label.trim()) errs.label = 'Label is required.';
    if (!slotForm.start_time) errs.start_time = 'Start time is required.';
    if (!slotForm.end_time) errs.end_time = 'End time is required.';
    if (!slotForm.max_appointments || Number(slotForm.max_appointments) < 1) errs.max_appointments = 'Enter a positive capacity.';
    setSlotErrors(errs);
    if (Object.keys(errs).length) return;

    setSlotSaving(true);
    setSlotFormError('');
    try {
      const payload = {
        label: slotForm.label.trim(),
        start_time: slotForm.start_time,
        end_time: slotForm.end_time,
        max_appointments: Number(slotForm.max_appointments),
        status: slotForm.status,
        sort_order: Number(slotForm.sort_order) || 0,
      };
      if (slotEditing) await api.put(`/admin/time-slots/${slotEditing.id}`, payload);
      else await api.post('/admin/time-slots', payload);
      toast.success(slotEditing ? 'Time slot updated.' : 'Time slot created.');
      setSlotModalOpen(false);
      reloadSlots();
    } catch (err) {
      setSlotErrors(getFieldErrors(err));
      setSlotFormError(getErrorMessage(err));
    } finally {
      setSlotSaving(false);
    }
  };

  const confirmSlotDelete = async () => {
    if (!slotDeleteTarget) return;
    setSlotDeleting(true);
    setSlotDeleteError('');
    try {
      await api.delete(`/admin/time-slots/${slotDeleteTarget.id}`);
      toast.success('Time slot deleted.');
      setSlotDeleteTarget(null);
      reloadSlots();
    } catch (err) {
      setSlotDeleteError(getErrorMessage(err));
    } finally {
      setSlotDeleting(false);
    }
  };

  // Holidays / unavailable dates
  const { data: blockedDates, loading: blockedLoading, error: blockedError, reload: reloadBlocked } = useApi('/admin/blocked-dates');
  const [blockedForm, setBlockedForm] = useState({ blocked_date: '', reason: '' });
  const [blockedFormError, setBlockedFormError] = useState('');
  const [blockedSaving, setBlockedSaving] = useState(false);
  const [blockedDeleteId, setBlockedDeleteId] = useState(null);

  const addBlockedDate = async (e) => {
    e.preventDefault();
    if (!blockedForm.blocked_date) {
      setBlockedFormError('Choose a date to mark unavailable.');
      return;
    }
    setBlockedSaving(true);
    setBlockedFormError('');
    try {
      await api.post('/admin/blocked-dates', {
        blocked_date: blockedForm.blocked_date,
        reason: blockedForm.reason.trim() || undefined,
      });
      toast.success('Date marked unavailable.');
      setBlockedForm({ blocked_date: '', reason: '' });
      reloadBlocked();
    } catch (err) {
      setBlockedFormError(getErrorMessage(err, 'Could not block this date.'));
    } finally {
      setBlockedSaving(false);
    }
  };

  const removeBlockedDate = async (id) => {
    setBlockedDeleteId(id);
    try {
      await api.delete(`/admin/blocked-dates/${id}`);
      toast.success('Blocked date removed.');
      reloadBlocked();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove the blocked date.'));
    } finally {
      setBlockedDeleteId(null);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings &amp; time slots</h1>
          <p className="page-sub">Configure laboratory branding, appointment capacity, home collection settings and collection time slots.</p>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>Laboratory settings</button>
        <button type="button" className={`tab ${tab === 'slots' ? 'active' : ''}`} onClick={() => setTab('slots')}>Time slots</button>
        <button type="button" className={`tab ${tab === 'holidays' ? 'active' : ''}`} onClick={() => setTab('holidays')}>Holidays &amp; unavailable dates</button>
      </div>

      {tab === 'settings' && (
        <>
          {loading && <LoadingState label="Loading settingsâ€¦" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && form && (
            <form onSubmit={saveSettings} noValidate>
              <div className="detail-grid">
                <div className="stack">
                  <div className="panel">
                    <div className="panel-head"><h2><Settings size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Branding &amp; contact</h2></div>
                    <div className="panel-body">
                      <div className="form-grid">
                        <div className="field">
                          <label htmlFor="s-labname">Laboratory name *</label>
                          <input id="s-labname" name="lab_name" className={`input ${errors.lab_name ? 'has-error' : ''}`} value={form.lab_name} onChange={onChange} disabled={!canManage} maxLength={150} />
                          {errors.lab_name && <span className="field-error">{errors.lab_name}</span>}
                        </div>
                        <div className="field">
                          <label htmlFor="s-slogan">Slogan</label>
                          <input id="s-slogan" name="slogan" className="input" value={form.slogan} onChange={onChange} disabled={!canManage} maxLength={200} />
                        </div>
                        <div className="field">
                          <label htmlFor="s-phone">Contact phone</label>
                          <input id="s-phone" name="contact_phone" className="input" value={form.contact_phone} onChange={onChange} disabled={!canManage} maxLength={30} />
                        </div>
                        <div className="field">
                          <label htmlFor="s-email">Laboratory email (optional)</label>
                          <input id="s-email" name="lab_email" type="email" className={`input ${errors.lab_email ? 'has-error' : ''}`} value={form.lab_email} onChange={onChange} disabled={!canManage} maxLength={190} placeholder="Only publish an email if officially confirmed" />
                          {errors.lab_email && <span className="field-error">{errors.lab_email}</span>}
                        </div>
                        <div className="field">
                          <label htmlFor="s-instagram">Instagram URL</label>
                          <input id="s-instagram" name="instagram_url" className={`input ${errors.instagram_url ? 'has-error' : ''}`} value={form.instagram_url} onChange={onChange} disabled={!canManage} maxLength={255} />
                          {errors.instagram_url && <span className="field-error">{errors.instagram_url}</span>}
                        </div>
                        <div className="field">
                          <label htmlFor="s-facebook">Facebook URL</label>
                          <input id="s-facebook" name="facebook_url" className={`input ${errors.facebook_url ? 'has-error' : ''}`} value={form.facebook_url} onChange={onChange} disabled={!canManage} maxLength={255} />
                          {errors.facebook_url && <span className="field-error">{errors.facebook_url}</span>}
                        </div>
                        <div className="field span-2">
                          <label htmlFor="s-address">Laboratory address (optional)</label>
                          <textarea id="s-address" name="lab_address" className="textarea" value={form.lab_address} onChange={onChange} disabled={!canManage} maxLength={500} placeholder="Only publish an address if officially confirmed" />
                          <span className="hint">Leave blank if the laboratory address is not yet confirmed for public display.</span>
                        </div>
                        <div className="field span-2">
                          <label htmlFor="s-hours">Operating hours (optional)</label>
                          <input id="s-hours" name="lab_operating_hours" className="input" value={form.lab_operating_hours} onChange={onChange} disabled={!canManage} maxLength={190} placeholder="e.g. Monâ€“Sat, 7:00 AM â€“ 8:00 PM" />
                          <span className="hint">Shown as laboratory information where configured. Leave blank if not confirmed.</span>
                        </div>
                        <div className="field span-2">
                          <label htmlFor="s-report-contact">Report contact information (optional)</label>
                          <textarea id="s-report-contact" name="report_contact_info" className="textarea" value={form.report_contact_info} onChange={onChange} disabled={!canManage} maxLength={500} placeholder="Contact details printed on reports / invoices for report queries" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="panel">
                    <div className="panel-head"><h2>Booking capacity &amp; home collection</h2></div>
                    <div className="panel-body">
                      <div className="form-grid">
                        <div className="field">
                          <label htmlFor="s-capacity">Daily appointment capacity *</label>
                          <input id="s-capacity" name="daily_capacity" type="number" min="1" className={`input ${errors.daily_capacity ? 'has-error' : ''}`} value={form.daily_capacity} onChange={onChange} disabled={!canManage} />
                          <span className="hint">Maximum active appointments per date across all slots.</span>
                          {errors.daily_capacity && <span className="field-error">{errors.daily_capacity}</span>}
                        </div>
                        <div className="field">
                          <label htmlFor="s-charge">Home collection charge (â‚¹)</label>
                          <input id="s-charge" name="home_collection_charge" type="number" step="0.01" min="0" className={`input ${errors.home_collection_charge ? 'has-error' : ''}`} value={form.home_collection_charge} onChange={onChange} disabled={!canManage} />
                          <span className="hint">Added to the booking total for home collection appointments.</span>
                          {errors.home_collection_charge && <span className="field-error">{errors.home_collection_charge}</span>}
                        </div>
                        <div className="field span-2">
                          <label className="check-row">
                            <input type="checkbox" name="home_collection_enabled" checked={form.home_collection_enabled} onChange={onChange} disabled={!canManage} /> Enable home sample collection for online booking
                          </label>
                        </div>
                        <div className="field span-2">
                          <label htmlFor="s-cancel">Cancellation policy</label>
                          <textarea id="s-cancel" name="cancellation_policy" className="textarea" value={form.cancellation_policy} onChange={onChange} disabled={!canManage} maxLength={1000} />
                        </div>
                        <div className="field span-2">
                          <label htmlFor="s-report">Report note (appears on report workflow / invoices)</label>
                          <textarea id="s-report" name="report_note" className="textarea" value={form.report_note} onChange={onChange} disabled={!canManage} maxLength={1000} />
                        </div>
                      </div>
                      {canManage && (
                        <div className="form-actions">
                          <button type="submit" className="btn btn-primary" disabled={saving}>
                            <Save size={15} /> {saving ? 'Savingâ€¦' : 'Save settings'}
                          </button>
                          <button type="button" className="btn btn-ghost" onClick={reload} disabled={saving}>Reload</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <aside className="panel">
                  <div className="panel-head"><h2>Notes</h2></div>
                  <div className="panel-body">
                    <div className="alert alert-info">
                      <span>Only publish laboratory contact details that have been officially confirmed. Blank address or email fields are hidden from the public website.</span>
                    </div>
                    <ul className="info-list" style={{ marginTop: '0.8rem' }}>
                      <li style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>â€¢ Daily capacity is enforced when booking appointments online or from the admin panel.</li>
                      <li style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>â€¢ Each time slot also has its own maximum appointment capacity.</li>
                      <li style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>â€¢ Simulated payment workflow â€” no live payment credentials are stored.</li>
                    </ul>
                  </div>
                </aside>
              </div>
            </form>
          )}
        </>
      )}

      {tab === 'slots' && (
        <>
          <div className="panel">
            <div className="panel-head">
              <h2><Clock size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Collection time slots</h2>
              {canManage && <button type="button" className="btn btn-primary btn-sm" onClick={openSlotNew}><Plus size={14} /> New time slot</button>}
            </div>
            <div className="panel-body" style={{ padding: 0 }}>
              {slotsLoading && <LoadingState label="Loading time slotsâ€¦" />}
              {slotsError && <ErrorState error={slotsError} onRetry={reloadSlots} />}
              {!slotsLoading && !slotsError && slots && (
                <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Label</th>
                        <th>Start</th>
                        <th>End</th>
                        <th>Capacity</th>
                        <th>Sort order</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {slots.length === 0 && <tr><td colSpan={7} className="table-empty">No time slots configured.</td></tr>}
                      {slots.map((slot) => (
                        <tr key={slot.id}>
                          <td className="cell-strong">{slot.label}</td>
                          <td>{formatTime(slot.start_time)}</td>
                          <td>{formatTime(slot.end_time)}</td>
                          <td>{slot.max_appointments} appointments</td>
                          <td>{slot.sort_order}</td>
                          <td><StatusBadge status={slot.status} /></td>
                          <td>
                            {canManage && (
                              <div className="table-actions">
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openSlotEdit(slot)}><Pencil size={13} /> Edit</button>
                                <button type="button" className="btn btn-danger btn-sm" onClick={() => { setSlotDeleteError(''); setSlotDeleteTarget(slot); }}><Trash2 size={13} /> Delete</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
          <p className="small-muted">Slots with existing appointments cannot be deleted; mark them inactive instead.</p>
        </>
      )}

      {tab === 'holidays' && (
        <>
          {canManage && (
            <div className="panel">
              <div className="panel-head">
                <h2><CalendarOff size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Mark a date unavailable (laboratory holiday)</h2>
              </div>
              <div className="panel-body">
                <form className="filters-row" onSubmit={addBlockedDate} noValidate>
                  <div className="field">
                    <label className="field-label" htmlFor="bd-date">Date *</label>
                    <input
                      id="bd-date"
                      type="date"
                      className="input"
                      min={todayISO()}
                      value={blockedForm.blocked_date}
                      onChange={(e) => { setBlockedForm((p) => ({ ...p, blocked_date: e.target.value })); setBlockedFormError(''); }}
                    />
                  </div>
                  <div className="field" style={{ flex: '1 1 260px' }}>
                    <label className="field-label" htmlFor="bd-reason">Reason (optional)</label>
                    <input
                      id="bd-reason"
                      className="input"
                      value={blockedForm.reason}
                      onChange={(e) => setBlockedForm((p) => ({ ...p, reason: e.target.value }))}
                      maxLength={190}
                      placeholder="e.g. Public holiday, maintenance"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={blockedSaving}>
                    <Plus size={15} /> {blockedSaving ? 'Savingâ€¦' : 'Mark unavailable'}
                  </button>
                </form>
                {blockedFormError && <div className="alert alert-error mt-1" role="alert">{blockedFormError}</div>}
                <p className="small-muted" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
                  Customers cannot book any collection on these dates. Home collections already scheduled on a newly blocked date are not cancelled automatically â€” reschedule or cancel them from the booking.
                </p>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-head"><h2>Unavailable dates</h2></div>
            <div className="panel-body" style={{ padding: 0 }}>
              {blockedLoading && <LoadingState label="Loading blocked datesâ€¦" />}
              {blockedError && <ErrorState error={blockedError} onRetry={reloadBlocked} />}
              {!blockedLoading && !blockedError && blockedDates && (
                <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Reason</th>
                        <th>Added by</th>
                        <th>Added at</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {blockedDates.length === 0 && <tr><td colSpan={5} className="table-empty">No blocked dates configured.</td></tr>}
                      {blockedDates.map((b) => (
                        <tr key={b.id}>
                          <td className="cell-strong">{formatDate(b.blocked_date)}</td>
                          <td>{b.reason || 'â€”'}</td>
                          <td>{b.created_by_name || 'â€”'}</td>
                          <td>{formatDate(b.created_at)}</td>
                          <td>
                            {canManage && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => removeBlockedDate(b.id)} disabled={blockedDeleteId === b.id}>
                                <Trash2 size={13} /> Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <Modal
        open={slotModalOpen}
        onClose={() => !slotSaving && setSlotModalOpen(false)}
        title={slotEditing ? 'Edit time slot' : 'New time slot'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSlotModalOpen(false)} disabled={slotSaving}>Cancel</button>
            <button type="submit" form="slot-form" className="btn btn-primary" disabled={slotSaving}>
              {slotSaving ? 'Savingâ€¦' : slotEditing ? 'Save time slot' : 'Create time slot'}
            </button>
          </>
        }
      >
        <form id="slot-form" onSubmit={saveSlot} noValidate>
          {slotFormError && <div className="alert alert-error" role="alert">{slotFormError}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="sl-label">Slot label *</label>
              <input id="sl-label" className={`input ${slotErrors.label ? 'has-error' : ''}`} value={slotForm.label} onChange={(e) => setSlotForm((p) => ({ ...p, label: e.target.value }))} maxLength={80} placeholder="e.g. 09:00 AM - 10:00 AM" />
              {slotErrors.label && <span className="field-error">{slotErrors.label}</span>}
            </div>
            <div className="field">
              <label htmlFor="sl-start">Start time *</label>
              <input id="sl-start" type="time" className={`input ${slotErrors.start_time ? 'has-error' : ''}`} value={slotForm.start_time} onChange={(e) => setSlotForm((p) => ({ ...p, start_time: e.target.value }))} />
              {slotErrors.start_time && <span className="field-error">{slotErrors.start_time}</span>}
            </div>
            <div className="field">
              <label htmlFor="sl-end">End time *</label>
              <input id="sl-end" type="time" className={`input ${slotErrors.end_time ? 'has-error' : ''}`} value={slotForm.end_time} onChange={(e) => setSlotForm((p) => ({ ...p, end_time: e.target.value }))} />
              {slotErrors.end_time && <span className="field-error">{slotErrors.end_time}</span>}
            </div>
            <div className="field">
              <label htmlFor="sl-cap">Max appointments per slot *</label>
              <input id="sl-cap" type="number" min="1" max="200" className={`input ${slotErrors.max_appointments ? 'has-error' : ''}`} value={slotForm.max_appointments} onChange={(e) => setSlotForm((p) => ({ ...p, max_appointments: e.target.value }))} />
              {slotErrors.max_appointments && <span className="field-error">{slotErrors.max_appointments}</span>}
            </div>
            <div className="field">
              <label htmlFor="sl-status">Status</label>
              <select id="sl-status" className="select" value={slotForm.status} onChange={(e) => setSlotForm((p) => ({ ...p, status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="sl-order">Sort order</label>
              <input id="sl-order" type="number" className="input" value={slotForm.sort_order} onChange={(e) => setSlotForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(slotDeleteTarget)}
        onClose={() => !slotDeleting && setSlotDeleteTarget(null)}
        title="Delete time slot"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSlotDeleteTarget(null)} disabled={slotDeleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmSlotDelete} disabled={slotDeleting}>
              {slotDeleting ? 'Deletingâ€¦' : 'Delete time slot'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>Delete time slot <strong>{slotDeleteTarget?.label}</strong>? This is only possible if no appointments reference it.</p>
        {slotDeleteError && <div className="alert alert-error mt-2" role="alert">{slotDeleteError}</div>}
      </Modal>
    </>
  );
}
