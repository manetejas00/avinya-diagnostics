'use client';

import { useMemo } from 'react';
import { Link } from '@/lib/router-compat';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  FlaskConical,
  IndianRupee,
  Microscope,
  Truck,
  XCircle,
} from 'lucide-react';
import useApi from '@/hooks/useApi';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';

const ICONS = {
  total_tests: FlaskConical,
  total_appointments: CalendarDays,
  todays_appointments: Clock,
  upcoming_appointments: CalendarDays,
  upcoming_home_collections: Truck,
  completed_appointments: CheckCircle2,
  cancelled_appointments: XCircle,
  pending_sample_collections: ClipboardList,
  completed_collections: CheckCircle2,
  samples_received: Microscope,
  tests_in_progress: Microscope,
  reports_pending: FileText,
  reports_ready: FileText,
  reports_completed: FileText,
  total_revenue: IndianRupee,
  pricing_issues: AlertTriangle,
  tests_below_minimum_margin: AlertTriangle,
  assigned_collections: ClipboardList,
  pending_collections: Clock,
  collected: CheckCircle2,
  not_collected: XCircle,
  todays_collections: CalendarDays,
};

const CARD_LINKS = {
  total_tests: '/admin/tests',
  total_appointments: '/admin/appointments',
  upcoming_home_collections: '/admin/home-collections',
  completed_collections: '/admin/home-collections',
  samples_received: '/admin/samples',
  reports_ready: '/admin/reports',
  total_revenue: '/admin/payments',
  pricing_issues: '/admin/pricing',
  tests_below_minimum_margin: '/admin/pricing?pricing_status=below_minimum_margin',
};

const PIE_COLORS = ['#f26b0f', '#0b4ea2', '#3a9d32', '#f7a766', '#122a58', '#6f9fe0', '#8bc77f', '#f9c08c', '#0b1c3f'];

