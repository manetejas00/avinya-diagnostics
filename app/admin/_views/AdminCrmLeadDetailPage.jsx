'use client';

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Pencil,
  PhoneCall,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatCurrency, formatDateTime, getErrorMessage, getFieldErrors } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/common/Modal';
import LeadFormModal from '@/components/crm/LeadFormModal';

const emptyFollowUp = { subject: '', notes: '', due_at: '', assigned_to_user_id: '' };
const emptyLog = { type: 'call', subject: '', notes: '', outcome: '', assigned_to_user_id: '' };

export default function AdminCrmLeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('crm.manage');
  const { data: lead, loading, error, reload } = useApi(`/admin/crm/leads/view?id=${id}`);
  const { data: meta } = useApi('/admin/crm/meta');

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState('');

  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeOutcome, setCompleteOutcome] = useState('');
  const [completeNotes, setCompleteNotes] = useState('');
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');

  const [activityDeleteTarget, setActivityDeleteTarget] = useState(null);
  const [activityDeleting, setActivityDeleting] = useState(false);

  const [followUp, setFollowUp] = useState(emptyFollowUp);
  const [followUpErrors, setFollowUpErrors] = useState({});
  const [followUpError, setFollowUpError] = useState('');
  const [followUpSaving, setFollowUpSaving] = useState(false);

  const [logForm, setLogForm] = useState(emptyLog);
  const [logErrors, setLogErrors] = useState({});
  const [logError, setLogError] = useState('');
  const [logSaving, setLogSaving] = useState(false);

  const [quickStatus, setQuickStatus] = useState({ status: '', lost_reason: '', note: '' });
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState('');

  useEffect(() => {
    if (lead) {
      setQuickStatus({ status: lead.status, lost_reason: lead.lost_reason || '', note: '' });
    }
  }, [lead?.id, lead?.status, lead?.lost_reason]);

  const staffOptions = meta?.staff || [];

  const submitFollowUp = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!followUp.subject.trim()) errs.subject = 'Subject is required.';
    if (!followUp.due_at) errs.due_at = 'Choose a due date and time.';
    setFollowUpErrors(errs);
    if (Object.keys(errs).length) return;
    setFollowUpSaving(true);
    setFollowUpError('');
    try {
      await api.post(`/admin/crm/leads/view?id=${id}/activities`, {
        type: 'follow_up',
        subject: followUp.subject.trim(),
        notes: followUp.notes.trim() || undefined,
        due_at: followUp.due_at,
        assigned_to_user_id: followUp.assigned_to_user_id ? Number(followUp.assigned_to_user_id) : undefined,
        completed: false,
      });
      toast.success('Follow-up scheduled.');
      setFollowUp(emptyFollowUp);
      setFollowUpErrors({});
      reload();
    } catch (err) {
      setFollowUpErrors(getFieldErrors(err));
      setFollowUpError(getErrorMessage(err));
    } finally {
      setFollowUpSaving(false);
    }
  };

  const submitLog = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!logForm.subject.trim()) errs.subject = 'Subject is required.';
    setLogErrors(errs);
    if (Object.keys(errs).length) return;
    setLogSaving(true);
    setLogError('');
    try {
      await api.post(`/admin/crm/leads/view?id=${id}/activities`, {
        type: logForm.type,
        subject: logForm.subject.trim(),
        notes: logForm.notes.trim() || undefined,
        outcome: logForm.outcome.trim() || undefined,
        assigned_to_user_id: logForm.assigned_to_user_id ? Number(logForm.assigned_to_user_id) : undefined,
        completed: true,
      });
      toast.success('Interaction logged.');
      setLogForm(emptyLog);
      setLogErrors({});
      reload();
    } catch (err) {
      setLogErrors(getFieldErrors(err));
      setLogError(getErrorMessage(err));
    } finally {
      setLogSaving(false);
    }
  };

  const submitQuickStatus = async (e) => {
    e.preventDefault();
    if (!quickStatus.status) return;
    setQuickSaving(true);
    setQuickError('');
    try {
      await api.put(`/admin/crm/leads/view?id=${id}`, {
        status: quickStatus.status,
        lost_reason: quickStatus.status === 'lost' ? (quickStatus.lost_reason.trim() || undefined) : undefined,
        note: quickStatus.note.trim() || undefined,
      });
      toast.success('Lead status updated.');
      setQuickStatus((prev) => ({ ...prev, note: '' }));
      reload();
    } catch (err) {
      setQuickError(getErrorMessage(err));
    } finally {
      setQuickSaving(false);
    }
  };

  const openComplete = (activity) => {
    setCompleteTarget(activity);
    setCompleteOutcome('');
    setCompleteNotes('');
    setCompleteError('');
  };

  const submitComplete = async (e) => {
    e.preventDefault();
    if (!completeTarget) return;
    setCompleting(true);
    setCompleteError('');
    try {
      await api.post(`/admin/crm/activities/${completeTarget.id}/complete`, {
        outcome: completeOutcome.trim() || undefined,
        notes: completeNotes.trim() || undefined,
      });
      toast.success('Activity marked as completed.');
      setCompleteTarget(null);
      reload();
    } catch (err) {
      setCompleteError(getErrorMessage(err));
    } finally {
      setCompleting(false);
    }
  };

  const confirmDeleteActivity = async () => {
    if (!activityDeleteTarget) return;
    setActivityDeleting(true);
    try {
      await api.delete(`/admin/crm/activities/${activityDeleteTarget.id}`);
      toast.success('Activity removed.');
      setActivityDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActivityDeleting(false);
    }
  };

  const confirmConvert = async () => {
    setConverting(true);
    setConvertError('');
    try {
      await api.post(`/admin/crm/leads/view?id=${id}/convert`);
      toast.success('Lead converted to a patient record.');
      setConvertOpen(false);
      reload();
    } catch (err) {
      setConvertError(getErrorMessage(err));
    } finally {
      setConverting(false);
    }
  };

  const confirmDeleteLead = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/crm/leads/view?id=${id}`);
      toast.success('Lead deleted.');
      navigate('/admin/crm/leads');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading leadâ€¦" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!lead) return null;

  const statusOptions = (meta?.lead_statuses || []).filter((s) => s.value !== 'converted' || lead.status === 'converted');
  const isConverted = lead.status === 'converted';
  const canBook = hasPermission('appointments.create');

  return (
    <>
      <div className="breadcrumb-dark">
        <Link to="/admin/crm">CRM Overview</Link> / <Link to="/admin/crm/leads">Leads</Link> / <span>{lead.lead_ref}</span>
      </div>

      <div className="page-head">
        <div>
          <h1 className="page-title">{lead.lead_ref} Â· {lead.full_name}</h1>
          <p className="page-sub">
            {lead.source_label} Â· Created {formatDateTime(lead.created_at)}
            {lead.assigned_to_name ? ` Â· Assigned to ${lead.assigned_to_name}` : ' Â· Unassigned'}
          </p>
        </div>
        <div className="head-actions">
          <StatusBadge type="lead" status={lead.status} label={lead.status_label} />
          <StatusBadge type="priority" status={lead.priority} label={lead.priority_label} />
          {canManage && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
              <Pencil size={14} /> Edit lead
            </button>
          )}
          {canManage && !isConverted && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => { setConvertError(''); setConvertOpen(true); }}>
              <UserCheck size={14} /> Convert to patient
            </button>
          )}
          {canManage && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} /> Delete
            </button>
          )}
          <Link to="/admin/crm/leads" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> All leads</Link>
        </div>
      </div>

      {isConverted && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={16} style={{ flex: 'none', marginTop: 2 }} />
          <span>
            Converted to patient {lead.patient ? `${lead.patient.full_name} (#${lead.patient.id})` : `#${lead.patient_id}`}
            {lead.converted_at ? ` on ${formatDateTime(lead.converted_at)}` : ''}.
            {lead.appointment && lead.appointment.appointment_ref ? ` Linked appointment: ${lead.appointment.appointment_ref}.` : ' You can book an appointment for this patient.'}
          </span>
        </div>
      )}
      {lead.status === 'lost' && (
        <div className="alert alert-warn">
          <span>This lead is marked as lost. {lead.lost_reason ? `Reason: ${lead.lost_reason}` : 'No reason recorded.'}</span>
        </div>
      )}

      <div className="detail-grid">
        <div className="stack">
          <div className="panel">
            <div className="panel-head">
              <h2>Follow-ups &amp; activity</h2>
              <div className="flex-row">
                {lead.activity_counts?.overdue > 0 && <span className="badge badge-danger">{lead.activity_counts.overdue} overdue</span>}
                {lead.activity_counts?.open > 0 && <span className="badge badge-info">{lead.activity_counts.open} open</span>}
                {lead.activity_counts?.due_today > 0 && <span className="badge badge-warn">{lead.activity_counts.due_today} due today</span>}
                <span className="badge badge-neutral">{lead.activity_counts?.completed || 0} completed</span>
              </div>
            </div>
            <div className="panel-body">
              {(lead.activities || []).length === 0 ? (
                <div className="state-box">No activities yet. Log a call or schedule a follow-up from the side panel.</div>
              ) : (
                <div className="crm-activity-list">
                  {lead.activities.map((a) => (
                    <div className={`crm-activity ${a.state}`} key={a.id}>
                      <div className="crm-activity-main">
                        <div className="flex-row" style={{ gap: '0.4rem' }}>
                          <span className="badge badge-neutral">{a.type_label}</span>
                          <StatusBadge type="activity" status={a.state} label={a.state_label} />
                          <strong style={{ fontSize: '0.9rem' }}>{a.subject}</strong>
                        </div>
                        {a.notes && <div className="crm-activity-notes">{a.notes}</div>}
                        {a.outcome && <div className="crm-activity-outcome">Outcome: {a.outcome}</div>}
                        <div className="small-muted" style={{ marginTop: 4 }}>
                          {a.completed_at
                            ? `Completed ${formatDateTime(a.completed_at)}`
                            : a.due_at
                              ? `Due ${formatDateTime(a.due_at)}`
                              : `Created ${formatDateTime(a.created_at)}`}
                          {a.assigned_to_name ? ` Â· Assigned to ${a.assigned_to_name}` : ''}
                          {a.created_by_name ? ` Â· Logged by ${a.created_by_name}` : ''}
                          {a.created_at && (a.completed_at || a.due_at) ? ` Â· Created ${formatDateTime(a.created_at)}` : ''}
                        </div>
                      </div>
                      {canManage && (
                        <div className="crm-activity-actions">
                          {a.state !== 'completed' && (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => openComplete(a)}>
                              <CheckCircle2 size={13} /> Complete
                            </button>
                          )}
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setActivityDeleteTarget(a)} aria-label="Delete activity">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {lead.contact_message && (
            <div className="panel">
              <div className="panel-head">
                <h2>Website contact enquiry</h2>
                <span className="badge badge-teal">{lead.contact_message.status}</span>
              </div>
              <div className="panel-body">
                <div className="info-list mb-2">
                  <div className="row"><dt>Subject</dt><dd>{lead.contact_message.subject}</dd></div>
                  <div className="row"><dt>From</dt><dd>{lead.contact_message.name} Â· {lead.contact_message.email}{lead.contact_message.phone ? ` Â· ${lead.contact_message.phone}` : ''}</dd></div>
                  <div className="row"><dt>Received</dt><dd>{formatDateTime(lead.contact_message.created_at)}</dd></div>
                </div>
                <div style={{ background: '#fbf6f0', border: '1px solid var(--line-soft)', borderRadius: 10, padding: '0.9rem', fontSize: '0.88rem', whiteSpace: 'pre-wrap' }}>
                  {lead.contact_message.message}
                </div>
                <Link to="/admin/contact-messages" className="btn btn-ghost btn-sm" style={{ marginTop: '0.8rem' }}>
                  Open contact messages
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="stack">
          {canManage && (
            <>
              <div className="panel">
                <div className="panel-head"><h2><CalendarPlus size={16} style={{ verticalAlign: '-3px', marginRight: 5 }} />Schedule follow-up</h2></div>
                <div className="panel-body">
                  <form onSubmit={submitFollowUp} noValidate>
                    <div className="field">
                      <label htmlFor="fu-subject">Subject *</label>
                      <input id="fu-subject" className={`input ${followUpErrors.subject ? 'has-error' : ''}`} value={followUp.subject} onChange={(e) => setFollowUp((p) => ({ ...p, subject: e.target.value }))} maxLength={200} placeholder="e.g. Call to confirm package booking" />
                      {followUpErrors.subject && <span className="field-error">{followUpErrors.subject}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="fu-due">Due date &amp; time *</label>
                      <input id="fu-due" type="datetime-local" className={`input ${followUpErrors.due_at ? 'has-error' : ''}`} value={followUp.due_at} onChange={(e) => setFollowUp((p) => ({ ...p, due_at: e.target.value }))} />
                      {followUpErrors.due_at && <span className="field-error">{followUpErrors.due_at}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="fu-assigned">Assign to</label>
                      <select id="fu-assigned" className="select" value={followUp.assigned_to_user_id} onChange={(e) => setFollowUp((p) => ({ ...p, assigned_to_user_id: e.target.value }))}>
                        <option value="">Lead owner / me</option>
                        {staffOptions.map((s) => <option key={s.id} value={s.id}>{s.name} Â· {s.role_label}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="fu-notes">Notes (optional)</label>
                      <textarea id="fu-notes" className="textarea" value={followUp.notes} onChange={(e) => setFollowUp((p) => ({ ...p, notes: e.target.value }))} maxLength={5000} />
                    </div>
                    {followUpError && <div className="alert alert-error" role="alert">{followUpError}</div>}
                    <button type="submit" className="btn btn-primary btn-block" disabled={followUpSaving}>
                      {followUpSaving ? 'Schedulingâ€¦' : 'Schedule follow-up'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head"><h2><PhoneCall size={16} style={{ verticalAlign: '-3px', marginRight: 5 }} />Log interaction</h2></div>
                <div className="panel-body">
                  <form onSubmit={submitLog} noValidate>
                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor="log-type">Type</label>
                        <select id="log-type" className="select" value={logForm.type} onChange={(e) => setLogForm((p) => ({ ...p, type: e.target.value }))}>
                          {(meta?.creatable_activity_types || []).filter((t) => t.value !== 'follow_up').map((t) => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="log-assigned">Handled by</label>
                        <select id="log-assigned" className="select" value={logForm.assigned_to_user_id} onChange={(e) => setLogForm((p) => ({ ...p, assigned_to_user_id: e.target.value }))}>
                          <option value="">Me / lead owner</option>
                          {staffOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="log-subject">Subject *</label>
                      <input id="log-subject" className={`input ${logErrors.subject ? 'has-error' : ''}`} value={logForm.subject} onChange={(e) => setLogForm((p) => ({ ...p, subject: e.target.value }))} maxLength={200} placeholder="e.g. Discussed CBC test and pricing" />
                      {logErrors.subject && <span className="field-error">{logErrors.subject}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="log-outcome">Outcome (optional)</label>
                      <input id="log-outcome" className="input" value={logForm.outcome} onChange={(e) => setLogForm((p) => ({ ...p, outcome: e.target.value }))} maxLength={200} placeholder="e.g. Interested; will confirm slot" />
                    </div>
                    <div className="field">
                      <label htmlFor="log-notes">Notes (optional)</label>
                      <textarea id="log-notes" className="textarea" value={logForm.notes} onChange={(e) => setLogForm((p) => ({ ...p, notes: e.target.value }))} maxLength={5000} />
                    </div>
                    {logError && <div className="alert alert-error" role="alert">{logError}</div>}
                    <button type="submit" className="btn btn-primary btn-block" disabled={logSaving}>
                      {logSaving ? 'Savingâ€¦' : 'Log interaction'}
                    </button>
                  </form>
                </div>
              </div>
            </>
          )}

          <div className="panel">
            <div className="panel-head"><h2><UserPlus size={16} style={{ verticalAlign: '-3px', marginRight: 5 }} />Lead details</h2></div>
            <div className="panel-body">
              <div className="info-list">
                <div className="row"><dt>Mobile</dt><dd>{lead.mobile || 'â€”'}</dd></div>
                <div className="row"><dt>Email</dt><dd>{lead.email || 'â€”'}</dd></div>
                <div className="row"><dt>City</dt><dd>{lead.city || 'â€”'}</dd></div>
                <div className="row"><dt>Source</dt><dd>{lead.source_label}</dd></div>
                <div className="row"><dt>Priority</dt><dd><StatusBadge type="priority" status={lead.priority} label={lead.priority_label} /></dd></div>
                <div className="row"><dt>Assigned to</dt><dd>{lead.assigned_to_name || 'Unassigned'}</dd></div>
                <div className="row"><dt>Interested test</dt><dd>{lead.test_name || 'â€”'}</dd></div>
                <div className="row"><dt>Interested package</dt><dd>{lead.package_name || 'â€”'}</dd></div>
                <div className="row"><dt>Estimated value</dt><dd>{lead.estimated_value !== null ? formatCurrency(lead.estimated_value) : 'â€”'}</dd></div>
                <div className="row"><dt>Last contacted</dt><dd>{lead.last_contacted_at ? formatDateTime(lead.last_contacted_at) : 'â€”'}</dd></div>
                <div className="row"><dt>Last activity</dt><dd>{lead.last_activity_at ? formatDateTime(lead.last_activity_at) : 'â€”'}</dd></div>
                <div className="row"><dt>Created</dt><dd>{formatDateTime(lead.created_at)}</dd></div>
                <div className="row"><dt>Created by</dt><dd>{lead.created_by_name || 'Website'}</dd></div>
              </div>
              {lead.interest_notes && (
                <>
                  <div className="section-label" style={{ marginTop: '0.9rem' }}>Interest / requirements</div>
                  <div style={{ fontSize: '0.86rem', whiteSpace: 'pre-wrap', color: '#3c4a60' }}>{lead.interest_notes}</div>
                </>
              )}
            </div>
          </div>

          {canManage && (
            <div className="panel">
              <div className="panel-head"><h2>Quick status update</h2></div>
              <div className="panel-body">
                <form onSubmit={submitQuickStatus}>
                  <div className="field">
                    <label htmlFor="qs-status">Status</label>
                    <select id="qs-status" className="select" value={quickStatus.status} onChange={(e) => setQuickStatus((p) => ({ ...p, status: e.target.value }))} disabled={isConverted}>
                      {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  {quickStatus.status === 'lost' && (
                    <div className="field">
                      <label htmlFor="qs-lost">Lost reason</label>
                      <input id="qs-lost" className="input" value={quickStatus.lost_reason} onChange={(e) => setQuickStatus((p) => ({ ...p, lost_reason: e.target.value }))} maxLength={255} />
                    </div>
                  )}
                  <div className="field">
                    <label htmlFor="qs-note">Note (optional)</label>
                    <input id="qs-note" className="input" value={quickStatus.note} onChange={(e) => setQuickStatus((p) => ({ ...p, note: e.target.value }))} maxLength={255} placeholder="Added to the status change activity" />
                  </div>
                  {quickError && <div className="alert alert-error" role="alert">{quickError}</div>}
                  <button type="submit" className="btn btn-primary btn-block" disabled={quickSaving || isConverted}>
                    {quickSaving ? 'Savingâ€¦' : 'Save status'}
                  </button>
                  {isConverted && <p className="small-muted" style={{ marginTop: 6 }}>Converted leads keep the converted status.</p>}
                </form>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-head"><h2>Patient &amp; appointment</h2></div>
            <div className="panel-body">
              {!lead.patient ? (
                <p className="small-muted">Not converted to a patient yet. Use â€œConvert to patientâ€ to create/link a patient record, then book an appointment.</p>
              ) : (
                <>
                  <div className="info-list mb-2">
                    <div className="row"><dt>Patient</dt><dd>{lead.patient.full_name} (#{lead.patient.id})</dd></div>
                    <div className="row"><dt>Mobile</dt><dd>{lead.patient.mobile}</dd></div>
                    <div className="row"><dt>Email</dt><dd>{lead.patient.email || 'â€”'}</dd></div>
                    <div className="row"><dt>City</dt><dd>{lead.patient.city || 'â€”'}</dd></div>
                  </div>
                  {lead.appointment ? (
                    <div className="alert alert-info" style={{ marginBottom: '0.7rem' }}>
                      <span>
                        Appointment <strong>{lead.appointment.appointment_ref}</strong> Â· {formatDateSafe(lead.appointment.appointment_date)} Â· {lead.appointment.status_label}.
                      </span>
                    </div>
                  ) : null}
                  <div className="form-actions">
                    {canBook && (
                      <Link
                        to={`/admin/appointments/new?patient_id=${lead.patient_id}&lead_id=${lead.id}`}
                        className="btn btn-primary btn-sm"
                      >
                        {lead.appointment ? 'Book another appointment' : 'Book appointment'}
                      </Link>
                    )}
                    {lead.appointment && (
                      <Link to={`/admin/appointments/view?id=${lead.appointment.id}`} className="btn btn-secondary btn-sm">
                        View appointment
                      </Link>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>

      {canManage && (
        <LeadFormModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          lead={lead}
          meta={meta}
          onSaved={() => { setEditOpen(false); reload(); }}
        />
      )}

      <Modal
        open={convertOpen}
        onClose={() => !converting && setConvertOpen(false)}
        title="Convert lead to patient"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConvertOpen(false)} disabled={converting}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={confirmConvert} disabled={converting}>
              {converting ? 'Convertingâ€¦' : 'Convert to patient'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Convert <strong>{lead.full_name}</strong> into a patient record? If a patient already exists with the same mobile number
          ({lead.mobile || 'not provided'}), that record will be linked; otherwise a new patient record is created with the lead details.
        </p>
        {!lead.mobile && <div className="alert alert-warn">Add a mobile number to this lead before converting.</div>}
        {convertError && <div className="alert alert-error" role="alert">{convertError}</div>}
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Delete lead"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDeleteLead} disabled={deleting}>
              {deleting ? 'Deletingâ€¦' : 'Delete lead'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Delete lead <strong>{lead.lead_ref} Â· {lead.full_name}</strong>? The lead and its follow-up history will be hidden from CRM.
          A linked patient or appointment record is not deleted.
        </p>
      </Modal>

      <Modal
        open={Boolean(completeTarget)}
        onClose={() => !completing && setCompleteTarget(null)}
        title="Complete activity"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCompleteTarget(null)} disabled={completing}>Cancel</button>
            <button type="submit" form="crm-complete-form" className="btn btn-primary" disabled={completing}>
              {completing ? 'Savingâ€¦' : 'Mark complete'}
            </button>
          </>
        }
      >
        {completeTarget && (
          <form id="crm-complete-form" onSubmit={submitComplete} noValidate>
            <p className="small-muted mb-2">
              <strong>{completeTarget.subject}</strong>
              {completeTarget.due_at ? ` Â· Due ${formatDateTime(completeTarget.due_at)}` : ''}
            </p>
            <div className="field">
              <label htmlFor="crm-complete-outcome">Outcome (optional)</label>
              <input id="crm-complete-outcome" className="input" value={completeOutcome} onChange={(e) => setCompleteOutcome(e.target.value)} maxLength={200} placeholder="e.g. Patient will call back, appointment booked" />
            </div>
            <div className="field">
              <label htmlFor="crm-complete-notes">Notes (optional)</label>
              <textarea id="crm-complete-notes" className="textarea" value={completeNotes} onChange={(e) => setCompleteNotes(e.target.value)} maxLength={5000} />
            </div>
            {completeError && <div className="alert alert-error" role="alert">{completeError}</div>}
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(activityDeleteTarget)}
        onClose={() => !activityDeleting && setActivityDeleteTarget(null)}
        title="Delete activity"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setActivityDeleteTarget(null)} disabled={activityDeleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDeleteActivity} disabled={activityDeleting}>
              {activityDeleting ? 'Deletingâ€¦' : 'Delete activity'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Delete activity <strong>â€œ{activityDeleteTarget?.subject}â€</strong> from this lead&apos;s timeline? This cannot be undone.
        </p>
      </Modal>
    </>
  );
}

function formatDateSafe(value) {
  if (!value) return 'â€”';
  const d = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
