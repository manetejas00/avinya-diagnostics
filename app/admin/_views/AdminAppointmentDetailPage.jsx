'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Download,
  FileText,
  MapPin,
  Pencil,
  Phone,
  Printer,
  Upload,
  UserRound,
  Wallet,
  XCircle,
} from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, {
  downloadFile,
  formatCurrency,
  formatDate,
  formatDateTime,
  getErrorMessage,
  getFieldErrors,
  todayISO,
} from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import ProgressTracker from '@/components/common/ProgressTracker';
import Modal from '@/components/common/Modal';
import InvoiceModal from '@/components/common/InvoiceModal';
import PriceBlock from '@/components/common/PriceBlock';
import { BRAND } from '@/lib/brand';
import { openPrintWindow, escapeHtml } from '@/lib/print';

export default function AdminAppointmentDetailPage() {
  const { id } = useParams();
  const { user, hasPermission } = useAuth();
  const { data: appt, loading, error, reload } = useApi(`/admin/appointments/view?id=${id}`);
  const { data: meta } = useApi('/public/meta');
  const { data: staffList } = useApi('/admin/collection-staff');

  // Status update
  const [statusValue, setStatusValue] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState('');

  // Assign collection agent
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);
  const [assignError, setAssignError] = useState('');

  // Cancel
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Reschedule modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    appointment_date: '',
    time_slot_id: '',
    collection_method: 'home_collection',
    collection_address: '',
    special_instructions: '',
  });
  const [editErrors, setEditErrors] = useState({});
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const editSlotsUrl = editOpen && editForm.appointment_date ? '/public/time-slots' : null;
  const { data: editAvailability, loading: editSlotsLoading, error: editSlotsError, reload: reloadEditSlots } = useApi(
    editSlotsUrl,
    { date: editForm.appointment_date }
  );

  // Payment modal
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', method: 'cash', status: 'pending', reference: '', notes: '' });
  const [payErrors, setPayErrors] = useState({});
  const [payError, setPayError] = useState('');
  const [paySaving, setPaySaving] = useState(false);

  // Sample status
  const [sampleStatus, setSampleStatus] = useState('');
  const [sampleNote, setSampleNote] = useState('');
  const [sampleSaving, setSampleSaving] = useState(false);
  const [sampleError, setSampleError] = useState('');

  // Report actions
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [reportBusy, setReportBusy] = useState('');
  const fileInputRef = useRef(null);

  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    if (!appt) return;
    setSampleStatus('');
    setSampleNote('');
    setSampleError('');
  }, [appt?.id]);

  const latestPayment = appt?.payments?.[0] || null;
  const report = appt?.report || null;
  const sample = appt?.sample_collection || null;
  const canCancel = appt && !['cancelled', 'report_ready', 'report_delivered'].includes(appt.status);
  const canReschedule = appt && !['cancelled', 'report_delivered'].includes(appt.status);

  const availableStatuses = useMemo(
    () => (meta?.appointment_statuses || []).filter((s) => appt && s.value !== appt.status),
    [meta, appt]
  );
  const availableSampleStatuses = useMemo(
    () => (meta?.sample_statuses || []).filter((s) => sample && s.value !== sample.status),
    [meta, sample]
  );

  const submitStatus = async (e) => {
    e.preventDefault();
    if (!statusValue) {
      setStatusError('Please select a status.');
      return;
    }
    setStatusSaving(true);
    setStatusError('');
    try {
      await api.post(`/admin/appointments/view?id=${id}/status`, { status: statusValue, note: statusNote.trim() || undefined });
      toast.success('Appointment status updated.');
      setStatusValue('');
      setStatusNote('');
      reload();
    } catch (err) {
      setStatusError(getErrorMessage(err));
    } finally {
      setStatusSaving(false);
    }
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    if (!assignStaffId) {
      setAssignError('Please select a collection staff member.');
      return;
    }
    setAssignSaving(true);
    setAssignError('');
    try {
      await api.post(`/admin/appointments/view?id=${id}/assign-agent`, {
        staff_id: Number(assignStaffId),
        note: assignNote.trim() || undefined,
      });
      toast.success('Collection agent assigned.');
      setAssignStaffId('');
      setAssignNote('');
      reload();
    } catch (err) {
      setAssignError(getErrorMessage(err));
    } finally {
      setAssignSaving(false);
    }
  };

  const confirmCancel = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      await api.post(`/admin/appointments/view?id=${id}/cancel`, { reason: cancelReason.trim() || undefined });
      toast.success('Appointment cancelled.');
      setCancelOpen(false);
      setCancelReason('');
      reload();
    } catch (err) {
      setCancelError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const openReschedule = () => {
    if (!appt) return;
    const startDate = appt.appointment_date >= todayISO() ? appt.appointment_date : todayISO();
    setEditForm({
      appointment_date: startDate,
      time_slot_id: startDate === appt.appointment_date ? appt.time_slot_id : '',
      collection_method: appt.collection_method,
      collection_address: appt.collection_address || '',
      special_instructions: appt.special_instructions || '',
    });
    setEditErrors({});
    setEditError('');
    setEditOpen(true);
  };

  const submitReschedule = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!editForm.appointment_date) errs.appointment_date = 'Date is required.';
    if (!editForm.time_slot_id) errs.time_slot_id = 'Select a time slot.';
    if (editForm.collection_method === 'home_collection' && editForm.collection_address.trim().length < 5) {
      errs.collection_address = 'Enter the collection address.';
    }
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setEditSaving(true);
    setEditError('');
    try {
      const payload = {
        appointment_date: editForm.appointment_date,
        time_slot_id: Number(editForm.time_slot_id),
        collection_method: editForm.collection_method,
        collection_address: editForm.collection_method === 'home_collection' ? editForm.collection_address.trim() : undefined,
        special_instructions: editForm.special_instructions.trim() || undefined,
      };
      await api.put(`/admin/appointments/view?id=${id}`, payload);
      toast.success('Appointment updated.');
      setEditOpen(false);
      reload();
    } catch (err) {
      setEditErrors(getFieldErrors(err));
      setEditError(getErrorMessage(err));
    } finally {
      setEditSaving(false);
    }
  };

  const collectorStatusAction = async (status) => {
    setStatusSaving(true);
    setStatusError('');
    try {
      await api.post(`/admin/appointments/view?id=${id}/status`, { status });
      toast.success('Collection status updated.');
      reload();
    } catch (err) {
      setStatusError(getErrorMessage(err));
    } finally {
      setStatusSaving(false);
    }
  };

  const openPayment = () => {
    if (!latestPayment) return;
    setPayForm({
      amount: latestPayment.amount,
      method: latestPayment.method,
      status: latestPayment.status,
      reference: latestPayment.reference || '',
      notes: latestPayment.notes || '',
    });
    setPayErrors({});
    setPayError('');
    setPayOpen(true);
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    if (!latestPayment) return;
    const errs = {};
    if (payForm.amount === '' || Number.isNaN(Number(payForm.amount)) || Number(payForm.amount) < 0) {
      errs.amount = 'Enter a valid amount.';
    }
    setPayErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setPaySaving(true);
    setPayError('');
    try {
      await api.put(`/admin/payments/${latestPayment.id}`, {
        amount: Number(payForm.amount),
        method: payForm.method,
        status: payForm.status,
        reference: payForm.reference.trim() || undefined,
        notes: payForm.notes.trim() || undefined,
      });
      toast.success('Payment record updated.');
      setPayOpen(false);
      reload();
    } catch (err) {
      setPayErrors(getFieldErrors(err));
      setPayError(getErrorMessage(err));
    } finally {
      setPaySaving(false);
    }
  };

  const submitSampleStatus = async (e) => {
    e.preventDefault();
    if (!sample) return;
    if (!sampleStatus) {
      setSampleError('Select a sample status.');
      return;
    }
    setSampleSaving(true);
    setSampleError('');
    try {
      await api.post(`/admin/samples/${sample.id}/status`, {
        status: sampleStatus,
        note: sampleNote.trim() || undefined,
      });
      toast.success('Sample status updated.');
      setSampleStatus('');
      setSampleNote('');
      reload();
    } catch (err) {
      setSampleError(getErrorMessage(err));
    } finally {
      setSampleSaving(false);
    }
  };

  const uploadReport = async (e) => {
    e.preventDefault();
    if (!report) return;
    if (!uploadFile) {
      toast.error('Please choose a PDF file first.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      await api.post(`/admin/reports/${report.id}/upload`, formData);
      toast.success('Report uploaded.');
      setUploadFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not upload report.'));
    } finally {
      setUploading(false);
    }
  };

  const reportAction = async (action, successMessage) => {
    if (!report) return;
    setReportBusy(action);
    try {
      await api.post(`/admin/reports/${report.id}/${action}`);
      toast.success(successMessage);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReportBusy('');
    }
  };

  const downloadReportFile = async (file) => {
    if (!report || !file) return;
    try {
      await downloadFile(`/admin/reports/${report.id}/files/${file.id}/download`, file.original_name);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download report file.'));
    }
  };

  const printReceipt = () => {
    if (!appt) return;
    const itemRows = (appt.items || [])
      .map(
        (item) => `<tr>
          <td>${escapeHtml(item.test_name)}${item.item_type === 'package' ? ' <em>(Package)</em>' : ''}</td>
          <td>${escapeHtml(item.test_code || 'â€”')}</td>
          <td>${escapeHtml(item.sample_type || 'â€”')}</td>
          <td class="right">${escapeHtml(formatCurrency(item.price))}</td>
        </tr>`
      )
      .join('');
    const itemsSum = (appt.items || []).reduce((sum, i) => sum + Number(i.price), 0);
    const extra = Number(appt.total_amount) - itemsSum;
    const logoUrl = `${window.location.origin}/brand/avinya-logo-transparent.png`;
    const html = `
      <div class="brand-head">
        <div class="brand-lock">
          <img class="brand-logo" src="${logoUrl}" alt="Avinya Diagnostics logo" width="512" height="512" />
          <div>
            <div class="brand-name">${escapeHtml(BRAND.name)}</div>
            <div class="brand-slogan">${escapeHtml(BRAND.slogan)}</div>
            <div class="brand-slogan">${escapeHtml(BRAND.phone)}</div>
          </div>
        </div>
        <div>
          <div class="doc-title">APPOINTMENT RECEIPT</div>
          <div class="doc-meta">${escapeHtml(appt.appointment_ref)}<br/>Booked: ${escapeHtml(formatDate(appt.created_at))}</div>
        </div>
      </div>
      <div class="grid">
        <div class="box">
          <h4>Patient</h4>
          <div><strong>${escapeHtml(appt.patient_name)}</strong></div>
          <div>${escapeHtml(appt.patient_mobile || '')}</div>
          <div>${escapeHtml(appt.patient_email || '')}</div>
          ${appt.contact_name && appt.contact_name !== appt.patient_name ? `<div>Contact: ${escapeHtml(appt.contact_name)} Â· ${escapeHtml(appt.contact_mobile || '')}</div>` : ''}
        </div>
        <div class="box">
          <h4>Appointment</h4>
          <div>Date: <strong>${escapeHtml(formatDate(appt.appointment_date))}</strong></div>
          <div>Slot: ${escapeHtml(appt.time_slot_label)}</div>
          <div>Collection: ${escapeHtml(appt.collection_method_label)}</div>
          <div>Status: <span class="status">${escapeHtml(appt.status_label)}</span></div>
        </div>
      </div>
      <table>
        <thead><tr><th>Test / Package</th><th>Code</th><th>Sample Type</th><th class="right">Amount</th></tr></thead>
        <tbody>${itemRows}</tbody>
        <tfoot>
          <tr><td colspan="3" class="right">Items subtotal</td><td class="right">${escapeHtml(formatCurrency(itemsSum))}</td></tr>
          ${extra > 0 ? `<tr><td colspan="3" class="right">Home collection charge</td><td class="right">${escapeHtml(formatCurrency(extra))}</td></tr>` : ''}
          <tr class="total-row"><td colspan="3" class="right">Total</td><td class="right">${escapeHtml(formatCurrency(appt.total_amount))}</td></tr>
        </tfoot>
      </table>
      <div class="grid">
        <div class="box">
          <h4>Payment</h4>
          <div>Method: ${escapeHtml(appt.payment_method_label)}</div>
          <div>Status: <strong>${escapeHtml(appt.payment_status_label)}</strong></div>
          ${appt.invoice ? `<div>Invoice: ${escapeHtml(appt.invoice.invoice_number)}</div>` : ''}
        </div>
        <div class="box">
          <h4>Collection Address</h4>
          <div>${escapeHtml(appt.collection_address || 'Laboratory visit')}</div>
        </div>
      </div>
      <div class="note">This is a receipt generated for appointment tracking. All demo records are fictional. For assistance contact ${escapeHtml(BRAND.phone)}.</div>
    `;
    if (!openPrintWindow(`Receipt ${appt.appointment_ref}`, html)) {
      toast.error('Please allow pop-ups to print the receipt.');
    }
  };

  if (loading) return <LoadingState label="Loading appointmentâ€¦" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!appt) return null;

  return (
    <>
      <div className="breadcrumb-dark">
        <Link to="/admin/appointments">Appointments</Link> / <span>{appt.appointment_ref}</span>
      </div>

      <div className="page-head">
        <div>
          <h1 className="page-title">{appt.appointment_ref}</h1>
          <p className="page-sub">
            {appt.patient_name} Â· {formatDate(appt.appointment_date)} Â· {appt.time_slot_label}
            {appt.contact_name && appt.contact_name !== appt.patient_name ? ` Â· Contact ${appt.contact_name}` : ''} Â· Booked {formatDateTime(appt.created_at)}
          </p>
        </div>
        <div className="head-actions">
          <StatusBadge type="appointment" status={appt.status} label={appt.status_label} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={printReceipt}><Printer size={14} /> Print receipt</button>
          {canReschedule && hasPermission('appointments.manage') && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={openReschedule}><Pencil size={14} /> Reschedule / edit</button>
          )}
          {canCancel && (hasPermission('appointments.manage') || hasPermission('appointments.status')) && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => { setCancelError(''); setCancelOpen(true); }}>
              <XCircle size={14} /> Cancel
            </button>
          )}
          <Link to="/admin/appointments" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> All appointments</Link>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Appointment progress</h2>
          {appt.status_updated_at && <span className="small-muted">Last updated {formatDateTime(appt.status_updated_at)}</span>}
        </div>
        <div className="panel-body">
          <ProgressTracker progress={appt.progress} status={appt.status} cancelledReason={appt.cancellation_reason} />
          {appt.expected_report_at && appt.status !== 'cancelled' && (
            <p className="small-muted" style={{ marginTop: '0.5rem' }}>
              Expected report availability: <strong>{formatDateTime(appt.expected_report_at)}</strong>
            </p>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="stack">
          <div className="panel">
            <div className="panel-head"><h2><ClipboardList size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Tests &amp; packages</h2></div>
            <div className="panel-body" style={{ padding: 0 }}>
              <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                <table className="data-table" style={{ minWidth: 560 }}>
                  <thead>
                    <tr>
                      <th>Test / Package</th>
                      <th>Sample type</th>
                      <th style={{ textAlign: 'right' }}>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appt.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className="cell-strong">{item.test_name}</span>
                          <div className="cell-sub">{item.item_type === 'package' ? 'Test package' : `Lab test${item.test_code ? ` Â· ${item.test_code}` : ''}`}</div>
                        </td>
                        <td>{item.sample_type || 'â€”'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <PriceBlock
                            price={item.price}
                            standard_amount={item.standard_amount}
                            discount_percent={item.discount_percent}
                            size="sm"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2} style={{ textAlign: 'right', fontWeight: 700 }}>Total (incl. home collection charge, if any)</td>
                      <td style={{ textAlign: 'right', fontWeight: 800 }}>{formatCurrency(appt.total_amount)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2><ClipboardList size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Sample collection</h2>
              {sample && <StatusBadge type="sample" status={sample.status} label={sample.status_label} />}
            </div>
            <div className="panel-body">
              {!sample && <p className="small-muted">No sample collection record found for this appointment.</p>}
              {sample && (
                <>
                  <div className="info-list mb-2">
                    <div className="row"><dt>Sample reference</dt><dd className="mono">{sample.sample_ref}</dd></div>
                    <div className="row"><dt>Collection method</dt><dd>{appt.collection_method_label}</dd></div>
                    <div className="row"><dt>Collection staff</dt><dd>{sample.staff_name || 'Not assigned'}{sample.staff_mobile ? ` Â· ${sample.staff_mobile}` : ''}</dd></div>
                    <div className="row"><dt>Scheduled</dt><dd>{formatDate(sample.scheduled_date)} Â· {sample.scheduled_time || appt.time_slot_label}</dd></div>
                    {sample.collection_address && <div className="row"><dt>Collection address</dt><dd>{sample.collection_address}</dd></div>}
                    <div className="row"><dt>Patient contact</dt><dd>{sample.patient_contact}</dd></div>
                    <div className="row"><dt>Sample type</dt><dd>{sample.sample_type || 'â€”'}</dd></div>
                    {sample.remarks && <div className="row"><dt>Remarks</dt><dd>{sample.remarks}</dd></div>}
                    {sample.lab_status && (
                      <div className="row"><dt>Laboratory sample status</dt><dd><span className="badge badge-teal">{sample.lab_status_label}</span></dd></div>
                    )}
                  </div>

                  {sample.tracking?.length > 0 && (
                    <>
                      <div className="section-label">Sample tracking history</div>
                      <div className="timeline mb-2">
                        {[...sample.tracking].reverse().map((t, idx) => (
                          <div className="timeline-item" key={idx}>
                            <span className="timeline-dot" />
                            <div className="timeline-title">{t.status_label}</div>
                            <div className="timeline-meta">{formatDateTime(t.created_at)}{t.created_by_name ? ` Â· ${t.created_by_name}` : ''}</div>
                            {t.note && <div className="timeline-note">{t.note}</div>}
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {hasPermission('samples.update') && appt.status !== 'cancelled' && (
                    <form onSubmit={submitSampleStatus} className="inline-form" style={{ marginTop: '0.6rem' }}>
                      <div className="field">
                        <label htmlFor="sample-status">Update sample status</label>
                        <select id="sample-status" className="select" value={sampleStatus} onChange={(e) => setSampleStatus(e.target.value)}>
                          <option value="">Select statusâ€¦</option>
                          {availableSampleStatuses.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="sample-note">Note (optional)</label>
                        <input id="sample-note" className="input" value={sampleNote} onChange={(e) => setSampleNote(e.target.value)} maxLength={255} placeholder="Collection / lab remark" />
                      </div>
                      <button type="submit" className="btn btn-primary" disabled={sampleSaving}>
                        {sampleSaving ? 'Savingâ€¦' : 'Update sample'}
                      </button>
                    </form>
                  )}
                  {sampleError && <div className="alert alert-error mt-1" role="alert">{sampleError}</div>}
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2><FileText size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Report</h2>
              {report && <StatusBadge type="report" status={report.status} label={report.status_label} />}
            </div>
            <div className="panel-body">
              {!report && (
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  A report record is created automatically when the appointment reaches the testing stage (Testing in Progress). Update the appointment status first.
                </div>
              )}
              {report && (
                <>
                  <div className="info-list mb-2">
                    <div className="row"><dt>Report number</dt><dd className="mono">{report.report_number}</dd></div>
                    <div className="row"><dt>Verified by</dt><dd>{report.verified_by_name || 'â€”'} {report.verified_at ? `Â· ${formatDateTime(report.verified_at)}` : ''}</dd></div>
                    <div className="row"><dt>Published</dt><dd>{report.published_at ? formatDateTime(report.published_at) : 'â€”'}</dd></div>
                    <div className="row"><dt>Delivered</dt><dd>{report.delivered_at ? formatDateTime(report.delivered_at) : 'â€”'}</dd></div>
                    <div className="row"><dt>Files</dt><dd>{report.files?.length || 0} version(s)</dd></div>
                  </div>

                  {report.files?.length > 0 && (
                    <div className="mb-2">
                      <div className="section-label">Upload history</div>
                      {report.files.map((file) => (
                        <div key={file.id} className="flex-row" style={{ justifyContent: 'space-between', borderBottom: '1px dashed var(--line-soft)', padding: '0.4rem 0', fontSize: '0.83rem' }}>
                          <div>
                            <strong>v{file.version}</strong> Â· {file.original_name}
                            <div className="small-muted">{formatDateTime(file.created_at)}{file.uploaded_by_name ? ` Â· ${file.uploaded_by_name}` : ''}</div>
                          </div>
                          {hasPermission('reports.view') && (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadReportFile(file)}>
                              <Download size={13} /> Download
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="form-actions mb-2">
                    {hasPermission('reports.verify') && report.status === 'uploaded' && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => reportAction('verify', 'Report verified.')} disabled={reportBusy !== ''}>
                        {reportBusy === 'verify' ? 'Verifyingâ€¦' : 'Verify report'}
                      </button>
                    )}
                    {hasPermission('reports.publish') && report.status === 'verified' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => reportAction('publish', 'Report published to patient account.')} disabled={reportBusy !== ''}>
                        {reportBusy === 'publish' ? 'Publishingâ€¦' : 'Publish report'}
                      </button>
                    )}
                    {hasPermission('reports.publish') && report.status === 'published' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => reportAction('deliver', 'Report marked as delivered.')} disabled={reportBusy !== ''}>
                        {reportBusy === 'deliver' ? 'Marking deliveredâ€¦' : 'Mark delivered'}
                      </button>
                    )}
                  </div>

                  {hasPermission('reports.manage') && report.status !== 'delivered' && appt.status !== 'cancelled' && (
                    <form onSubmit={uploadReport} className="inline-form">
                      <div className="field" style={{ flex: '1 1 240px' }}>
                        <label htmlFor="report-file">Upload PDF report {report.files?.length ? '(replaces current version; re-verification required)' : ''}</label>
                        <input
                          id="report-file"
                          ref={fileInputRef}
                          type="file"
                          accept="application/pdf,.pdf"
                          className="input"
                          onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                        />
                        <span className="hint">PDF only Â· maximum 5 MB Â· stored privately.</span>
                      </div>
                      <button type="submit" className="btn btn-primary" disabled={uploading}>
                        <Upload size={14} /> {uploading ? 'Uploadingâ€¦' : 'Upload report'}
                      </button>
                    </form>
                  )}
                  {report.status === 'delivered' && (
                    <p className="small-muted" style={{ marginTop: '0.5rem' }}>Delivered reports are locked and cannot be replaced.</p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>Status history</h2></div>
            <div className="panel-body">
              <div className="timeline">
                {[...appt.status_history].reverse().map((h, idx) => (
                  <div className="timeline-item" key={idx}>
                    <span className="timeline-dot" />
                    <div className="timeline-title">{h.status_label}</div>
                    <div className="timeline-meta">{formatDateTime(h.created_at)}{h.changed_by_name ? ` Â· ${h.changed_by_name}` : ''}</div>
                    {h.note && <div className="timeline-note">{h.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <aside className="stack">
          {user?.role_name === 'collection_staff' && appt.status !== 'cancelled' && (
            <div className="panel">
              <div className="panel-head"><h2>Collection status</h2></div>
              <div className="panel-body">
                <p className="small-muted" style={{ marginBottom: '0.6rem' }}>
                  Update your collection progress. Current status: <strong>{appt.status_label}</strong>
                </p>
                {appt.collection_method !== 'home_collection' ? (
                  <p className="small-muted">On-the-way and arrived statuses apply to home collection bookings only.</p>
                ) : (
                  <div className="form-actions">
                    {appt.status !== 'collector_on_the_way' && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => collectorStatusAction('collector_on_the_way')} disabled={statusSaving}>
                        On the way
                      </button>
                    )}
                    {appt.status !== 'collector_arrived' && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => collectorStatusAction('collector_arrived')} disabled={statusSaving}>
                        Arrived
                      </button>
                    )}
                  </div>
                )}
                {statusError && <div className="alert alert-error mt-1" role="alert">{statusError}</div>}
              </div>
            </div>
          )}

          {hasPermission('appointments.status') && appt.status !== 'cancelled' && (
            <div className="panel">
              <div className="panel-head"><h2>Update status</h2></div>
              <div className="panel-body">
                <form onSubmit={submitStatus}>
                  <div className="field">
                    <label htmlFor="adm-status">New status</label>
                    <select id="adm-status" className="select" value={statusValue} onChange={(e) => { setStatusValue(e.target.value); setStatusError(''); }}>
                      <option value="">Select statusâ€¦</option>
                      {availableStatuses.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="adm-status-note">Note (optional)</label>
                    <input id="adm-status-note" className="input" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} maxLength={255} placeholder="Reason / remark for status history" />
                  </div>
                  {statusError && <div className="alert alert-error" role="alert">{statusError}</div>}
                  <button type="submit" className="btn btn-primary btn-block" disabled={statusSaving}>
                    {statusSaving ? 'Updatingâ€¦' : 'Update status'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {hasPermission('appointments.assign') && appt.status !== 'cancelled' && (
            <div className="panel">
              <div className="panel-head"><h2>Assign collection agent</h2></div>
              <div className="panel-body">
                <div className="info-list mb-2">
                  <div className="row"><dt>Current agent</dt><dd>{appt.agent_name || 'Not assigned'}{appt.agent_mobile ? ` Â· ${appt.agent_mobile}` : ''}</dd></div>
                </div>
                <form onSubmit={submitAssign}>
                  <div className="field">
                    <label htmlFor="adm-agent">Collection staff</label>
                    <select id="adm-agent" className="select" value={assignStaffId} onChange={(e) => { setAssignStaffId(e.target.value); setAssignError(''); }}>
                      <option value="">Select staffâ€¦</option>
                      {(staffList || []).map((s) => (
                        <option key={s.id} value={s.id}>{s.name} Â· {s.mobile} ({s.upcoming_count} upcoming)</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="adm-agent-note">Note (optional)</label>
                    <input id="adm-agent-note" className="input" value={assignNote} onChange={(e) => setAssignNote(e.target.value)} maxLength={255} placeholder="Assignment remark" />
                  </div>
                  {assignError && <div className="alert alert-error" role="alert">{assignError}</div>}
                  <button type="submit" className="btn btn-primary btn-block" disabled={assignSaving}>
                    {assignSaving ? 'Assigningâ€¦' : 'Assign agent'}
                  </button>
                </form>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-head"><h2><UserRound size={16} style={{ verticalAlign: '-3px', marginRight: 5 }} />Patient</h2></div>
            <div className="panel-body">
              <div className="info-list">
                <div className="row"><dt>Name</dt><dd>{appt.patient_name}</dd></div>
                <div className="row"><dt>Mobile</dt><dd>{appt.patient_mobile}</dd></div>
                <div className="row"><dt>Email</dt><dd>{appt.patient_email || 'â€”'}</dd></div>
                <div className="row"><dt>Gender</dt><dd>{appt.patient_gender || 'â€”'}</dd></div>
                <div className="row"><dt>Date of birth</dt><dd>{appt.patient_dob ? formatDate(appt.patient_dob) : 'â€”'}</dd></div>
                <div className="row"><dt>Patient ID</dt><dd>#{appt.patient_id}</dd></div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2><CalendarDays size={16} style={{ verticalAlign: '-3px', marginRight: 5 }} />Appointment</h2></div>
            <div className="panel-body">
              <div className="info-list">
                <div className="row"><dt>Date</dt><dd>{formatDate(appt.appointment_date)}</dd></div>
                <div className="row"><dt>Time slot</dt><dd>{appt.time_slot_label}</dd></div>
                <div className="row"><dt>Collection method</dt><dd>{appt.collection_method_label}</dd></div>
                {appt.contact_name && <div className="row"><dt>Contact name</dt><dd>{appt.contact_name}</dd></div>}
                {appt.contact_mobile && <div className="row"><dt>Contact mobile</dt><dd>{appt.contact_mobile}</dd></div>}
                {appt.alternate_mobile && <div className="row"><dt>Alternate mobile</dt><dd>{appt.alternate_mobile}</dd></div>}
                {appt.collection_address && <div className="row"><dt>Address</dt><dd>{appt.collection_address}</dd></div>}
                {appt.collection_fee > 0 && <div className="row"><dt>Home collection fee</dt><dd>{formatCurrency(appt.collection_fee)}</dd></div>}
                {appt.latitude !== null && appt.latitude !== undefined && (
                  <div className="row"><dt>Location</dt><dd>{appt.latitude}, {appt.longitude}</dd></div>
                )}
                {appt.special_instructions && <div className="row"><dt>Special instructions</dt><dd>{appt.special_instructions}</dd></div>}
                <div className="row"><dt>Booked by</dt><dd>{appt.booked_by_name || 'â€”'}</dd></div>
                <div className="row"><dt>Created</dt><dd>{formatDateTime(appt.created_at)}</dd></div>
                {appt.expected_report_at && <div className="row"><dt>Expected report</dt><dd>{formatDateTime(appt.expected_report_at)}</dd></div>}
                {appt.cancelled_at && <div className="row"><dt>Cancelled at</dt><dd>{formatDateTime(appt.cancelled_at)}</dd></div>}
                {appt.cancellation_reason && <div className="row"><dt>Cancellation reason</dt><dd>{appt.cancellation_reason}</dd></div>}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2><Wallet size={16} style={{ verticalAlign: '-3px', marginRight: 5 }} />Payment &amp; invoice</h2></div>
            <div className="panel-body">
              <div className="info-list mb-2">
                <div className="row"><dt>Total amount</dt><dd>{formatCurrency(appt.total_amount)}</dd></div>
                <div className="row"><dt>Payment method</dt><dd>{appt.payment_method_label}</dd></div>
                <div className="row"><dt>Payment status</dt><dd><StatusBadge type="payment" status={appt.payment_status} label={appt.payment_status_label} /></dd></div>
                {appt.invoice && (
                  <>
                    <div className="row"><dt>Invoice</dt><dd className="mono">{appt.invoice.invoice_number}</dd></div>
                    <div className="row"><dt>Invoice status</dt><dd>{ConstantsLabel(appt.invoice.status)}</dd></div>
                  </>
                )}
                {latestPayment && (
                  <>
                    <div className="row"><dt>Payment reference</dt><dd>{latestPayment.reference || 'â€”'}</dd></div>
                    <div className="row"><dt>Paid at</dt><dd>{latestPayment.paid_at ? formatDateTime(latestPayment.paid_at) : 'â€”'}</dd></div>
                  </>
                )}
              </div>
              <div className="form-actions">
                {appt.invoice && hasPermission('payments.view') && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInvoiceOpen(true)}>View invoice</button>
                )}
                {latestPayment && hasPermission('payments.manage') && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={openPayment}>Record / update payment</button>
                )}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-body">
              <p className="small-muted" style={{ marginBottom: '0.5rem' }}>Patient contact: {appt.patient_mobile}</p>
              <a href={`tel:${appt.patient_mobile}`} className="btn btn-ghost btn-sm btn-block"><Phone size={14} /> Call patient</a>
              <Link to="/admin/appointments/new" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '0.4rem' }}>Create another appointment</Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        onClose={() => !cancelling && setCancelOpen(false)}
        title="Cancel appointment"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>Keep appointment</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmCancel} disabled={cancelling}>
              {cancelling ? 'Cancellingâ€¦' : 'Confirm cancellation'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', marginBottom: '0.8rem' }}>
          Cancel appointment <strong>{appt.appointment_ref}</strong> for <strong>{appt.patient_name}</strong>? This updates the status to Cancelled and notifies the patient.
        </p>
        <div className="field">
          <label htmlFor="adm-cancel-reason">Cancellation reason</label>
          <textarea id="adm-cancel-reason" className="textarea" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} maxLength={255} placeholder="Reason recorded in status history" />
        </div>
        {cancelError && <div className="alert alert-error" role="alert">{cancelError}</div>}
      </Modal>

      {/* Reschedule modal */}
      <Modal
        open={editOpen}
        onClose={() => !editSaving && setEditOpen(false)}
        title="Reschedule / edit appointment"
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditOpen(false)} disabled={editSaving}>Cancel</button>
            <button type="submit" form="reschedule-form" className="btn btn-primary" disabled={editSaving}>
              {editSaving ? 'Savingâ€¦' : 'Save changes'}
            </button>
          </>
        }
      >
        <form id="reschedule-form" onSubmit={submitReschedule} noValidate>
          {editError && <div className="alert alert-error" role="alert">{editError}</div>}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="rs-date">Appointment date *</label>
              <input
                id="rs-date"
                type="date"
                className={`input ${editErrors.appointment_date ? 'has-error' : ''}`}
                min={todayISO()}
                value={editForm.appointment_date}
                onChange={(e) => {
                  const newDate = e.target.value;
                  setEditForm((prev) => ({
                    ...prev,
                    appointment_date: newDate,
                    time_slot_id: newDate === appt.appointment_date ? prev.time_slot_id : '',
                  }));
                  setEditErrors((prev) => ({ ...prev, appointment_date: undefined, time_slot_id: undefined }));
                }}
              />
              {editErrors.appointment_date && <span className="field-error">{editErrors.appointment_date}</span>}
            </div>
            <div className="field">
              <label>Collection method</label>
              <select
                className="select"
                value={editForm.collection_method}
                onChange={(e) => setEditForm((prev) => ({ ...prev, collection_method: e.target.value }))}
              >
                <option value="home_collection">Home sample collection</option>
              </select>
            </div>
          </div>

          <div className="form-section-title">Time slot for {formatDate(editForm.appointment_date)}</div>
          {editSlotsLoading && <LoadingState label="Checking slot availabilityâ€¦" />}
          {editSlotsError && <ErrorState error={editSlotsError} onRetry={reloadEditSlots} />}
          {editAvailability && !editSlotsLoading && !editSlotsError && (
            <>
              {editAvailability.blocked && (
                <div className="alert alert-warn">
                  No appointments are available on {formatDate(editForm.appointment_date)}{editAvailability.blocked_reason ? ` â€” ${editAvailability.blocked_reason}` : ''}. Choose another date.
                </div>
              )}
              {!editAvailability.blocked && editAvailability.daily_remaining === 0 && <div className="alert alert-warn">Daily capacity is full for this date.</div>}
              <div className="slot-grid mb-2">
                {editAvailability.slots.map((slot) => {
                  const isCurrent = Number(slot.id) === Number(appt.time_slot_id) && editForm.appointment_date === appt.appointment_date;
                  const disabled = !slot.available && !isCurrent;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      className={`slot-btn ${Number(editForm.time_slot_id) === Number(slot.id) ? 'selected' : ''}`}
                      disabled={disabled}
                      onClick={() => { setEditForm((prev) => ({ ...prev, time_slot_id: slot.id })); setEditErrors((prev) => ({ ...prev, time_slot_id: undefined })); }}
                    >
                      {slot.label}
                      <span className="slot-note">
                        {slot.remaining > 0 ? `${slot.remaining} left` : isCurrent ? 'Current slot' : 'Fully booked'}
                      </span>
                    </button>
                  );
                })}
              </div>
              {editErrors.time_slot_id && <span className="field-error" style={{ display: 'block', marginBottom: '0.5rem' }}>{editErrors.time_slot_id}</span>}
            </>
          )}

          {editForm.collection_method === 'home_collection' && (
            <div className="field">
              <label htmlFor="rs-address"><MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Collection address *</label>
              <textarea
                id="rs-address"
                className={`textarea ${editErrors.collection_address ? 'has-error' : ''}`}
                value={editForm.collection_address}
                onChange={(e) => setEditForm((prev) => ({ ...prev, collection_address: e.target.value }))}
                maxLength={500}
              />
              {editErrors.collection_address && <span className="field-error">{editErrors.collection_address}</span>}
            </div>
          )}
          <div className="field">
            <label htmlFor="rs-instructions">Special instructions</label>
            <textarea
              id="rs-instructions"
              className={`textarea ${editErrors.special_instructions ? 'has-error' : ''}`}
              value={editForm.special_instructions}
              onChange={(e) => setEditForm((prev) => ({ ...prev, special_instructions: e.target.value }))}
              maxLength={1000}
            />
            {editErrors.special_instructions && <span className="field-error">{editErrors.special_instructions}</span>}
          </div>
          <p className="small-muted">Existing sample collection schedule is updated automatically if the sample has not yet been collected.</p>
        </form>
      </Modal>

      {/* Payment modal */}
      <Modal
        open={payOpen}
        onClose={() => !paySaving && setPayOpen(false)}
        title="Record / update payment"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPayOpen(false)} disabled={paySaving}>Cancel</button>
            <button type="submit" form="payment-form" className="btn btn-primary" disabled={paySaving}>
              {paySaving ? 'Savingâ€¦' : 'Save payment'}
            </button>
          </>
        }
      >
        {latestPayment && (
          <form id="payment-form" onSubmit={submitPayment} noValidate>
            {payError && <div className="alert alert-error" role="alert">{payError}</div>}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="pm-amount">Amount (â‚¹) *</label>
                <input
                  id="pm-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  className={`input ${payErrors.amount ? 'has-error' : ''}`}
                  value={payForm.amount}
                  onChange={(e) => setPayForm((prev) => ({ ...prev, amount: e.target.value }))}
                />
                {payErrors.amount && <span className="field-error">{payErrors.amount}</span>}
              </div>
              <div className="field">
                <label htmlFor="pm-method">Payment method</label>
                <select id="pm-method" className="select" value={payForm.method} onChange={(e) => setPayForm((prev) => ({ ...prev, method: e.target.value }))}>
                  {(meta?.payment_methods || [
                    { value: 'cod', label: 'Cash on Delivery (COD)' },
                    { value: 'card', label: 'Card Payment' },
                    { value: 'online', label: 'Pay Now / Online Payment' },
                    { value: 'cash', label: 'Cash' },
                    { value: 'pay_at_lab', label: 'Pay at Lab' },
                  ]).map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pm-status">Payment status</label>
                <select id="pm-status" className="select" value={payForm.status} onChange={(e) => setPayForm((prev) => ({ ...prev, status: e.target.value }))}>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="refunded">Refunded</option>
                </select>
                {payErrors.status && <span className="field-error">{payErrors.status}</span>}
              </div>
              <div className="field">
                <label htmlFor="pm-reference">Reference (optional)</label>
                <input id="pm-reference" className="input" value={payForm.reference} onChange={(e) => setPayForm((prev) => ({ ...prev, reference: e.target.value }))} maxLength={100} placeholder="Receipt / transaction reference" />
              </div>
              <div className="field span-2">
                <label htmlFor="pm-notes">Notes (optional)</label>
                <textarea id="pm-notes" className="textarea" value={payForm.notes} onChange={(e) => setPayForm((prev) => ({ ...prev, notes: e.target.value }))} maxLength={255} />
              </div>
            </div>
            <p className="small-muted">
              {meta?.payment_simulation
                ? 'Payment simulation mode is active for QA: card/online/COD methods are recorded as simulated paid payments (PAYMENT_MODE=simulation). No real gateway is contacted.'
                : 'No online payment gateway is connected. Staff should mark a payment as paid only after verifying receipt; the appointment and invoice will update too.'}
            </p>
          </form>
        )}
      </Modal>

      {invoiceOpen && appt.invoice && (
        <InvoiceModal invoiceId={appt.invoice.id} endpoint="/admin/invoices" onClose={() => setInvoiceOpen(false)} />
      )}
    </>
  );
}

function ConstantsLabel(status) {
  return status === 'paid' ? 'Paid' : status === 'refunded' ? 'Refunded' : 'Pending';
}
