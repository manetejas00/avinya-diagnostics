'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatCurrency, getErrorMessage, getFieldErrors } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/common/Modal';
import { CatalogueTabs } from './AdminTestsPage';

const emptyPackage = {
  name: '',
  slug: '',
  description: '',
  price: '',
  report_turnaround_hours: '',
  home_collection_available: true,
  is_popular: false,
  status: 'active',
  test_ids: [],
};

export default function AdminPackagesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('tests.manage');
  const { data: packages, loading, error, reload } = useApi('/admin/packages');
  const { data: testsData } = useApi('/admin/tests', { per_page: 100 });
  const allTests = testsData?.items || [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyPackage);
  const [testSearch, setTestSearch] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [seedDbName, setSeedDbName] = useState('');
  const [seedResult, setSeedResult] = useState(null);
  const [seedError, setSeedError] = useState('');
  const [seeding, setSeeding] = useState('');

  const selectedTests = useMemo(
    () => form.test_ids.map((id) => allTests.find((test) => Number(test.id) === Number(id))).filter(Boolean),
    [allTests, form.test_ids],
  );
  const selectedTestsHaveValidPrices = selectedTests.length === form.test_ids.length
    && selectedTests.every((test) => test.status === 'active' && Number(test.price) > 0);
  const packageBaseAmount = selectedTestsHaveValidPrices
    ? selectedTests.reduce((sum, test) => sum + Number(test.price), 0)
    : null;
  const calculatedPackagePrice = packageBaseAmount == null
    ? null
    : Math.round(packageBaseAmount * 0.9 * 100) / 100;

  const filteredTests = useMemo(() => {
    const q = testSearch.trim().toLowerCase();
    if (!q) return allTests;
    return allTests.filter((t) => t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q));
  }, [allTests, testSearch]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyPackage);
    setTestSearch('');
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditing(pkg);
    setForm({
      name: pkg.name,
      slug: pkg.slug,
      description: pkg.description || '',
      price: pkg.status === 'draft' ? '' : (pkg.price ?? ''),
      report_turnaround_hours: pkg.report_turnaround_hours ?? '',
      home_collection_available: Number(pkg.home_collection_available) === 1,
      is_popular: Number(pkg.is_popular) === 1,
      status: pkg.status,
      test_ids: (pkg.items || []).map((i) => Number(i.id)),
    });
    setTestSearch('');
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'status' && value === 'draft' ? { price: '' } : {}),
    }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const toggleTest = (id) => {
    setForm((prev) => ({
      ...prev,
      test_ids: prev.test_ids.includes(id) ? prev.test_ids.filter((x) => x !== id) : [...prev.test_ids, id],
    }));
    setErrors((prev) => ({ ...prev, test_ids: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const isDraft = form.status === 'draft';
    const activatingDraft = editing?.status === 'draft' && form.status === 'active';
    const errs = {};
    if (!form.name.trim()) errs.name = 'Package name is required.';
    if (!isDraft && (calculatedPackagePrice == null || !Number.isFinite(calculatedPackagePrice) || calculatedPackagePrice <= 0)) {
      errs.price = 'A package price is required. Select active tests with valid prices to calculate it.';
      errs.test_ids = 'Select at least one active, priced test.';
    }
    if (!isDraft && !selectedTestsHaveValidPrices) {
      errs.test_ids = 'Every included test must be active and have a positive catalogue price.';
    }
    if (!isDraft && (!form.report_turnaround_hours || Number(form.report_turnaround_hours) < 1)) errs.report_turnaround_hours = 'Enter an approved turnaround before activation.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (activatingDraft && !window.confirm(
      'Activating this package makes it visible and bookable on public pages. Confirm that test selection, clinical review, positive price, turnaround, preparation, collection, and follow-up details are approved.'
    )) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || undefined,
        price: isDraft ? null : calculatedPackagePrice,
        report_turnaround_hours: form.report_turnaround_hours === '' ? null : Number(form.report_turnaround_hours),
        home_collection_available: form.home_collection_available ? 1 : 0,
        is_popular: form.is_popular ? 1 : 0,
        status: form.status,
        test_ids: form.test_ids.map(Number),
      };
      if (editing) await api.put(`/admin/packages/${editing.id}`, payload);
      else await api.post('/admin/packages', payload);
      toast.success(editing ? 'Package updated.' : 'Package created.');
      setModalOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/admin/packages/${deleteTarget.id}`);
      toast.success('Package deleted.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const runCancerPackageSeeder = async (mode) => {
    setSeeding(mode);
    setSeedError('');
    setSeedResult(null);
    try {
      const { data } = await api.post('/admin/packages/seed-cancer-related', {
        mode,
        db_name: seedDbName.trim(),
      });
      setSeedResult(data.data || null);
      toast.success(data.message || 'Seeder completed.');
      reload();
    } catch (err) {
      setSeedError(getErrorMessage(err, 'Seeder could not be run.'));
    } finally {
      setSeeding('');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Test packages</h1>
          <p className="page-sub">Bundle tests into health checkup packages with combined pricing.</p>
        </div>
        <div className="head-actions">
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New package</button>}
        </div>
      </div>

      <CatalogueTabs active="packages" />

      {canManage && (
        <div className="panel" style={{ marginBottom: 16 }}>
          <div className="panel-head">
            <div>
              <h2 style={{ marginBottom: 4 }}>Package seeder (cancer-related)</h2>
              <p className="small-muted" style={{ margin: 0 }}>
                Fixed, idempotent seeder. Uses current active catalogue tests (PR161, CB071, CB106), price = sum Ã— 0.90 (10% discount), rounded to 2 decimals. No other data is changed.
              </p>
            </div>
          </div>
          <div className="panel-body">
            <div className="form-row" style={{ alignItems: 'end', gap: 12, flexWrap: 'wrap' }}>
              <div className="field" style={{ minWidth: 260, flex: '1 1 260px' }}>
                <label htmlFor="seed-db-name">Configured DB name (required for Apply)</label>
                <input
                  id="seed-db-name"
                  className="input"
                  value={seedDbName}
                  onChange={(e) => setSeedDbName(e.target.value)}
                  placeholder="Exact configured database name"
                />
              </div>
              <button type="button" className="btn btn-secondary" disabled={!!seeding} onClick={() => runCancerPackageSeeder('dry_run')}>
                {seeding === 'dry_run' ? 'Runningâ€¦' : 'Dry run'}
              </button>
              <button type="button" className="btn btn-primary" disabled={!!seeding} onClick={() => runCancerPackageSeeder('apply')}>
                {seeding === 'apply' ? 'Applyingâ€¦' : 'Apply seeder'}
              </button>
            </div>
            {seedError && <div className="alert alert-error" role="alert" style={{ marginTop: 12 }}>{seedError}</div>}
            {seedResult && (
              <div className="alert alert-success" style={{ marginTop: 12 }}>
                <div>
                  <strong>{seedResult.message}</strong>
                  <div className="small-muted" style={{ marginTop: 6 }}>
                    Mode: {seedResult.mode} Â· DB: {seedResult.database} Â· Package: {seedResult.package_name} Â· Tests: {(seedResult.codes || []).join(', ')} Â· Total: {formatCurrency(seedResult.base_amount)} Â· Price: {formatCurrency(seedResult.package_price)} Â· TAT: {seedResult.report_turnaround_hours}h Â· Changed: {seedResult.changed ? 'yes' : 'no'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {loading && <LoadingState label="Loading packagesâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && packages && (
        <>
          {packages.length === 0 ? (
            <EmptyState title="No packages yet" message="Create a package by selecting individual tests." action={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>New package</button> : null} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Package</th>
                    <th>Included tests</th>
                    <th style={{ textAlign: 'right' }}>Price</th>
                    <th>Turnaround</th>
                    <th>Home collection</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {packages.map((pkg) => (
                    <tr key={pkg.id}>
                      <td>
                        <span className="cell-strong">{pkg.name}</span>
                        <div className="cell-sub">{pkg.slug}{Number(pkg.is_popular) === 1 ? ' Â· Popular' : ''}</div>
                      </td>
                      <td style={{ maxWidth: 260 }}>
                        <div className="chip-list">
                          {(pkg.items || []).slice(0, 4).map((i) => <span className="chip" key={i.id}>{i.name}</span>)}
                          {(pkg.items || []).length > 4 && <span className="chip">+{pkg.items.length - 4}</span>}
                        </div>
                      </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{pkg.price == null ? 'Not set' : formatCurrency(pkg.price)}</td>
                    <td>{pkg.report_turnaround_hours == null ? 'Not set' : `~${pkg.report_turnaround_hours}h`}</td>
                      <td><StatusBadge status={Number(pkg.home_collection_available) === 1 ? 'active' : 'inactive'} label={Number(pkg.home_collection_available) === 1 ? 'Available' : 'Home visit unavailable'} /></td>
                      <td><StatusBadge status={pkg.status} /></td>
                      <td>
                        {canManage && (
                          <div className="table-actions">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(pkg)}><Pencil size={13} /> Edit</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => { setDeleteError(''); setDeleteTarget(pkg); }}><Trash2 size={13} /> Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit test package' : 'New test package'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="package-form" className="btn btn-primary" disabled={saving}>
              <Package size={15} /> {saving ? 'Savingâ€¦' : editing ? 'Save package' : 'Create package'}
            </button>
          </>
        }
      >
        <form id="package-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="p-name">Package name *</label>
              <input id="p-name" name="name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={onChange} maxLength={150} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="p-slug">Slug (optional)</label>
              <input id="p-slug" name="slug" className={`input ${errors.slug ? 'has-error' : ''}`} value={form.slug} onChange={onChange} maxLength={160} placeholder="Generated from name if blank" />
              {errors.slug && <span className="field-error">{errors.slug}</span>}
            </div>
            <div className="field">
              <label htmlFor="p-price">Package price (â‚¹){form.status !== 'draft' ? ' *' : ''}</label>
              <input
                id="p-price"
                name="price"
                type="number"
                step="0.01"
                min="0.01"
                className={`input ${errors.price ? 'has-error' : ''}`}
                value={form.status === 'draft' ? '' : (calculatedPackagePrice ?? '')}
                readOnly
                aria-readonly="true"
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'p-price-error' : 'p-price-formula'}
              />
              <span id="p-price-formula" className="small-muted">
                Preview formula: sum of included active test selling prices Ã— 0.90 (10% package discount). The server recalculates and validates this before saving.
                {packageBaseAmount == null
                  ? ' Select active tests with valid prices to calculate.'
                  : ` ${formatCurrency(packageBaseAmount)} Ã— 0.90 = ${formatCurrency(calculatedPackagePrice)}.`}
              </span>
              {errors.price && <span id="p-price-error" className="field-error">{errors.price}</span>}
            </div>
            <div className="field">
              <label htmlFor="p-tat">Report turnaround (hours){form.status !== 'draft' ? ' *' : ''}</label>
              <input
                id="p-tat"
                name="report_turnaround_hours"
                type="number"
                min="1"
                max="720"
                className={`input ${errors.report_turnaround_hours ? 'has-error' : ''}`}
                value={form.report_turnaround_hours}
                onChange={onChange}
                aria-invalid={Boolean(errors.report_turnaround_hours)}
                aria-describedby={errors.report_turnaround_hours ? 'p-tat-error' : undefined}
              />
              {errors.report_turnaround_hours && <span id="p-tat-error" className="field-error">{errors.report_turnaround_hours}</span>}
            </div>
            <div className="field">
              <label htmlFor="p-status">Status</label>
              <select id="p-status" name="status" className="select" value={form.status} onChange={onChange}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="draft">Draft â€” not public</option>
              </select>
            </div>
            <div className="field span-2">
              <label htmlFor="p-desc">Description</label>
              <textarea id="p-desc" name="description" className="textarea" value={form.description} onChange={onChange} maxLength={5000} />
            </div>
            <div className="field">
              <label className="check-row">
                <input type="checkbox" name="home_collection_available" checked={form.home_collection_available} onChange={onChange} /> Home collection available
              </label>
            </div>
            <div className="field">
              <label className="check-row">
                <input type="checkbox" name="is_popular" checked={form.is_popular} onChange={onChange} /> Show as popular package
              </label>
            </div>
          </div>
          {form.status === 'draft' && (
            <div className="alert alert-info" role="note">
              Draft packages are hidden from public pages. Leave unapproved price and turnaround blank; replace this internal description and review all included tests and claims before activation.
            </div>
          )}

          <div className="form-section-title" style={{ marginTop: '0.8rem' }}>
            Included tests ({form.test_ids.length} selected)
          </div>
          {errors.test_ids && <div className="alert alert-error" role="alert">{errors.test_ids}</div>}
          <div className="search-box mb-2">
            <Search size={16} />
            <input className="input" type="search" placeholder="Filter testsâ€¦" value={testSearch} onChange={(e) => setTestSearch(e.target.value)} />
          </div>
          <div className="select-list" style={{ maxHeight: 260 }}>
            {filteredTests.map((t) => (
              <label key={t.id} className={`select-item ${form.test_ids.includes(Number(t.id)) ? 'selected' : ''}`}>
                <input type="checkbox" checked={form.test_ids.includes(Number(t.id))} onChange={() => toggleTest(Number(t.id))} />
                <div>
                  <div className="si-title">{t.name}</div>
                  <div className="si-meta">{t.code} Â· {t.category_name} Â· {t.status}</div>
                  <div className="si-price">{formatCurrency(t.price)}</div>
                </div>
              </label>
            ))}
            {filteredTests.length === 0 && <p className="small-muted">No tests match your search.</p>}
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete test package"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deletingâ€¦' : 'Delete package'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>Delete package <strong>{deleteTarget?.name}</strong>? Existing appointments keep their package snapshot.</p>
        {deleteError && <div className="alert alert-error mt-2" role="alert">{deleteError}</div>}
      </Modal>
    </>
  );
}
