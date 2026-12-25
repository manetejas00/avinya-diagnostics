import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, CalendarDays, Clock, FileText, ReceiptText, UserRound } from 'lucide-react';
import useApi from '../../hooks/useApi';
import api, { formatCurrency, formatDate, formatDateTime, getErrorMessage, todayISO } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressTracker from '../../components/common/ProgressTracker';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

export default function PatientOverviewPage() {
  const { user } = useAuth();
  const { data: apptsData, loading: apptsLoading, error: apptsError, reload: reloadAppts } = useApi('/patient/appointments', { per_page: 100 });
  const { data: reports, loading: reportsLoading, error: reportsError, reload: reloadReports } = useApi('/patient/reports');
  const { data: notifications, reload: reloadNotifications } = useApi('/patient/notifications');

  const appointments = apptsData?.items || [];
  const today = todayISO();
  const upcoming = appointments.filter(
    (a) => a.appointment_date >= today && !['cancelled', 'report_delivered'].includes(a.status)
  );
  const nextAppointment = upcoming.length > 0
    ? [...upcoming].sort((a, b) => (a.appointment_date + a.time_slot_label).localeCompare(b.appointment_date + b.time_slot_label))[0]
    : null;
  const recent = appointments.slice(0, 5);
  const unread = notifications?.unread_count || 0;
  const notifItems = notifications?.items || [];

  const markRead = async (id) => {
    try {
      await api.post(`/patient/notifications/${id}/read`);
      reloadNotifications();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/patient/notifications/read-all');
      reloadNotifications();
      toast.success('All notifications marked as read.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Welcome, {user?.name?.split(' ')[0]}</h1>
          <p className="page-sub">Here is a summary of your laboratory appointments, reports and notifications.</p>
        </div>
        <div className="head-actions">
          <Link to="/book" className="btn btn-primary">Book Appointment</Link>
          <Link to="/account/appointments" className="btn btn-ghost">All appointments</Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon"><CalendarDays size={19} /></span>
          <div>
            <div className="stat-label">Upcoming appointments</div>
            <div className="stat-value">{apptsLoading ? '—' : upcoming.length}</div>
            <div className="stat-hint">Scheduled today or later</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><BookOpen size={19} /></span>
          <div>
            <div className="stat-label">Total bookings</div>
            <div className="stat-value">{apptsLoading ? '—' : apptsData?.pagination?.total ?? appointments.length}</div>
            <div className="stat-hint">All appointments on your account</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><FileText size={19} /></span>
          <div>
            <div className="stat-label">Reports available</div>
            <div className="stat-value">{reportsLoading ? '—' : Array.isArray(reports) ? reports.length : 0}</div>
            <div className="stat-hint">Published and download-ready</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><Bell size={19} /></span>
          <div>
            <div className="stat-label">Unread notifications</div>
            <div className="stat-value">{unread}</div>
            <div className="stat-hint">Appointment and report updates</div>
          </div>
        </div>
      </div>

      {nextAppointment && (
        <div className="panel">
          <div className="panel-head">
            <div>
              <div className="small-muted">Next appointment</div>
              <h2>{nextAppointment.appointment_ref}</h2>
            </div>
            <Link to={`/account/appointments/${nextAppointment.id}`} className="btn btn-secondary btn-sm">
              View details <ArrowRight size={14} />
            </Link>
          </div>
          <div className="panel-body">
            <div className="form-grid mb-2">
              <div>
                <div className="small-muted"><CalendarDays size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Date &amp; slot</div>
                <div style={{ fontWeight: 700 }}>{formatDate(nextAppointment.appointment_date)} · {nextAppointment.time_slot_label}</div>
              </div>
              <div>
                <div className="small-muted"><Clock size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Current status</div>
                <div style={{ marginTop: 3 }}>
                  <StatusBadge type="appointment" status={nextAppointment.status} label={nextAppointment.status_label} />
                </div>
              </div>
            </div>
            <div className="small-muted mb-1">Tests / packages</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{nextAppointment.tests_summary || '—'}</div>
            <div className="form-actions" style={{ marginTop: '0.9rem' }}>
              <Link to={`/account/appointments/${nextAppointment.id}`} className="btn btn-primary btn-sm">Track appointment</Link>
              <Link to="/book" className="btn btn-ghost btn-sm">Book another test</Link>
            </div>
          </div>
        </div>
      )}

      <div className="detail-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>Recent appointments</h2>
            <Link to="/account/appointments" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            {apptsLoading && <LoadingState label="Loading appointments…" />}
            {apptsError && <ErrorState error={apptsError} onRetry={reloadAppts} />}
            {!apptsLoading && !apptsError && recent.length === 0 && (
              <EmptyState
                title="No appointments yet"
                message="Book your first laboratory test or health checkup package to get started."
                action={<Link to="/book" className="btn btn-primary btn-sm">Book appointment</Link>}
              />
            )}
            {recent.length > 0 && (
              <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appointment</th>
                      <th>Date &amp; slot</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <Link to={`/account/appointments/${a.id}`} className="ref-link">{a.appointment_ref}</Link>
                          <div className="cell-sub">{a.tests_summary}</div>
                        </td>
                        <td>
                          {formatDate(a.appointment_date)}
                          <div className="cell-sub">{a.time_slot_label}</div>
                        </td>
                        <td><StatusBadge type="appointment" status={a.status} label={a.status_label} /></td>
                        <td>
                          <StatusBadge type="payment" status={a.payment_status} label={a.payment_status_label} />
                          <div className="cell-sub">{formatCurrency(a.total_amount)}</div>
                        </td>
                        <td>
                          <Link to={`/account/appointments/${a.id}`} className="btn btn-ghost btn-sm">View</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Notifications</h2>
            {unread > 0 && (
              <button type="button" className="link-btn" onClick={markAllRead}>Mark all read</button>
            )}
          </div>
          <div className="panel-body">
            {notifItems.length === 0 ? (
              <EmptyState title="No notifications" message="Updates about your appointments and reports will appear here." />
            ) : (
              <div className="notif-list">
                {notifItems.slice(0, 6).map((n) => (
                  <div className={`notif-item ${n.read_at ? '' : 'unread'}`} key={n.id}>
                    {!n.read_at && <span className="notif-dot" aria-hidden="true" />}
                    <div style={{ flex: 1 }}>
                      <div className="notif-title">{n.title}</div>
                      <div>{n.message}</div>
                      <div className="notif-meta">{formatDateTime(n.created_at)}</div>
                    </div>
                    {!n.read_at && (
                      <button type="button" className="link-btn" style={{ fontSize: '0.78rem' }} onClick={() => markRead(n.id)}>
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <Link to="/account/notifications" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '0.8rem' }}>
              All notifications
            </Link>
          </div>
        </div>
      </div>

      <div className="grid-4">
        <Link to="/book" className="feature-card">
          <span className="feature-icon"><BookOpen size={19} /></span>
          <h3 className="card-title">Book a test</h3>
          <p className="card-desc">Choose from individual tests or checkup packages.</p>
        </Link>
        <Link to="/account/reports" className="feature-card">
          <span className="feature-icon"><FileText size={19} /></span>
          <h3 className="card-title">My reports</h3>
          <p className="card-desc">Download verified reports from your account.</p>
        </Link>
        <Link to="/account/invoices" className="feature-card">
          <span className="feature-icon"><ReceiptText size={19} /></span>
          <h3 className="card-title">Invoices</h3>
          <p className="card-desc">View and print invoices and payment records.</p>
        </Link>
        <Link to="/account/profile" className="feature-card">
          <span className="feature-icon"><UserRound size={19} /></span>
          <h3 className="card-title">Profile</h3>
          <p className="card-desc">Keep your contact and address details up to date.</p>
        </Link>
      </div>
    </>
  );
}
