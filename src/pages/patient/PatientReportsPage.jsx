import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, FileText } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { downloadFile, formatDate, formatDateTime, getErrorMessage } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';

export default function PatientReportsPage() {
  const { data: reports, loading, error, reload } = useApi('/patient/reports');
  const [downloadingId, setDownloadingId] = useState(null);

  const download = async (report) => {
    setDownloadingId(report.id);
    try {
      await downloadFile(
        `/patient/reports/${report.id}/download`,
        report.latest_file_name || `report-${report.report_number}.pdf`,
        { file_id: report.latest_file_id }
      );
      toast.success('Report download started.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download the report.'));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">My reports</h1>
          <p className="page-sub">Verified reports published to your account. Only your own authorised reports are shown here.</p>
        </div>
        <div className="head-actions">
          <Link to="/account/appointments" className="btn btn-ghost">View appointments</Link>
        </div>
      </div>

      {loading && <LoadingState label="Loading reports…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && Array.isArray(reports) && (
        <>
          {reports.length === 0 ? (
            <EmptyState
              title="No reports available yet"
              message="Reports appear here once your sample is processed, the report is verified and published to your account."
              action={<Link to="/account/appointments" className="btn btn-secondary btn-sm">Track my appointments</Link>}
            />
          ) : (
            <div className="grid-2">
              {reports.map((report) => (
                <div className="panel" key={report.id}>
                  <div className="panel-head">
                    <div>
                      <div className="small-muted">Report</div>
                      <h2 className="mono">{report.report_number}</h2>
                    </div>
                    <StatusBadge type="report" status={report.status} label={report.status_label} />
                  </div>
                  <div className="panel-body">
                    <div className="info-list">
                      <div className="row"><dt>Appointment</dt><dd><Link to="/account/appointments" className="ref-link">{report.appointment_ref}</Link></dd></div>
                      <div className="row"><dt>Appointment date</dt><dd>{formatDate(report.appointment_date)}</dd></div>
                      <div className="row"><dt>Tests</dt><dd>{report.tests_summary || '—'}</dd></div>
                      {report.published_at && <div className="row"><dt>Published</dt><dd>{formatDateTime(report.published_at)}</dd></div>}
                      {report.delivered_at && <div className="row"><dt>Delivered</dt><dd>{formatDateTime(report.delivered_at)}</dd></div>}
                      {report.latest_file_name && <div className="row"><dt>File</dt><dd>{report.latest_file_name}</dd></div>}
                    </div>
                    <div className="form-actions" style={{ marginTop: '0.9rem' }}>
                      {report.latest_file_id ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => download(report)}
                          disabled={downloadingId === report.id}
                        >
                          <Download size={15} />
                          {downloadingId === report.id ? 'Preparing…' : 'Download PDF report'}
                        </button>
                      ) : (
                        <span className="small-muted"><FileText size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Report file is not available for download yet.</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
