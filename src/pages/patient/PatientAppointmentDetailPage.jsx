import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Clock,
  Download,
  FileText,
  MapPin,
  Phone,
  ReceiptText,
  UserRound,
  XCircle,
} from 'lucide-react';
import useApi from '../../hooks/useApi';
import api, { downloadFile, formatCurrency, formatDate, formatDateTime, getErrorMessage } from '../../lib/api';
import { ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressTracker from '../../components/common/ProgressTracker';
import ProgressComingSoon from '../../components/common/ProgressComingSoon';
import Modal from '../../components/common/Modal';
import InvoiceModal from '../../components/common/InvoiceModal';
import PriceBlock from '../../components/common/PriceBlock';
import { TRACKING_COMING_SOON } from '../../lib/features';
import { BRAND } from '../../lib/brand';

export default function PatientAppointmentDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const justBooked = location.state?.justBooked;
  const { data: appt, loading, error, reload } = useApi(`/patient/appointments/${id}`);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const cancelAppointment = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      await api.post(`/patient/appointments/${id}/cancel`, { reason: cancelReason.trim() || undefined });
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

  const downloadReport = async () => {
    if (!appt?.report?.latest_file) return;
    setDownloading(true);
    try {
      await downloadFile(
        `/patient/reports/${appt.report.id}/download`,
        appt.report.latest_file.original_name || `report-${appt.report.report_number}.pdf`,
        { file_id: appt.report.latest_file.id }
      );
      toast.success('Report download started.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download the report.'));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <LoadingState label="Loading appointment details…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!appt) return null;

  const report = appt.report;
  const reportDownloadable = report && ['published', 'delivered'].includes(report.status) && report.latest_file;

  return (
    <>
      <div className="breadcrumb-dark">
        <Link to="/account/appointments">My appointments</Link> / <span>{appt.appointment_ref}</span>
      </div>

      {justBooked && (
        <div className="alert alert-success" role="status">
          <span>
            Appointment booked successfully! Your reference number is <strong>{appt.appointment_ref}</strong>.{' '}
            {TRACKING_COMING_SOON ? 'Your booking details are below.' : 'You can follow its progress below.'}
          </span>
        </div>
      )}

      <div className="page-head">
        <div>
          <h1 className="page-title">{appt.appointment_ref}</h1>
          <p className="page-sub">
            {formatDate(appt.appointment_date)} · {appt.time_slot_label} · Booked {formatDateTime(appt.created_at)}
          </p>
        </div>
        <div className="head-actions">
          <StatusBadge type="appointment" status={appt.status} label={appt.status_label} />
          {appt.can_cancel && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => { setCancelError(''); setCancelOpen(true); }}>
              <XCircle size={14} /> Cancel appointment
            </button>
          )}
          <Link to="/account/appointments" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> All appointments</Link>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Appointment progress</h2>
          {TRACKING_COMING_SOON
            ? <span className="badge badge-teal">Coming Soon</span>
            : appt.status_updated_at && <span className="small-muted">Last updated {formatDateTime(appt.status_updated_at)}</span>}
        </div>
        <div className="panel-body">
          {TRACKING_COMING_SOON ? (
            <>
              {appt.status === 'cancelled' && (
                <div className="alert alert-error" style={{ marginBottom: '0.7rem' }}>
                  <span>
                    This appointment was cancelled.
                    {appt.cancellation_reason ? ` Reason: ${appt.cancellation_reason}` : ''}
                  </span>
                </div>
              )}
              <ProgressComingSoon />
            </>
          ) : (
            <ProgressTracker progress={appt.progress} status={appt.status} cancelledReason={appt.cancellation_reason} />
          )}
          {appt.expected_report_at && appt.status !== 'cancelled' && (
            <div className="alert alert-info" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
              <Clock size={16} style={{ flex: 'none', marginTop: 2 }} />
              <span>Expected report availability: <strong>{formatDateTime(appt.expected_report_at)}</strong> (indicative, based on test turnaround times).</span>
            </div>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="stack">
          <div className="panel">
            <div className="panel-head">
              <h2><ClipboardList size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Selected tests &amp; packages</h2>
            </div>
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
                          <div className="cell-sub">{item.item_type === 'package' ? 'Test package' : `Lab test${item.test_code ? ` · ${item.test_code}` : ''}`}</div>
                        </td>
                        <td>{item.sample_type || '—'}</td>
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

          {appt.sample_collection && (
            <div className="panel">
              <div className="panel-head">
                <h2><ClipboardList size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Sample collection</h2>
                <StatusBadge type="sample" status={appt.sample_collection.status} label={appt.sample_collection.status_label} />
              </div>
              <div className="panel-body">
                <div className="info-list mb-2">
                  <div className="row"><dt>Sample reference</dt><dd className="mono">{appt.sample_collection.sample_ref}</dd></div>
                  <div className="row"><dt>Collection method</dt><dd>{appt.collection_method_label}</dd></div>
                  {appt.collection_address && (
                    <div className="row"><dt>Collection address</dt><dd>{appt.collection_address}</dd></div>
                  )}
                  {appt.sample_collection.staff_name && (
                    <div className="row"><dt>Collection agent</dt><dd>{appt.sample_collection.staff_name}</dd></div>
                  )}
                  <div className="row"><dt>Scheduled</dt><dd>{formatDate(appt.sample_collection.scheduled_date)} · {appt.sample_collection.scheduled_time || appt.time_slot_label}</dd></div>
                  {appt.sample_collection.collected_at && (
                    <div className="row"><dt>Collected at</dt><dd>{formatDateTime(appt.sample_collection.collected_at)}</dd></div>
                  )}
                  {appt.sample_collection.received_at && (
                    <div className="row"><dt>Received at laboratory</dt><dd>{formatDateTime(appt.sample_collection.received_at)}</dd></div>
                  )}
                  {appt.sample_collection.remarks && (
                    <div className="row"><dt>Remarks</dt><dd>{appt.sample_collection.remarks}</dd></div>
                  )}
                </div>
                {!TRACKING_COMING_SOON && appt.sample_collection.tracking?.length > 0 && (
                  <>
                    <div className="section-label">Sample tracking</div>
                    <div className="timeline">
                      {[...appt.sample_collection.tracking].reverse().map((t, idx) => (
                        <div className="timeline-item" key={idx}>
                          <span className="timeline-dot" />
                          <div className="timeline-title">{t.status_label}</div>
                          <div className="timeline-meta">{formatDateTime(t.created_at)}{t.created_by_name ? ` · ${t.created_by_name}` : ''}</div>
                          {t.note && <div className="timeline-note">{t.note}</div>}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-head">
              <h2><FileText size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Report</h2>
              {report && <StatusBadge type="report" status={report.status} label={report.status_label} />}
            </div>
            <div className="panel-body">
              {!report && (
                <p className="small-muted">Report details will appear here once the laboratory starts processing your sample.</p>
              )}
              {report && (
                <>
                  <div className="info-list mb-2">
                    <div className="row"><dt>Report number</dt><dd className="mono">{report.report_number}</dd></div>
                    {report.latest_file && (
                      <div className="row"><dt>Latest file</dt><dd>{report.latest_file.original_name} (v{report.latest_file.version})</dd></div>
                    )}
                    {report.published_at && (
                      <div className="row"><dt>Published</dt><dd>{formatDateTime(report.published_at)}</dd></div>
                    )}
                    {report.delivered_at && (
                      <div className="row"><dt>Delivered</dt><dd>{formatDateTime(report.delivered_at)}</dd></div>
                    )}
                  </div>
                  {reportDownloadable ? (
                    <button type="button" className="btn btn-primary" onClick={downloadReport} disabled={downloading}>
                      <Download size={15} /> {downloading ? 'Preparing download…' : 'Download report (PDF)'}
                    </button>
                  ) : (
                    <div className="alert alert-info" style={{ marginBottom: 0 }}>
                      {report.status === 'pending' && 'Report is pending. It will become available after testing, quality check and verification.'}
                      {report.status === 'uploaded' && 'Report has been uploaded and is awaiting verification.'}
                      {report.status === 'verified' && 'Report is verified and will be published to your account shortly.'}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {!TRACKING_COMING_SOON && (
            <div className="panel">
              <div className="panel-head"><h2>Status history</h2></div>
              <div className="panel-body">
                <div className="timeline">
                  {[...appt.status_history].reverse().map((h, idx) => (
                    <div className="timeline-item" key={idx}>
                      <span className="timeline-dot" />
                      <div className="timeline-title">{h.status_label}</div>
                      <div className="timeline-meta">{formatDateTime(h.created_at)}{h.changed_by_name ? ` · ${h.changed_by_name}` : ''}</div>
                      {h.note && <div className="timeline-note">{h.note}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="stack">
          <div className="summary-panel">
            <div className="section-label">Appointment details</div>
            <div className="info-list">
              <div className="row"><dt><CalendarDays size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Date</dt><dd>{formatDate(appt.appointment_date)}</dd></div>
              <div className="row"><dt><Clock size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Time slot</dt><dd>{appt.time_slot_label}</dd></div>
              <div className="row"><dt><MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Collection</dt><dd>{appt.collection_method_label}</dd></div>
              {appt.collection_address && <div className="row"><dt>Address</dt><dd>{appt.collection_address}</dd></div>}
              {appt.collection_method === 'home_collection' && appt.contact_mobile && (
                <div className="row"><dt>Collection contact</dt><dd>{appt.contact_name || appt.patient_name} · {appt.contact_mobile}</dd></div>
              )}
              {Number(appt.collection_fee) > 0 && (
                <div className="row"><dt>Home collection fee</dt><dd>{formatCurrency(appt.collection_fee)}</dd></div>
              )}
              {appt.special_instructions && <div className="row"><dt>Instructions</dt><dd>{appt.special_instructions}</dd></div>}
              <div className="row"><dt><UserRound size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Patient</dt><dd>{appt.patient_name} · {appt.patient_mobile}</dd></div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2><ReceiptText size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Payment &amp; invoice</h2></div>
            <div className="panel-body">
              {appt.invoice ? (
                <>
                  <div className="info-list mb-2">
                    <div className="row"><dt>Invoice</dt><dd className="mono">{appt.invoice.invoice_number}</dd></div>
                    <div className="row"><dt>Amount</dt><dd>{formatCurrency(appt.invoice.total)}</dd></div>
                    <div className="row"><dt>Status</dt><dd><StatusBadge type="payment" status={appt.invoice.status} label={appt.payment_status_label} /></dd></div>
                    <div className="row"><dt>Payment method</dt><dd>{appt.payment_method_label}</dd></div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={() => setInvoiceOpen(true)}>
                    <ReceiptText size={14} /> View / print invoice
                  </button>
                </>
              ) : (
                <p className="small-muted">Invoice will be available shortly.</p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-body">
              <p className="small-muted" style={{ marginBottom: '0.6rem' }}>
                Need help with this appointment? Contact the laboratory with your reference number.
              </p>
              <a href={`tel:${BRAND.phone.replace(/\s+/g, '')}`} className="btn btn-ghost btn-sm btn-block">
                <Phone size={14} /> {BRAND.phone}
              </a>
              <Link to="/book" className="btn btn-primary btn-sm btn-block" style={{ marginTop: '0.5rem' }}>
                Book another appointment
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => !cancelling && setCancelOpen(false)}
        title="Cancel appointment"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>Keep appointment</button>
            <button type="button" className="btn btn-danger-solid" onClick={cancelAppointment} disabled={cancelling}>
              {cancelling ? 'Cancelling…' : 'Confirm cancellation'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', marginBottom: '0.8rem' }}>
          You are about to cancel appointment <strong>{appt.appointment_ref}</strong> scheduled for{' '}
          <strong>{formatDate(appt.appointment_date)}</strong>. This cannot be undone — you will need to book a new appointment.
        </p>
        <div className="field">
          <label htmlFor="cancel-reason">Reason (optional)</label>
          <textarea
            id="cancel-reason"
            className="textarea"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            maxLength={255}
            placeholder="Let the laboratory know why you are cancelling"
          />
        </div>
        {cancelError && <div className="alert alert-error" role="alert">{cancelError}</div>}
      </Modal>

      {invoiceOpen && appt.invoice && (
        <InvoiceModal invoiceId={appt.invoice.id} endpoint="/patient/invoices" onClose={() => setInvoiceOpen(false)} />
      )}
    </>
  );
}
