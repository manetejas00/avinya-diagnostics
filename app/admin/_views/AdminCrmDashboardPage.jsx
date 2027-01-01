'use client';

import { Link } from '@/lib/router-compat';
import {
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  PhoneCall,
  Target,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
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
import useApi from '@/hooks/useApi';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';

const ICONS = {
  total_leads: Users,
  new_leads: UserPlus,
  active_pipeline: Target,
  converted_leads: CheckCircle2,
  conversion_rate: TrendingUp,
  follow_ups_due: PhoneCall,
  overdue_follow_ups: AlertCircle,
  pipeline_value: IndianRupee,
};

const PIE_COLORS = ['#f26b0f', '#0b4ea2', '#3a9d32', '#f7a766', '#122a58', '#6f9fe0', '#8bc77f', '#f9c08c', '#0b1c3f'];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div style={{ background: '#0b1c3f', color: '#fff', padding: '0.5rem 0.7rem', borderRadius: 8, fontSize: '0.8rem' }}>
      <div style={{ opacity: 0.8, marginBottom: 2 }}>{label ?? payload[0].name}</div>
      <div style={{ fontWeight: 700 }}>{payload[0].value}</div>
    </div>
  );
}

export default function AdminCrmDashboardPage() {
  const { data, loading, error, reload } = useApi('/admin/crm/summary');

  if (loading) return <LoadingState label="Loading CRM overviewâ€¦" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const cards = data.cards || [];
  const charts = data.charts || {};
  const secondary = data.secondary || {};
  const upcoming = data.upcoming_follow_ups || [];
  const recent = data.recent_leads || [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">CRM overview</h1>
          <p className="page-sub">Track enquiries, follow-ups and conversion from first contact to booked laboratory appointment.</p>
        </div>
        <div className="head-actions">
          <Link to="/admin/crm/leads?new=1" className="btn btn-primary"><UserPlus size={15} /> New lead</Link>
          <Link to="/admin/crm/activities" className="btn btn-secondary"><PhoneCall size={15} /> Follow-ups</Link>
          <button type="button" className="btn btn-ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = ICONS[card.key] || Target;
          let display = card.value;
          if (card.format === 'currency') display = formatCurrency(card.value);
          else if (card.format === 'percent') display = `${Number(card.value).toFixed(1)}%`;
          return (
            <div className="stat-card" key={card.key}>
              <span className="stat-icon"><Icon size={19} /></span>
              <div>
                <div className="stat-label">{card.label}</div>
                <div className="stat-value">{display}</div>
                <div className="stat-hint">From CRM database</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Pipeline at a glance</h2></div>
        <div className="panel-body">
          <div className="grid-4">
            <div className="card" style={{ padding: '0.8rem 0.9rem' }}>
              <div className="stat-label">Open tasks &amp; follow-ups</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{secondary.open_tasks ?? 0}</div>
            </div>
            <div className="card" style={{ padding: '0.8rem 0.9rem' }}>
              <div className="stat-label">Leads this month</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{secondary.leads_this_month ?? 0}</div>
            </div>
            <div className="card" style={{ padding: '0.8rem 0.9rem' }}>
              <div className="stat-label">Lost leads</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{secondary.lost_leads ?? 0}</div>
            </div>
            <div className="card" style={{ padding: '0.8rem 0.9rem' }}>
              <div className="stat-label">Converted value</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{formatCurrency(secondary.won_value ?? 0)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="chart-grid">
        <div className="panel">
          <div className="panel-head"><h2>Leads by status</h2></div>
          <div className="panel-body">
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.leads_by_status || []} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={48} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" fill="#f26b0f" radius={[5, 5, 0, 0]} name="Leads" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head"><h2>Leads by source</h2></div>
          <div className="panel-body">
            {(charts.leads_by_source || []).length === 0 ? (
              <div className="state-box">No lead sources recorded yet.</div>
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.leads_by_source} dataKey="value" nameKey="label" innerRadius={46} outerRadius={82} paddingAngle={2}>
                      {charts.leads_by_source.map((entry, idx) => (
                        <Cell key={entry.source} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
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
          <div className="panel-head"><h2>New leads â€” last 6 months</h2></div>
          <div className="panel-body">
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthly_leads || []} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1eae2" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Line type="monotone" dataKey="value" stroke="#0b4ea2" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} name="Leads" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Upcoming follow-ups</h2>
            <Link to="/admin/crm/activities?view=open" className="btn btn-ghost btn-sm">All follow-ups</Link>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            {upcoming.length === 0 ? (
              <div className="table-empty">No upcoming follow-ups.</div>
            ) : (
              <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                <table className="data-table" style={{ minWidth: 620 }}>
                  <thead>
                    <tr>
                      <th>Lead / task</th>
                      <th>Due</th>
                      <th>Assigned</th>
                      <th>State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcoming.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <Link to={`/admin/crm/leads/view?id=${a.lead_id}`} className="ref-link">{a.lead_name}</Link>
                          <div className="cell-sub">{a.subject}</div>
                        </td>
                        <td>{formatDateTime(a.due_at)}</td>
                        <td>{a.assigned_to_name || 'â€”'}</td>
                        <td><StatusBadge type="activity" status={a.state} label={a.state_label} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recent leads</h2>
          <Link to="/admin/crm/leads" className="btn btn-ghost btn-sm">View all leads</Link>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          {recent.length === 0 ? (
            <div className="table-empty">No leads yet. Create your first lead to start tracking enquiries.</div>
          ) : (
            <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Interest</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assigned</th>
                    <th>Next follow-up</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {recent.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <Link to={`/admin/crm/leads/view?id=${lead.id}`} className="ref-link">{lead.lead_ref}</Link>
                        <div className="cell-sub">{lead.full_name}{lead.mobile ? ` Â· ${lead.mobile}` : ''}</div>
                      </td>
                      <td>{lead.interest_label || lead.interest_notes || 'â€”'}</td>
                      <td>{lead.source_label}</td>
                      <td><StatusBadge type="lead" status={lead.status} label={lead.status_label} /></td>
                      <td><StatusBadge type="priority" status={lead.priority} label={lead.priority_label} /></td>
                      <td>{lead.assigned_to_name || 'Unassigned'}</td>
                      <td>
                        {lead.next_follow_up_at ? (
                          <>{formatDateTime(lead.next_follow_up_at)}<div className="cell-sub"><StatusBadge type="followup" status={lead.follow_up_state} label={lead.follow_up_state === 'overdue' ? 'Overdue' : lead.follow_up_state === 'today' ? 'Today' : 'Upcoming'} /></div></>
                        ) : 'â€”'}
                      </td>
                      <td><Link to={`/admin/crm/leads/view?id=${lead.id}`} className="btn btn-secondary btn-sm">Open</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
