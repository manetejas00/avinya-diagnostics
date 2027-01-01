'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Database, Play, ShieldAlert } from 'lucide-react';
import useApi from '@/hooks/useApi';
import api, { formatCurrency, getErrorMessage } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';

export default function AdminSeedersPage() {
  const { data: seeders, loading, error, reload } = useApi('/admin/seeders');
  const [dbNameById, setDbNameById] = useState({});
  const [running, setRunning] = useState('');
  const [resultById, setResultById] = useState({});
  const [errorById, setErrorById] = useState({});

  const items = useMemo(() => (Array.isArray(seeders) ? seeders : []), [seeders]);

  const runSeeder = async (seederId, mode) => {
    const key = `${seederId}:${mode}`;
    setRunning(key);
    setErrorById((prev) => ({ ...prev, [seederId]: '' }));
    setResultById((prev) => ({ ...prev, [seederId]: null }));
    try {
      const { data } = await api.post('/admin/seeders/run', {
        seeder_id: seederId,
        mode,
        db_name: (dbNameById[seederId] || '').trim(),
      });
      setResultById((prev) => ({ ...prev, [seederId]: data.data || null }));
      toast.success(data.message || 'Seeder completed.');
    } catch (err) {
      setErrorById((prev) => ({ ...prev, [seederId]: getErrorMessage(err, 'Seeder could not be run.') }));
    } finally {
      setRunning('');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Seeders</h1>
          <p className="page-sub">Super-admin only. Fixed, audited seeders â€” dry run first, then apply with exact DB name.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-secondary" onClick={reload}><Database size={15} /> Refresh</button>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 16 }}>
        <div className="alert-icon"><ShieldAlert size={18} /></div>
        <div>
          <p className="alert-title" style={{ marginBottom: 4 }}>Safety rules</p>
          <div className="small-muted">Only predefined seeders can run (no arbitrary file execution). Apply requires exact configured DB name. Take a verified backup before apply. Results are audit logged.</div>
        </div>
      </div>

      {loading && <LoadingState label="Loading seedersâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && <EmptyState title="No seeders available" message="No approved seeder is registered." />}
      {!loading && !error && items.length > 0 && (
        <div style={{ display: 'grid', gap: 16 }}>
          {items.map((seeder) => {
            const result = resultById[seeder.id];
            const err = errorById[seeder.id];
            const dryKey = `${seeder.id}:dry_run`;
            const applyKey = `${seeder.id}:apply`;
            return (
              <div className="panel" key={seeder.id}>
                <div className="panel-head">
                  <div>
                    <h2 style={{ marginBottom: 4 }}>{seeder.name}</h2>
                    <div className="small-muted">Slug: <code>{seeder.slug}</code> Â· Created: {seeder.created_at || 'â€”'}</div>
                  </div>
                  <span className="badge badge-neutral">{(seeder.codes || []).join(', ')}</span>
                </div>
                <div className="panel-body">
                  <div className="small-muted" style={{ marginBottom: 10 }}>
                    <div><strong>Formula:</strong> {seeder.formula}</div>
                    <div><strong>Script:</strong> <code>{seeder.script}</code></div>
                  </div>
                  <div className="form-row" style={{ alignItems: 'end', gap: 12, flexWrap: 'wrap' }}>
                    <div className="field" style={{ minWidth: 260, flex: '1 1 260px' }}>
                      <label htmlFor={`db-${seeder.id}`}>Configured DB name (required for Apply)</label>
                      <input
                        id={`db-${seeder.id}`}
                        className="input"
                        value={dbNameById[seeder.id] || ''}
                        onChange={(e) => setDbNameById((prev) => ({ ...prev, [seeder.id]: e.target.value }))}
                        placeholder="Exact configured database name"
                      />
                    </div>
                    <button type="button" className="btn btn-secondary" disabled={!!running} onClick={() => runSeeder(seeder.id, 'dry_run')}>
                      <Play size={14} /> {running === dryKey ? 'Runningâ€¦' : 'Dry run'}
                    </button>
                    <button type="button" className="btn btn-primary" disabled={!!running} onClick={() => runSeeder(seeder.id, 'apply')}>
                      <Play size={14} /> {running === applyKey ? 'Applyingâ€¦' : 'Apply'}
                    </button>
                  </div>
                  {err && <div className="alert alert-error" role="alert" style={{ marginTop: 12 }}>{err}</div>}
                  {result && (
                    <div className="alert alert-success" style={{ marginTop: 12 }}>
                      <div>
                        <strong>{result.message}</strong>
                        <div className="small-muted" style={{ marginTop: 6 }}>
                          Mode: {result.mode} Â· DB: {result.database} Â· Price: {formatCurrency(result.package_price)} Â· Base: {formatCurrency(result.base_amount)} Â· TAT: {result.report_turnaround_hours}h Â· Changed: {result.changed ? 'yes' : 'no'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