function ChartTooltip({ active, payload, label, currency }) {
  if (!active || !payload || payload.length === 0) return null;
  const value = payload[0].value;
  return (
    <div style={{ background: '#0b1c3f', color: '#fff', padding: '0.5rem 0.7rem', borderRadius: 8, fontSize: '0.8rem' }}>
      <div style={{ opacity: 0.8, marginBottom: 2 }}>{label ?? payload[0].name}</div>
      <div style={{ fontWeight: 700 }}>{currency ? formatCurrency(value) : value}</div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data, loading, error, reload } = useApi('/admin/dashboard');

  const cards = data?.cards || [];
  const charts = data?.charts || {};
  const recent = data?.recent_appointments || [];

  const secondaryEntries = useMemo(() => {
    if (!data?.secondary) return [];
    return Object.entries(data.secondary).map(([key, value]) => ({
      key,
      label: key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      value,
    }));
  }, [data]);

  if (loading) return <LoadingState label="Loading dashboard statisticsâ€¦" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{data.role_scoped ? 'My collection dashboard' : 'Laboratory dashboard'}</h1>
          <p className="page-sub">
            {data.role_scoped
              ? 'Your assigned home sample collections and current pending work.'
              : 'Live statistics from the laboratory database â€” appointments, samples, reports and revenue.'}
          </p>
        </div>
        <div className="head-actions">
          {!data.role_scoped && <Link to="/admin/appointments/new" className="btn btn-primary">Create appointment</Link>}
          <button type="button" className="btn btn-ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = ICONS[card.key] || CalendarDays;
          const link = CARD_LINKS[card.key];
          const body = (
            <>
              <span className="stat-icon"><Icon size={19} /></span>
              <div>
                <div className="stat-label">{card.label}</div>
                <div className="stat-value">
                  {card.format === 'currency' ? formatCurrency(card.value) : card.value}
                </div>
                <div className="stat-hint">{link ? 'View details' : 'From database'}</div>
              </div>
            </>
          );
          return link ? (
            <Link to={link} className="stat-card stat-card-link" key={card.key} style={{ textDecoration: 'none', color: 'inherit' }}>
              {body}
            </Link>
          ) : (
            <div className="stat-card" key={card.key}>{body}</div>
          );
        })}
      </div>

      {secondaryEntries.length > 0 && (
        <div className="panel">
          <div className="panel-head"><h2>Laboratory overview</h2></div>
          <div className="panel-body">
            <div className="grid-4">
              {secondaryEntries.map((item) => (
                <div key={item.key} style={{ border: '1px solid var(--line-soft)', borderRadius: 10, padding: '0.7rem 0.85rem' }}>
                  <div className="stat-label">{item.label}</div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 2 }}>
                    {item.key === 'pending_payment_amount' ? formatCurrency(item.value) : item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {data.role_scoped ? (
        <div className="chart-grid">
          <div className="panel">
            <div className="panel-head"><h2>Collection status distribution</h2></div>
            <div className="panel-body">
              {(charts.collection_status_distribution || []).length === 0 ? (
                <div className="state-box">No collection records yet.</div>
              ) : (
                <div className="chart-box tall">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.collection_status_distribution}
                        dataKey="value"
                        nameKey="label"
                        innerRadius={48}
                        outerRadius={86}
                        paddingAngle={2}
                      >
                        {charts.collection_status_distribution.map((entry, idx) => (
                          <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
          <div className="panel">
            <div className="panel-head"><h2>Upcoming assigned collections</h2></div>
            <div className="panel-body">
              {recent.length === 0 ? (
                <div className="state-box">No assigned collections right now.</div>
              ) : (
                <div className="timeline">
                  {recent.map((a) => (
                    <div className="timeline-item" key={a.id}>
                      <span className="timeline-dot" />
                      <div className="timeline-title">{a.appointment_ref} Â· {a.patient_name}</div>
                      <div className="timeline-meta">
                        {formatDate(a.appointment_date)} Â· {a.collection_method_label} Â· {a.patient_mobile}
                      </div>
                      <div className="timeline-note">
                        Appointment: {a.status_label} Â· Sample: {a.sample_status_label}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link to="/admin/samples" className="btn btn-secondary btn-sm" style={{ marginTop: '0.8rem' }}>Go to sample collections</Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="chart-grid">
            <div className="panel">
              <div className="panel-head"><h2>Daily bookings â€” last 14 days</h2></div>
              <div className="panel-body">
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts.daily_bookings || []} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Line type="monotone" dataKey="value" stroke="#f26b0f" strokeWidth={2.5} dot={{ r: 2.5 }} activeDot={{ r: 5 }} name="Bookings" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Weekly bookings â€” last 8 weeks</h2></div>
              <div className="panel-body">
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.weekly_bookings || []} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="value" fill="#0b4ea2" radius={[5, 5, 0, 0]} name="Bookings" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Monthly bookings â€” last 12 months</h2></div>
              <div className="panel-body">
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.monthly_bookings || []} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="value" fill="#3a9d32" radius={[5, 5, 0, 0]} name="Bookings" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Revenue overview â€” last 12 months</h2></div>
              <div className="panel-body">
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.revenue_monthly || []} margin={{ top: 8, right: 12, bottom: 0, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={64} />
                      <Tooltip content={<ChartTooltip currency />} />
                      <Bar dataKey="value" fill="#f26b0f" radius={[5, 5, 0, 0]} name="Revenue" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Appointment status distribution</h2></div>
              <div className="panel-body">
                {(charts.status_distribution || []).length === 0 ? (
                  <div className="state-box">No appointments yet.</div>
                ) : (
                  <div className="chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={charts.status_distribution}
                          dataKey="value"
                          nameKey="label"
                          innerRadius={46}
                          outerRadius={82}
                          paddingAngle={2}
                        >
                          {charts.status_distribution.map((entry, idx) => (
                            <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Popular tests</h2></div>
              <div className="panel-body">
                {(charts.popular_tests || []).length === 0 ? (
                  <div className="state-box">No test bookings yet.</div>
                ) : (
                  <div className="chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={charts.popular_tests}
                        layout="vertical"
                        margin={{ top: 4, right: 18, bottom: 0, left: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 11 }} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="value" fill="#0b4ea2" radius={[0, 5, 5, 0]} name="Bookings" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Recent appointments</h2>
              <Link to="/admin/appointments" className="btn btn-ghost btn-sm">View all appointments</Link>
            </div>
            <div className="panel-body" style={{ padding: 0 }}>
              <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appointment</th>
                      <th>Patient</th>
                      <th>Date &amp; slot</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.length === 0 && (
                      <tr><td colSpan={6} className="table-empty">No appointments yet.</td></tr>
                    )}
                    {recent.map((a) => (
                      <tr key={a.id}>
                        <td><Link to={`/admin/appointments/view?id=${a.id}`} className="ref-link">{a.appointment_ref}</Link></td>
                        <td>{a.patient_name}</td>
                        <td>{formatDate(a.appointment_date)}<div className="cell-sub">{a.time_slot}</div></td>
                        <td><StatusBadge type="appointment" status={a.status} label={a.status_label} /></td>
                        <td><StatusBadge type="payment" status={a.payment_status} label={a.payment_status_label} /></td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(a.total_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
