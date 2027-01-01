'use client';

export function badgeVariant(type, status) {
  const s = status || '';
  if (type === 'appointment') {
    if (s === 'cancelled') return 'danger';
    if (s === 'report_delivered') return 'success';
    if (s === 'report_ready') return 'info';
    if (s === 'testing_in_progress' || s === 'quality_check') return 'warn';
    return 'teal';
  }
  if (type === 'payment') {
    if (s === 'paid') return 'success';
    if (s === 'pending') return 'warn';
    if (s === 'refunded') return 'danger';
    return 'neutral';
  }
  if (type === 'report') {
    if (s === 'pending') return 'neutral';
    if (s === 'uploaded') return 'info';
    if (s === 'verified') return 'teal';
    if (s === 'published' || s === 'delivered') return 'success';
    return 'neutral';
  }
  if (type === 'sample') {
    if (s === 'assigned') return 'info';
    if (s === 'pending' || s === 'rescheduled') return 'warn';
    if (s === 'collected' || s === 'received_at_lab') return 'success';
    if (s === 'not_collected') return 'danger';
    return 'neutral';
  }
  if (type === 'lead') {
    if (s === 'new' || s === 'qualified') return 'info';
    if (s === 'contacted' || s === 'appointment_booked') return 'teal';
    if (s === 'follow_up') return 'warn';
    if (s === 'converted') return 'success';
    if (s === 'lost') return 'danger';
    return 'neutral';
  }
  if (type === 'priority') {
    if (s === 'high') return 'danger';
    if (s === 'medium') return 'warn';
    return 'neutral';
  }
  if (type === 'activity') {
    if (s === 'completed') return 'success';
    if (s === 'overdue') return 'danger';
    if (s === 'due_today') return 'warn';
    if (s === 'open') return 'info';
    return 'neutral';
  }
  if (type === 'followup') {
    if (s === 'overdue') return 'danger';
    if (s === 'today') return 'warn';
    if (s === 'upcoming') return 'info';
    return 'neutral';
  }
  if (s === 'active' || s === 'completed' || s === 'received') return 'success';
  if (s === 'inactive' || s === 'pending' || s === 'draft') return 'neutral';
  return 'teal';
}

export default function StatusBadge({ type = 'generic', status, label }) {
  const variant = badgeVariant(type, status);
  const text = label || String(status || '').replace(/_/g, ' ');
  return <span className={`badge badge-${variant}`}>{text}</span>;
}
