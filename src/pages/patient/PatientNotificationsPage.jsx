import toast from 'react-hot-toast';
import { Bell } from 'lucide-react';
import useApi from '../../hooks/useApi';
import api, { formatDateTime, getErrorMessage } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';

export default function PatientNotificationsPage() {
  const { data, loading, error, reload } = useApi('/patient/notifications');
  const items = data?.items || [];
  const unread = data?.unread_count || 0;

  const markRead = async (id) => {
    try {
      await api.post(`/patient/notifications/${id}/read`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/patient/notifications/read-all');
      toast.success('All notifications marked as read.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-sub">Appointment status updates, report availability and payment notifications for your account.</p>
        </div>
        <div className="head-actions">
          {unread > 0 && (
            <button type="button" className="btn btn-secondary" onClick={markAllRead}>Mark all as read ({unread})</button>
          )}
        </div>
      </div>

      {loading && <LoadingState label="Loading notifications…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && (
        <>
          {items.length === 0 ? (
            <EmptyState title="No notifications yet" message="Updates about your appointments, reports and payments will appear here." />
          ) : (
            <div className="notif-list">
              {items.map((n) => (
                <div className={`notif-item ${n.read_at ? '' : 'unread'}`} key={n.id}>
                  <span className="feature-icon" style={{ width: 34, height: 34, marginBottom: 0, flex: 'none' }}>
                    <Bell size={16} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <div className="notif-title">{n.title}</div>
                    <div>{n.message}</div>
                    <div className="notif-meta">{formatDateTime(n.created_at)} · {n.read_at ? `Read ${formatDateTime(n.read_at)}` : 'Unread'}</div>
                  </div>
                  {!n.read_at && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => markRead(n.id)}>Mark read</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
