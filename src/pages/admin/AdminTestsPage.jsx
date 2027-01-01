import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FlaskConical, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import api, { formatCurrency, getErrorMessage, getFieldErrors } from '../../lib/api';
import { computePricing, markupFromSelling, sellingFromMarkup, MIN_PROFIT_MARGIN_PERCENT } from '../../lib/pricing';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import PricingCalculator from '../../components/common/PricingCalculator';

const emptyTest = {
  category_id: '',
  code: '',
  name: '',
  description: '',
  what_it_does: '',
  why_it_is_done: '',
  how_it_is_done: '',
  sample_type: '',
  sample_requirements: '',
  preparation_instructions: '',
  report_turnaround_hours: 24,
  net_amount: '',
  standard_amount: '',
  markup_percent: 50,
  selling_amount: '',
  home_collection_available: true,
  is_popular: false,
  status: 'active',
};

export function CatalogueTabs({ active }) {
  return (
    <div className="tabs">
      <Link to="/admin/tests" className={`tab ${active === 'tests' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>Lab Tests</Link>
      <Link to="/admin/packages" className={`tab ${active === 'packages' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>Test Packages</Link>
      <Link to="/admin/categories" className={`tab ${active === 'categories' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>Test Categories</Link>
      <Link to="/admin/tests/import" className={`tab ${active === 'import' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>Import Tests</Link>
    </div>
  );
}

export default function AdminTestsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('tests.manage');
  const canPrice = hasPermission('pricing.manage');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '', category_id: '' });
  const [page, setPage] = useState(1);

  const { data: categories } = useApi('/admin/categories');
  const { data, loading, error, reload } = useApi('/admin/tests', {
    search: filters.search,
    status: filters.status,
    category_id: filters.category_id,
    page,
    per_page: 15,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyTest);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyTest, category_id: categories?.[0]?.id || '' });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (test) => {
    setEditing(test);
    setForm({
      category_id: test.category_id,
      code: test.code,
      name: test.name,
      description: test.description || '',
      what_it_does: test.what_it_does || '',
      why_it_is_done: test.why_it_is_done || '',
      how_it_is_done: test.how_it_is_done || '',
      sample_type: test.sample_type || '',
      sample_requirements: test.sample_requirements || '',
      preparation_instructions: test.preparation_instructions || '',
      report_turnaround_hours: test.report_turnaround_hours,
      net_amount: test.net_amount ?? '',
      standard_amount: test.standard_amount ?? '',
      markup_percent: test.markup_percent ?? 50,
      selling_amount: test.selling_amount ?? test.price ?? '',
      home_collection_available: Number(test.home_collection_available) === 1,
      is_popular: Number(test.is_popular) === 1,
      status: test.status,
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const onPricingFieldChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'net_amount' || field === 'markup_percent') {
        const selling = sellingFromMarkup(next.net_amount, next.markup_percent);
        if (selling !== '') next.selling_amount = selling;
      } else if (field === 'selling_amount') {
        const markup = markupFromSelling(next.net_amount, next.selling_amount);
        if (markup !== '') next.markup_percent = markup;
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [field]: undefined, price: undefined, selling_amount: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.category_id) errs.category_id = 'Select a category.';
    if (!form.code.trim()) errs.code = 'Code is required.';
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.sample_type.trim()) errs.sample_type = 'Sample type is required.';
    if (!form.report_turnaround_hours || Number(form.report_turnaround_hours) < 1) errs.report_turnaround_hours = 'Enter turnaround hours.';
    if (canPrice) {
      const calc = computePricing(form);
      const legacyIncomplete = Boolean(editing && editing.status === 'active' && editing.pricing_status === 'incomplete');
      if (calc.status === 'below_minimum_margin') {
        const msg = `Profit margin is ${calc.margin.toFixed(2)}%, below the minimum ${MIN_PROFIT_MARGIN_PERCENT}%. Increase the markup or selling amount.`;
        errs.selling_amount = msg;
        errs.markup_percent = msg;
      }
      if (calc.status === 'incomplete' && form.status === 'active' && !legacyIncomplete) {
        errs.net_amount = 'Enter the Net Amount so a valid profit margin can be calculated before publishing this test.';
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        category_id: Number(form.category_id),
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        what_it_does: form.what_it_does.trim(),
        why_it_is_done: form.why_it_is_done.trim(),
        how_it_is_done: form.how_it_is_done.trim(),
        sample_type: form.sample_type.trim(),
        sample_requirements: form.sample_requirements.trim() || undefined,
        preparation_instructions: form.preparation_instructions.trim() || undefined,
        report_turnaround_hours: Number(form.report_turnaround_hours),
        home_collection_available: form.home_collection_available ? 1 : 0,
        is_popular: form.is_popular ? 1 : 0,
        status: form.status,
      };
      if (canPrice) {
        payload.net_amount = form.net_amount === '' ? null : Number(form.net_amount);
        payload.standard_amount = form.standard_amount === '' ? null : Number(form.standard_amount);
        payload.markup_percent = Number(form.markup_percent);
        payload.selling_amount = form.selling_amount === '' ? 0 : Number(form.selling_amount);
      }
      if (editing) await api.put(`/admin/tests/${editing.id}`, payload);
      else await api.post('/admin/tests', payload);
      toast.success(editing ? 'Test updated.' : 'Test created.');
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
      await api.delete(`/admin/tests/${deleteTarget.id}`);
      toast.success('Test deleted.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Lab tests</h1>
          <p className="page-sub">Manage individual tests: prices, sample types, preparation instructions, turnaround time and availability.</p>
        </div>
        <div className="head-actions">
          {canManage && <Link to="/admin/tests/import" className="btn btn-secondary"><Upload size={15} /> Import Tests</Link>}
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New test</button>}
        </div>
      </div>

      <CatalogueTabs active="tests" />

      <div className="panel">
        <div className="panel-body">
          <form
            className="filters-row"
            onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, search: searchInput.trim() })); setPage(1); }}
          >
            <div className="search-box" style={{ flex: '1 1 240px' }}>
              <Search size={16} />
              <input className="input" type="search" placeholder="Search tests by name or code…" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tf-cat">Category</label>
              <select id="tf-cat" className="select" value={filters.category_id} onChange={(e) => { setFilters((f) => ({ ...f, category_id: e.target.value })); setPage(1); }}>
                <option value="">All categories</option>
                {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tf-status">Status</label>
              <select id="tf-status" className="select" value={filters.status} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value })); setPage(1); }}>
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
      </div>

      {loading && <LoadingState label="Loading tests…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No tests found" message="Adjust your search or add a new test to the catalogue." action={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> New test</button> : null} />
          ) : (
            <div className="table-wrap mobile-card-table" role="region" aria-label="Lab tests table" tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Category</th>
                    <th>Sample type</th>
                    <th style={{ textAlign: 'right' }}>Standard price</th>
                    <th style={{ textAlign: 'right' }}>Selling price</th>
                    {canPrice && <th style={{ textAlign: 'right' }}>Margin</th>}
                    {canPrice && <th>Pricing</th>}
                    <th>Turnaround</th>
                    <th>Home collection</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t.id}>
                      <td data-label="Test">
                        <span className="cell-strong">{t.name}</span>
                        <div className="cell-sub">{t.code}{Number(t.is_popular) === 1 ? ' · Popular' : ''}</div>
                      </td>
                      <td data-label="Category">{t.category_name}</td>
                      <td data-label="Sample type">{t.sample_type}</td>
                      <td data-label="Standard price" style={{ textAlign: 'right' }}>
                        {t.standard_amount !== null && t.standard_amount !== undefined ? formatCurrency(t.standard_amount) : '—'}
                      </td>
                      <td data-label="Selling price" style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(t.price)}</td>
                      {canPrice && (
                        <td data-label="Margin" style={{ textAlign: 'right' }}>
                          {t.profit_margin_percent !== null && t.profit_margin_percent !== undefined ? `${Number(t.profit_margin_percent).toFixed(2)}%` : '—'}
                        </td>
                      )}
                      {canPrice && (
                        <td data-label="Pricing">
                          <span className={`pricing-pill pricing-pill-${t.pricing_status === 'valid' ? 'valid' : t.pricing_status === 'below_minimum_margin' ? 'danger' : 'warn'}`}>
                            {t.pricing_status_label}
                          </span>
                        </td>
                      )}
                      <td data-label="Turnaround">~{t.report_turnaround_hours}h</td>
                      <td data-label="Home collection"><StatusBadge status={Number(t.home_collection_available) === 1 ? 'active' : 'inactive'} label={Number(t.home_collection_available) === 1 ? 'Available' : 'Home visit unavailable'} /></td>
                      <td data-label="Status"><StatusBadge status={t.status} /></td>
                      <td data-label="Actions">
                        {canManage && (
                          <div className="table-actions">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(t)}><Pencil size={13} /> Edit</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => { setDeleteError(''); setDeleteTarget(t); }}><Trash2 size={13} /> Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit test' : 'New lab test'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="test-form" className="btn btn-primary" disabled={saving}>
              <FlaskConical size={15} /> {saving ? 'Saving…' : editing ? 'Save test' : 'Create test'}
            </button>
          </>
        }
      >
        <form id="test-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="t-cat">Category *</label>
              <select id="t-cat" name="category_id" className={`select ${errors.category_id ? 'has-error' : ''}`} value={form.category_id} onChange={onChange}>
                <option value="">Select category…</option>
                {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.category_id && <span className="field-error">{errors.category_id}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-code">Test code *</label>
              <input id="t-code" name="code" className={`input ${errors.code ? 'has-error' : ''}`} value={form.code} onChange={onChange} maxLength={40} placeholder="e.g. HEM-002" />
              {errors.code && <span className="field-error">{errors.code}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="t-name">Test name *</label>
              <input id="t-name" name="name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={onChange} maxLength={150} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="t-desc">Description</label>
              <textarea id="t-desc" name="description" className={`textarea ${errors.description ? 'has-error' : ''}`} value={form.description} onChange={onChange} maxLength={5000} />
              {errors.description && <span className="field-error">{errors.description}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="t-what">What this test does</label>
              <textarea id="t-what" name="what_it_does" className={`textarea ${errors.what_it_does ? 'has-error' : ''}`} value={form.what_it_does} onChange={onChange} maxLength={5000} placeholder="Plain-language explanation of what the test measures or checks." />
              {errors.what_it_does && <span className="field-error">{errors.what_it_does}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="t-why">Why this test is done</label>
              <textarea id="t-why" name="why_it_is_done" className={`textarea ${errors.why_it_is_done ? 'has-error' : ''}`} value={form.why_it_is_done} onChange={onChange} maxLength={5000} placeholder="Why a doctor orders this test and what it helps evaluate." />
              {errors.why_it_is_done && <span className="field-error">{errors.why_it_is_done}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="t-how">How this test is done</label>
              <textarea id="t-how" name="how_it_is_done" className={`textarea ${errors.how_it_is_done ? 'has-error' : ''}`} value={form.how_it_is_done} onChange={onChange} maxLength={5000} placeholder="How the sample is collected and analysed, and any method notes." />
              {errors.how_it_is_done && <span className="field-error">{errors.how_it_is_done}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-sample">Sample type *</label>
              <input id="t-sample" name="sample_type" className={`input ${errors.sample_type ? 'has-error' : ''}`} value={form.sample_type} onChange={onChange} maxLength={100} placeholder="e.g. Blood (serum)" />
              {errors.sample_type && <span className="field-error">{errors.sample_type}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-sample-req">Sample requirements (optional)</label>
              <input id="t-sample-req" name="sample_requirements" className={`input ${errors.sample_requirements ? 'has-error' : ''}`} value={form.sample_requirements} onChange={onChange} maxLength={2000} placeholder="e.g. 2 mL serum separator tube" />
              {errors.sample_requirements && <span className="field-error">{errors.sample_requirements}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-tat">Report turnaround (hours) *</label>
              <input id="t-tat" name="report_turnaround_hours" type="number" min="1" max="720" className={`input ${errors.report_turnaround_hours ? 'has-error' : ''}`} value={form.report_turnaround_hours} onChange={onChange} />
              {errors.report_turnaround_hours && <span className="field-error">{errors.report_turnaround_hours}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-status">Status</label>
              <select id="t-status" name="status" className="select" value={form.status} onChange={onChange}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="field span-2">
              <label htmlFor="t-prep">Preparation instructions</label>
              <textarea id="t-prep" name="preparation_instructions" className="textarea" value={form.preparation_instructions} onChange={onChange} maxLength={5000} placeholder="Fasting advice, sample collection notes, etc." />
            </div>
            {canPrice && (
              <div className="field span-2">
                <PricingCalculator value={form} errors={errors} onFieldChange={onPricingFieldChange} disabled={saving} />
              </div>
            )}
            {!canPrice && (
              <div className="field span-2">
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  <span>Pricing fields (Net Amount, Markup, Profit, Margin) are visible to administrators with pricing permission only. Current selling price: {formatCurrency(editing?.price ?? 0)}.</span>
                </div>
              </div>
            )}
            <div className="field">
              <label className="check-row">
                <input type="checkbox" name="home_collection_available" checked={form.home_collection_available} onChange={onChange} /> Home collection available
              </label>
            </div>
            <div className="field">
              <label className="check-row">
                <input type="checkbox" name="is_popular" checked={form.is_popular} onChange={onChange} /> Show as popular test
              </label>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete test"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete test'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>
          Delete <strong>{deleteTarget?.name}</strong> ({deleteTarget?.code})? Existing appointment records keep their snapshot. Tests that belong to an active package cannot be deleted until removed from the package.
        </p>
        {deleteError && <div className="alert alert-error mt-2" role="alert">{deleteError}</div>}
      </Modal>
    </>
  );
}
