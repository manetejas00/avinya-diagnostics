'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { IndianRupee, Pencil, Search, X } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { formatCurrency, getErrorMessage, getFieldErrors } from '@/lib/api';
import { computePricing, markupFromSelling, sellingFromMarkup, MIN_PROFIT_MARGIN_PERCENT } from '@/lib/pricing';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import Pagination from '@/components/common/Pagination';
import Modal from '@/components/common/Modal';
import PricingCalculator from '@/components/common/PricingCalculator';

const STATUS_CLASS = {
  valid: 'valid',
  below_minimum_margin: 'danger',
  incomplete: 'warn',
};

export default function AdminPricingPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('pricing.manage');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', pricing_status: '', no_discount: '', above_standard: '', sort: 'margin_asc' });
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useApi('/admin/tests', {
    search: filters.search,
    pricing_status: filters.pricing_status || undefined,
    no_discount: filters.no_discount || undefined,
    above_standard: filters.above_standard || undefined,
    sort: filters.sort,
    page,
    per_page: 15,
  });

  const [selected, setSelected] = useState([]);
  const [bulkMarkup, setBulkMarkup] = useState('50');
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({ net_amount: '', standard_amount: '', markup_percent: 50, selling_amount: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleSelected = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    const ids = (data?.items || []).map((t) => t.id);
    setSelected((prev) => (ids.every((id) => prev.includes(id)) ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]))));
  };

  const applyBulk = async () => {
    if (selected.length === 0) {
      toast.error('Select at least one test.');
      return;
    }
    const markup = Number(bulkMarkup);
    if (bulkMarkup === '' || Number.isNaN(markup) || markup < 0 || markup > 1000) {
      toast.error('Enter a valid markup percentage.');
      return;
    }
    setBulkSaving(true);
    setBulkResult(null);
    try {
      const { data: res } = await api.post('/admin/tests/bulk-pricing', { ids: selected, markup_percent: markup });
      setBulkResult(res.data);
      toast.success(res.message || 'Pricing updated.');
      setSelected([]);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update pricing.'));
    } finally {
      setBulkSaving(false);
    }
  };

  const openEdit = (test) => {
    setEditTarget(test);
    setForm({
      net_amount: test.net_amount ?? '',
      standard_amount: test.standard_amount ?? '',
      markup_percent: test.markup_percent ?? 50,
      selling_amount: test.selling_amount ?? test.price ?? '',
    });
    setErrors({});
    setFormError('');
  };

  const onFieldChange = (field, value) => {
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
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const savePricing = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    const calc = computePricing(form);
    const errs = {};
    if (calc.status === 'below_minimum_margin') {
      const msg = `Profit margin is ${calc.margin.toFixed(2)}%, below the minimum ${MIN_PROFIT_MARGIN_PERCENT}%. Increase the markup or selling amount.`;
      errs.selling_amount = msg;
      errs.markup_percent = msg;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setFormError('');
    try {
      await api.put(`/admin/tests/${editTarget.id}`, {
        net_amount: form.net_amount === '' ? null : Number(form.net_amount),
        standard_amount: form.standard_amount === '' ? null : Number(form.standard_amount),
        markup_percent: Number(form.markup_percent),
        selling_amount: form.selling_amount === '' ? 0 : Number(form.selling_amount),
      });
      toast.success('Pricing updated.');
      setEditTarget(null);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const hasFilters = Boolean(filters.search || filters.pricing_status || filters.no_discount || filters.above_standard);
  const clearFilters = () => {
    setFilters({ search: '', pricing_status: '', no_discount: '', above_standard: '', sort: filters.sort });
    setSearchInput('');
    setPage(1);
  };
  const allIds = (data?.items || []).map((t) => t.id);
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.includes(id));

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pricing &amp; margin report</h1>
          <p className="page-sub">
            Net amount, standard amount, selling amount, customer discount, profit and margin for every test.
            Default markup is 50% and every published test must keep at least a {MIN_PROFIT_MARGIN_PERCENT}% gross margin.
          </p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form
            className="filters-row"
            onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, search: searchInput.trim() })); setPage(1); }}
          >
            <div className="search-box" style={{ flex: '1 1 240px' }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Search tests by name or codeâ€¦"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search tests"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="pf-status">Pricing status</label>
              <select
                id="pf-status"
                className="select"
                value={filters.pricing_status}
                onChange={(e) => { setFilters((f) => ({ ...f, pricing_status: e.target.value })); setPage(1); }}
              >
                <option value="">All pricing</option>
                <option value="valid">Valid pricing</option>
                <option value="below_minimum_margin">Below 20% margin</option>
                <option value="incomplete">Incomplete (no cost)</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="pf-discount">Customer discount</label>
              <select
                id="pf-discount"
                className="select"
                value={filters.no_discount}
                onChange={(e) => { setFilters((f) => ({ ...f, no_discount: e.target.value })); setPage(1); }}
              >
                <option value="">Any</option>
                <option value="1">No customer discount</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="pf-above">Selling vs standard</label>
              <select
                id="pf-above"
                className="select"
                value={filters.above_standard}
                onChange={(e) => { setFilters((f) => ({ ...f, above_standard: e.target.value })); setPage(1); }}
              >
                <option value="">Any</option>
                <option value="1">Selling above standard</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="pf-sort">Sort</label>
              <select
                id="pf-sort"
                className="select"
                value={filters.sort}
                onChange={(e) => { setFilters((f) => ({ ...f, sort: e.target.value })); setPage(1); }}
              >
                <option value="margin_asc">Margin: low to high</option>
                <option value="margin_desc">Margin: high to low</option>
                <option value="discount_desc">Discount: high to low</option>
                <option value="name">Name (Aâ€“Z)</option>
                <option value="price_asc">Selling: low to high</option>
                <option value="price_desc">Selling: high to low</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            {hasFilters && <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>}
          </form>
        </div>
      </div>

      {canManage && (
        <div className="panel">
          <div className="panel-body">
            <div className="bulk-bar">
              <span className="bulk-bar-label"><IndianRupee size={15} /> <strong>{selected.length}</strong> selected</span>
              <div className="field" style={{ margin: 0 }}>
                <label className="field-label" htmlFor="bulk-markup">Set markup % for selected</label>
                <input
                  id="bulk-markup"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1000"
                  className="input"
                  style={{ width: 140 }}
                  value={bulkMarkup}
                  onChange={(e) => setBulkMarkup(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-primary" onClick={applyBulk} disabled={bulkSaving || selected.length === 0}>
                {bulkSaving ? 'Applyingâ€¦' : 'Apply markup'}
              </button>
              {selected.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected([])}>
                  <X size={13} /> Clear selection
                </button>
              )}
              <span className="small-muted">
                Tests without a Net Amount, or where the new margin would fall below 20%, are skipped and reported.
              </span>
            </div>
            {bulkResult && (
              <div className="alert alert-info" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
                <span>
                  Updated {bulkResult.updated_count} test(s). Skipped {bulkResult.skipped_count}.
                  {bulkResult.skipped?.length > 0 && (
                    <> Skipped: {bulkResult.skipped.map((s) => `${s.code || `#${s.id}`} (${s.reason})`).join('; ')}.</>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {loading && <LoadingState label="Loading pricing reportâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="No tests match these filters" message="Adjust or clear the pricing filters to see more tests." />
          ) : (
            <div className="table-wrap">
              <table className="data-table pricing-table">
                <thead>
                  <tr>
                    {canManage && (
                      <th style={{ width: 34 }}>
                        <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all tests on this page" />
                      </th>
                    )}
                    <th>Test name</th>
                    <th style={{ textAlign: 'right' }}>Net amount</th>
                    <th style={{ textAlign: 'right' }}>Standard amount</th>
                    <th style={{ textAlign: 'right' }}>Selling amount</th>
                    <th style={{ textAlign: 'right' }}>Discount %</th>
                    <th style={{ textAlign: 'right' }}>Profit amount</th>
                    <th style={{ textAlign: 'right' }}>Profit margin</th>
                    <th>Pricing status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t.id}>
                      {canManage && (
                        <td>
                          <input
                            type="checkbox"
                            checked={selected.includes(t.id)}
                            onChange={() => toggleSelected(t.id)}
                            aria-label={`Select ${t.name}`}
                          />
                        </td>
                      )}
                      <td>
                        <span className="cell-strong">{t.name}</span>
                        <div className="cell-sub">{t.code} Â· {t.category_name}</div>
                      </td>
                      <td style={{ textAlign: 'right' }}>{t.net_amount !== null && t.net_amount !== undefined ? formatCurrency(t.net_amount) : 'â€”'}</td>
                      <td style={{ textAlign: 'right' }}>{t.standard_amount !== null && t.standard_amount !== undefined ? formatCurrency(t.standard_amount) : 'â€”'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(t.price)}</td>
                      <td style={{ textAlign: 'right' }}>
                        {t.discount_percent !== null && t.discount_percent !== undefined ? `${Number(t.discount_percent).toFixed(2)}%` : 'â€”'}
                      </td>
                      <td style={{ textAlign: 'right' }}>{t.profit_amount !== null && t.profit_amount !== undefined ? formatCurrency(t.profit_amount) : 'â€”'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {t.profit_margin_percent !== null && t.profit_margin_percent !== undefined ? `${Number(t.profit_margin_percent).toFixed(2)}%` : 'â€”'}
                      </td>
                      <td>
                        <span className={`pricing-pill pricing-pill-${STATUS_CLASS[t.pricing_status] || 'warn'}`}>
                          {t.pricing_status_label}
                        </span>
                      </td>
                      <td>
                        {canManage && (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(t)}>
                            <Pencil size={13} /> Edit pricing
                          </button>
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
        open={Boolean(editTarget)}
        onClose={() => !saving && setEditTarget(null)}
        title={editTarget ? `Edit pricing â€” ${editTarget.name}` : 'Edit pricing'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditTarget(null)} disabled={saving}>Cancel</button>
            <button type="submit" form="pricing-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Savingâ€¦' : 'Save pricing'}
            </button>
          </>
        }
      >
        {editTarget && (
          <form id="pricing-form" onSubmit={savePricing} noValidate>
            {formError && <div className="alert alert-error" role="alert">{formError}</div>}
            <PricingCalculator value={form} errors={errors} onFieldChange={onFieldChange} disabled={saving} />
          </form>
        )}
      </Modal>
    </>
  );
}
