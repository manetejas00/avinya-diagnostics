'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Info,
  MinusCircle,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react';
import useApi from '@/hooks/useApi';
import api, { downloadFile, formatCurrency, formatDateTime, getErrorMessage } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/common/States';
import Pagination from '@/components/common/Pagination';

const PRICING_FIELDS = ['net_amount', 'standard_amount', 'markup_percent'];
const UPDATE_FIELD_LABELS = {
  category: 'Category',
  description: 'Description',
  net_amount: 'Net Amount (pricing)',
  standard_amount: 'Standard Amount (pricing)',
  markup_percent: 'Markup % (pricing)',
  sample_type: 'Sample Type',
  sample_requirements: 'Sample Requirements',
  preparation_instructions: 'Preparation Instructions',
  report_turnaround_hours: 'Report Time',
  home_collection_available: 'Home Collection Available',
  status: 'Status',
};
const CLASS_LABELS = { valid: 'Valid', review: 'Requires review', invalid: 'Invalid', duplicate: 'Duplicate' };
const OUTCOME_LABELS = {
  invalid: 'Invalid',
  skipped: 'Skipped',
  failed: 'Failed',
  imported_draft: 'Imported as draft',
  imported_as_new: 'Imported as new',
  updated: 'Updated existing',
};
const STRATEGY_LABELS = { skip: 'Skip Duplicates', update: 'Update Existing Tests', new: 'Import as New' };
const STATUS_BADGE = { completed: 'badge-success', partial: 'badge-warn', failed: 'badge-danger', processing: 'badge-teal' };
const ROWS_PER_PAGE = 25;

function csvEscape(value) {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename, header, rows) {
  const lines = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${lines}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function dupText(row) {
  const dup = row.duplicate;
  if (!dup) return '';
  if (dup.match === 'in_file') {
    return `Duplicate ${dup.field || 'name'} in file (row ${dup.row}) â€” ${dup.existing_code || ''} ${dup.existing_name || ''}`.trim();
  }
  return `${dup.match === 'code' ? 'Code' : 'Name'} match: ${dup.existing_code} â€” ${dup.existing_name}`;
}

function displayCode(row) {
  return row.final_code || row.code || 'â€”';
}

export default function AdminTestImportPage() {
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [strategy, setStrategy] = useState('skip');
  const [updateFields, setUpdateFields] = useState([]);
  const [confirmPricing, setConfirmPricing] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [rowActions, setRowActions] = useState({});
  const [mapping, setMapping] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [importError, setImportError] = useState('');
  const [result, setResult] = useState(null);
  const [rowPage, setRowPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const lastSignature = useRef('');

  const {
    data: history,
    loading: historyLoading,
    error: historyError,
    reload: reloadHistory,
  } = useApi('/admin/tests/import/history', { page: historyPage, per_page: 10 });

  const pricingSelected = updateFields.some((f) => PRICING_FIELDS.includes(f));
  const hasRowUpdate = Object.values(rowActions).includes('update');

  const optionsError = useMemo(() => {
    if (strategy === 'update' && updateFields.length === 0) {
      return 'Select at least one field to update for existing tests.';
    }
    if (hasRowUpdate && updateFields.length === 0) {
      return 'Select at least one field to update (needed for the "Update existing" row action).';
    }
    if (pricingSelected && (strategy === 'update' || hasRowUpdate) && !confirmPricing) {
      return 'Confirm that existing prices may be updated before continuing.';
    }
    if (strategy === 'new' && !confirmNew) {
      return 'Tick the confirmation box to import duplicate rows as new tests.';
    }
    return '';
  }, [strategy, updateFields, hasRowUpdate, pricingSelected, confirmPricing, confirmNew]);

  const buildFormData = useCallback(() => {
    const fd = new FormData();
    fd.append('file', file);
    if (mapping) fd.append('mapping', JSON.stringify(mapping));
    fd.append('strategy', strategy);
    fd.append('update_fields', JSON.stringify(updateFields));
    fd.append('confirm_pricing_update', confirmPricing ? '1' : '0');
    fd.append('confirm_new_duplicates', confirmNew ? '1' : '0');
    fd.append('row_actions', JSON.stringify(rowActions));
    return fd;
  }, [file, mapping, strategy, updateFields, confirmPricing, confirmNew, rowActions]);

  const runPreview = useCallback(async () => {
    if (!file) return;
    setPreviewing(true);
    setPreviewError('');
    try {
      const { data } = await api.post('/admin/tests/import/preview', buildFormData(), { timeout: 120000 });
      const payload = data.data;
      setPreview(payload);
      setMapping((prev) => prev ?? payload.mapping);
      setRowPage(1);
    } catch (err) {
      setPreviewError(getErrorMessage(err, 'Could not validate the uploaded file.'));
    } finally {
      setPreviewing(false);
    }
  }, [file, buildFormData]);

  useEffect(() => {
    if (!file) return undefined;
    if (optionsError) return undefined;
    const signature = JSON.stringify({
      name: file.name,
      size: file.size,
      lastModified: file.lastModified,
      mapping,
      strategy,
      updateFields,
      confirmPricing,
      confirmNew,
      rowActions,
    });
    if (signature === lastSignature.current) return undefined;
    const timer = setTimeout(() => {
      lastSignature.current = signature;
      runPreview();
    }, 250);
    return () => clearTimeout(timer);
  }, [file, mapping, strategy, updateFields, confirmPricing, confirmNew, rowActions, optionsError, runPreview]);

  const onFileChange = (e) => {
    const next = e.target.files?.[0] || null;
    lastSignature.current = '';
    setFile(next);
    setPreview(null);
    setPreviewError('');
    setImportError('');
    setResult(null);
    setMapping(null);
    setRowActions({});
    setRowPage(1);
    setProgressText('');
  };

  const resetImport = () => {
    lastSignature.current = '';
    setFile(null);
    setFileInputKey((k) => k + 1);
    setPreview(null);
    setPreviewError('');
    setImportError('');
    setResult(null);
    setMapping(null);
    setRowActions({});
    setStrategy('skip');
    setUpdateFields([]);
    setConfirmPricing(false);
    setConfirmNew(false);
    setRowPage(1);
    setProgressText('');
  };

  const toggleUpdateField = (field) => {
    setUpdateFields((prev) => (prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]));
    if (PRICING_FIELDS.includes(field)) {
      setConfirmPricing(false);
    }
  };

  const setRowAction = (rowNumber, action) => {
    setRowActions((prev) => ({ ...prev, [String(rowNumber)]: action }));
  };

  const downloadTemplate = async (format) => {
    try {
      await downloadFile('/admin/tests/import/template', `avinya-test-import-template.${format}`, { format });
      toast.success(`Template (${format.toUpperCase()}) downloaded.`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download the template.'));
    }
  };

  const downloadValidationReport = () => {
    if (!preview) return;
    const header = ['Row', 'Status', 'Test Name', 'Test Code', 'Category', 'Net Amount', 'Standard Amount', 'Selling Amount', 'Discount %', 'Profit Margin %', 'Pricing Status', 'Effective Status', 'Errors', 'Warnings', 'Duplicate / Existing Match'];
    const rows = preview.rows.map((r) => [
      r.row,
      CLASS_LABELS[r.classification] || r.classification,
      r.name,
      displayCode(r),
      r.category,
      r.net_amount ?? '',
      r.standard_amount ?? '',
      r.selling_amount,
      r.discount_percent ?? '',
      r.profit_margin_percent ?? '',
      r.pricing_status,
      r.effective_status,
      (r.errors || []).join('; '),
      (r.warnings || []).join('; '),
      dupText(r),
    ]);
    downloadCsv('test-import-validation-report.csv', header, rows);
  };

  const confirmImport = async () => {
    if (!file || !preview || optionsError) return;
    setImporting(true);
    setImportError('');
    setResult(null);
    const stages = ['Uploading fileâ€¦', 'Validating rowsâ€¦', 'Applying pricing rulesâ€¦', 'Saving testsâ€¦', 'Writing import historyâ€¦'];
    let stageIndex = 0;
    setProgressText(stages[0]);
    const timer = setInterval(() => {
      stageIndex = Math.min(stageIndex + 1, stages.length - 1);
      setProgressText(stages[stageIndex]);
    }, 700);
    try {
      const { data } = await api.post('/admin/tests/import', buildFormData(), { timeout: 300000 });
      setResult(data.data);
      toast.success(data.message || 'Import completed.');
      reloadHistory();
    } catch (err) {
      setImportError(getErrorMessage(err, 'The import could not be completed. Existing tests were not changed.'));
      reloadHistory();
    } finally {
      clearInterval(timer);
      setImporting(false);
      setProgressText('');
    }
  };

  const downloadImportReport = async (importId, filename) => {
    try {
      await downloadFile(`/admin/tests/import/${importId}/errors`, filename || `test-import-${importId}-report.csv`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download the import report.'));
    }
  };

  const previewRows = preview?.rows || [];
  const totalRowPages = Math.max(1, Math.ceil(previewRows.length / ROWS_PER_PAGE));
  const visibleRows = previewRows.slice((rowPage - 1) * ROWS_PER_PAGE, rowPage * ROWS_PER_PAGE);
  const summary = preview?.summary || null;

  return (
    <>
      <div className="breadcrumb-dark">
        <Link to="/admin/tests">Lab Tests</Link> / <span>Import Tests</span>
      </div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Import tests</h1>
          <p className="page-sub">
            Bulk import diagnostic tests from a CSV or Excel (.xlsx) file. Every row is validated and priced by the
            server before anything is saved â€” duplicates are shown separately and never overwritten without confirmation.
          </p>
        </div>
        <div className="head-actions">
          <Link to="/admin/tests" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> Back to lab tests</Link>
        </div>
      </div>

      {/* Step 1 â€” upload & options */}
      <div className="panel">
        <div className="panel-head">
          <h2><Upload size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />1. Upload file</h2>
          <div className="import-template-links">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadTemplate('csv')}>
              <FileText size={14} /> CSV template
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadTemplate('xlsx')}>
              <FileSpreadsheet size={14} /> Excel template
            </button>
          </div>
        </div>
        <div className="panel-body">
          <div className="import-upload-row">
            <div className="field" style={{ flex: '1 1 300px' }}>
              <label htmlFor="import-file">Test file (.csv or .xlsx) *</label>
              <input
                key={fileInputKey}
                id="import-file"
                type="file"
                className="input"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={onFileChange}
                disabled={importing}
              />
              <span className="hint">
                First row must contain the column headers. Maximum 5 MB and 5000 rows per import. Rows whose Test Name
                starts with <code>[EXAMPLE]</code> are ignored automatically.
              </span>
            </div>
            {file && (
              <div className="import-file-chip">
                <FileSpreadsheet size={15} />
                <span>{file.name}</span>
                <span className="small-muted">({Math.max(1, Math.round(file.size / 1024))} KB)</span>
              </div>
            )}
          </div>

          <div className="alert alert-info" style={{ marginTop: '1rem' }}>
            <div className="alert-icon"><Info size={18} /></div>
            <div>
              <p className="alert-title" style={{ marginBottom: 6 }}>Pricing formulas</p>
              <div className="small-muted" style={{ display: 'grid', gap: 4 }}>
                <div><strong>Tests (import / admin):</strong> Selling Amount = Net Amount Ã— (1 + Markup % Ã· 100). Default markup 50%. Profit = Selling Amount âˆ’ Net Amount. Gross margin = (Profit Ã· Selling Amount) Ã— 100. Minimum gross margin to save/publish: 20%.</div>
                <div><strong>Discount (display):</strong> Discount = Standard Amount âˆ’ Selling Amount; Discount % = (Discount Ã· Standard Amount) Ã— 100 (when Standard Amount is greater than 0).</div>
                <div><strong>Packages (admin):</strong> Package Price = Sum of included active test selling prices Ã— 0.90 (10% discount), rounded to 2 decimals. Draft packages have no public price.</div>
              </div>
            </div>
          </div>

          <div className="form-section-title" style={{ marginTop: '1rem' }}>If a row matches an existing test (Test Code or Test Name)</div>
          <div className="radio-group import-strategies">
            {['skip', 'update', 'new'].map((value) => (
              <label key={value} className={`radio-card ${strategy === value ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="import_strategy"
                  value={value}
                  checked={strategy === value}
                  disabled={importing}
                  onChange={() => setStrategy(value)}
                />
                <div>
                  <div className="rc-title">{STRATEGY_LABELS[value]}</div>
                  <div className="rc-desc">
                    {value === 'skip' && 'Keep existing tests completely unchanged; duplicate rows are skipped.'}
                    {value === 'update' && 'Update only the fields you select below on the matched existing test.'}
                    {value === 'new' && 'Create a new test for genuinely different items â€” needs explicit confirmation.'}
                  </div>
                </div>
              </label>
            ))}
          </div>

          {strategy === 'update' && (
            <div className="import-update-fields">
              <div className="section-label">Fields allowed to update on existing tests</div>
              <div className="import-field-grid">
                {Object.entries(UPDATE_FIELD_LABELS).map(([field, label]) => (
                  <label key={field} className="check-row">
                    <input
                      type="checkbox"
                      checked={updateFields.includes(field)}
                      onChange={() => toggleUpdateField(field)}
                      disabled={importing}
                    />
                    {label}
                  </label>
                ))}
              </div>
              {pricingSelected && (
                <label className="check-row import-confirm-row">
                  <input
                    type="checkbox"
                    checked={confirmPricing}
                    onChange={(e) => setConfirmPricing(e.target.checked)}
                    disabled={importing}
                  />
                  <strong>I confirm existing prices (Net / Standard / Markup) may be recalculated and overwritten for matched tests.</strong>
                </label>
              )}
              <p className="small-muted" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
                Empty cells in the file never clear existing values. Test Name and Test Code are identifiers and are never changed by an update import.
              </p>
            </div>
          )}

          {strategy === 'new' && (
            <label className="check-row import-confirm-row">
              <input
                type="checkbox"
                checked={confirmNew}
                onChange={(e) => setConfirmNew(e.target.checked)}
                disabled={importing}
              />
              <strong>I confirm these duplicate rows are genuinely different tests and may be created as new tests.</strong>
            </label>
          )}

          {optionsError && file && (
            <div className="alert alert-warn" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
              <AlertTriangle size={16} style={{ flex: 'none', marginTop: 2 }} />
              <span>{optionsError}</span>
            </div>
          )}
          {previewError && (
            <div className="alert alert-error" style={{ marginTop: '0.8rem', marginBottom: 0 }} role="alert">
              <XCircle size={16} style={{ flex: 'none', marginTop: 2 }} />
              <span>{previewError}</span>
            </div>
          )}
          {previewing && (
            <div className="import-previewing"><RefreshCw size={14} className="spin" /> Validating fileâ€¦</div>
          )}
        </div>
      </div>

      {/* Import result */}
      {result && (
        <div className="panel import-result-panel">
          <div className="panel-head">
            <h2><CheckCircle2 size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />Import #{result.import_id} result</h2>
            <span className={`badge ${STATUS_BADGE[result.status] || 'badge-teal'}`}>
              {result.status === 'completed' ? 'Completed' : result.status === 'partial' ? 'Completed with errors' : 'Failed'}
            </span>
          </div>
          <div className="panel-body">
            <div className="stat-grid import-summary-grid">
              <div className="import-summary-card"><span>File</span><strong>{result.filename}</strong></div>
              <div className="import-summary-card"><span>Total rows</span><strong>{result.total_rows}</strong></div>
              <div className="import-summary-card ok"><span>Successfully imported</span><strong>{result.imported_count}</strong></div>
              <div className="import-summary-card info"><span>Updated records</span><strong>{result.updated_count}</strong></div>
              <div className="import-summary-card muted"><span>Skipped records</span><strong>{result.skipped_count}</strong></div>
              <div className="import-summary-card bad"><span>Failed records</span><strong>{result.failed_count}</strong></div>
              <div className="import-summary-card"><span>Categories created</span><strong>{result.categories_created}</strong></div>
              <div className="import-summary-card"><span>Example rows ignored</span><strong>{result.example_rows_ignored}</strong></div>
            </div>
            <div className="form-actions" style={{ marginTop: '1rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => downloadImportReport(result.import_id, `test-import-${result.import_id}-report.csv`)}>
                <Download size={15} /> Download error report (CSV)
              </button>
              <Link to="/admin/tests" className="btn btn-ghost">View lab tests</Link>
              <button type="button" className="btn btn-ghost" onClick={resetImport}>Start another import</button>
            </div>
            {result.error_rows_total > 0 && (
              <div className="import-errors-list">
                <div className="section-label" style={{ marginTop: '1rem' }}>
                  Rows needing attention ({result.error_rows_total}{result.error_rows_total > result.error_rows.length ? `, showing first ${result.error_rows.length}` : ''})
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Row</th><th>Outcome</th><th>Test</th><th>Errors</th><th>Warnings / match</th></tr>
                    </thead>
                    <tbody>
                      {result.error_rows.map((er) => (
                        <tr key={`${er.row}-${er.outcome}`}>
                          <td>{er.row}</td>
                          <td><span className={`import-pill import-pill-${er.outcome === 'failed' || er.outcome === 'invalid' ? 'invalid' : er.outcome === 'skipped' ? 'duplicate' : 'review'}`}>{OUTCOME_LABELS[er.outcome] || er.outcome}</span></td>
                          <td><span className="cell-strong">{er.name || 'â€”'}</span><div className="cell-sub">{er.code || 'â€”'}</div></td>
                          <td>{(er.errors || []).join(' ') || 'â€”'}</td>
                          <td>{(er.warnings || []).join(' ')}{er.duplicate_match ? ` ${er.duplicate_match}` : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 2 â€” preview */}
      {preview && !result && (
        <>
          <div className="panel">
            <div className="panel-head">
              <h2><FileSpreadsheet size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />2. Preview &amp; validation</h2>
              <div className="import-preview-meta small-muted">
                {preview.file.filename} Â· {preview.file.file_type.toUpperCase()} Â· {preview.summary.total_uploaded} data rows
                {preview.summary.example_rows_ignored > 0 ? ` Â· ${preview.summary.example_rows_ignored} example row(s) ignored` : ''}
              </div>
            </div>
            <div className="panel-body">
              <div className="import-summary-grid stat-grid">
                <div className="import-summary-card"><span>Total Uploaded</span><strong>{summary.total_uploaded}</strong></div>
                <div className="import-summary-card ok"><span>Valid New Tests</span><strong>{summary.valid_new}</strong></div>
                <div className="import-summary-card info"><span>Existing Duplicates</span><strong>{summary.existing_duplicates}</strong></div>
                <div className="import-summary-card bad"><span>Invalid Records</span><strong>{summary.invalid_records}</strong></div>
                <div className="import-summary-card review"><span>Missing Net Amount</span><strong>{summary.missing_net_amount}</strong></div>
                <div className="import-summary-card review"><span>Missing Standard Amount</span><strong>{summary.missing_standard_amount}</strong></div>
                <div className="import-summary-card bad"><span>Below Minimum Margin</span><strong>{summary.below_minimum_margin}</strong></div>
                <div className="import-summary-card ok"><span>Ready to Import</span><strong>{summary.ready_to_import}</strong></div>
              </div>

              <div className="import-legend" aria-label="Status legend">
                <span className="import-pill import-pill-valid"><CheckCircle2 size={12} /> Valid</span>
                <span className="import-pill import-pill-review"><AlertTriangle size={12} /> Requires review (draft)</span>
                <span className="import-pill import-pill-invalid"><XCircle size={12} /> Invalid</span>
                <span className="import-pill import-pill-duplicate"><MinusCircle size={12} /> Duplicate / skipped</span>
                <span className="small-muted">
                  Duplicates â†’ skip {summary.duplicates_skip} Â· update {summary.duplicates_update} Â· import as new {summary.duplicates_new}
                </span>
              </div>

              {/* Column mapping */}
              <details className="import-mapping" open={!mappingMatchesTemplate(preview)}>
                <summary>Column mapping ({Object.values(mapping || preview.mapping || {}).filter((v) => v !== null && v !== undefined).length} of {preview.fields.length} fields mapped)</summary>
                <div className="import-mapping-grid">
                  {preview.fields.map((f) => (
                    <div className="field" key={f.key}>
                      <label htmlFor={`map-${f.key}`}>
                        {f.label} {f.required ? '*' : ''}{f.calculated ? ' (calculated)' : ''}
                      </label>
                      <select
                        id={`map-${f.key}`}
                        className="select"
                        value={(mapping || preview.mapping || {})[f.key] === null || (mapping || preview.mapping || {})[f.key] === undefined ? '' : String((mapping || preview.mapping)[f.key])}
                        onChange={(e) => {
                          const value = e.target.value === '' ? null : Number(e.target.value);
                          setMapping((prev) => ({ ...(prev || preview.mapping || {}), [f.key]: value }));
                        }}
                        disabled={importing}
                      >
                        <option value="">â€” Not mapped â€”</option>
                        {preview.headers.map((header, idx) => (
                          <option key={`${f.key}-${idx}`} value={idx}>{header || `Column ${idx + 1}`}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                <p className="small-muted" style={{ marginBottom: 0 }}>
                  Changing a mapping re-validates the file automatically. The first row of the file is treated as the header row.
                </p>
              </details>

              <div className="import-preview-actions">
                <button type="button" className="btn btn-secondary" onClick={downloadValidationReport}>
                  <Download size={15} /> Download validation report (CSV)
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={confirmImport}
                  disabled={importing || previewing || Boolean(optionsError) || summary.ready_to_import === 0}
                >
                  <Upload size={15} /> {importing ? (progressText || 'Importingâ€¦') : `Confirm import (${summary.ready_to_import} record${summary.ready_to_import === 1 ? '' : 's'})`}
                </button>
              </div>
              {importing && (
                <div className="import-progress" role="status" aria-live="polite">
                  <RefreshCw size={14} className="spin" /> {progressText || 'Importingâ€¦'}
                </div>
              )}
              {importError && <div className="alert alert-error" role="alert" style={{ marginTop: '0.8rem' }}>{importError}</div>}
            </div>
          </div>

          <div className="table-wrap import-preview-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Status</th>
                  <th>Test</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'right' }}>Net</th>
                  <th style={{ textAlign: 'right' }}>Standard</th>
                  <th style={{ textAlign: 'right' }}>Selling (calc.)</th>
                  <th style={{ textAlign: 'right' }}>Margin</th>
                  <th>Final status</th>
                  <th>Duplicate action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r) => {
                  const isDup = r.classification === 'duplicate';
                  const inFile = r.duplicate?.match === 'in_file';
                  const currentAction = rowActions[String(r.row)] || strategy;
                  return (
                    <tr key={r.row} className={`import-row-${r.classification}`}>
                      <td>{r.row}</td>
                      <td>
                        <span className={`import-pill import-pill-${r.classification}`}>
                          {r.classification === 'valid' && <CheckCircle2 size={12} />}
                          {r.classification === 'review' && <AlertTriangle size={12} />}
                          {r.classification === 'invalid' && <XCircle size={12} />}
                          {r.classification === 'duplicate' && <MinusCircle size={12} />}
                          {CLASS_LABELS[r.classification]}
                        </span>
                      </td>
                      <td style={{ minWidth: 200 }}>
                        <span className="cell-strong">{r.name || 'â€”'}</span>
                        <div className="cell-sub">
                          {displayCode(r)}{r.code_generated ? ' (generated)' : ''}
                          {r.sample_type ? ` Â· ${r.sample_type}` : ''}
                        </div>
                      </td>
                      <td>{r.category}</td>
                      <td style={{ textAlign: 'right' }}>{r.net_amount !== null && r.net_amount !== undefined ? formatCurrency(r.net_amount) : 'â€”'}</td>
                      <td style={{ textAlign: 'right' }}>{r.standard_amount !== null && r.standard_amount !== undefined ? formatCurrency(r.standard_amount) : 'â€”'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(r.selling_amount)}</td>
                      <td style={{ textAlign: 'right' }}>{r.profit_margin_percent !== null && r.profit_margin_percent !== undefined ? `${Number(r.profit_margin_percent).toFixed(2)}%` : 'â€”'}</td>
                      <td>
                        <span className="badge badge-neutral">{r.effective_status}</span>
                        <div className="cell-sub">{r.pricing_status}</div>
                      </td>
                      <td style={{ minWidth: 150 }}>
                        {isDup ? (
                          <select
                            className="select select-sm"
                            value={currentAction}
                            onChange={(e) => setRowAction(r.row, e.target.value)}
                            disabled={importing}
                            aria-label={`Action for duplicate row ${r.row}`}
                          >
                            <option value="skip">Skip duplicate</option>
                            {!inFile && <option value="update">Update existing</option>}
                            <option value="new">Import as new</option>
                          </select>
                        ) : 'â€”'}
                      </td>
                      <td style={{ minWidth: 240 }}>
                        {r.classification === 'duplicate' && <div className="cell-sub">{dupText(r)}</div>}
                        {(r.errors || []).map((err, i) => <div key={`e-${i}`} className="import-detail-error">{err}</div>)}
                        {(r.warnings || []).map((w, i) => <div key={`w-${i}`} className="import-detail-warning">{w}</div>)}
                        {r.classification === 'valid' && (r.warnings || []).length === 0 && <span className="small-muted">Ready</span>}
                      </td>
                    </tr>
                  );
                })}
                {visibleRows.length === 0 && (
                  <tr><td colSpan={11} className="table-empty">No rows found in this file.</td></tr>
                )}
              </tbody>
            </table>
            {totalRowPages > 1 && (
              <div className="import-row-pager">
                <span className="small-muted">Showing {(rowPage - 1) * ROWS_PER_PAGE + 1}â€“{Math.min(rowPage * ROWS_PER_PAGE, previewRows.length)} of {previewRows.length} rows</span>
                <div className="pagination-btns">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={rowPage <= 1} onClick={() => setRowPage((p) => p - 1)}>Previous</button>
                  <span className="small-muted">Page {rowPage} / {totalRowPages}</span>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={rowPage >= totalRowPages} onClick={() => setRowPage((p) => p + 1)}>Next</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Step 3 â€” history */}
      <div className="panel">
        <div className="panel-head">
          <h2><History size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />Import history</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reloadHistory} disabled={historyLoading}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          {historyLoading && <LoadingState label="Loading import historyâ€¦" />}
          {historyError && <ErrorState error={historyError} onRetry={reloadHistory} />}
          {!historyLoading && !historyError && history && (
            <>
              <div className="table-wrap" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                <table className="data-table import-history-table">
                  <thead>
                    <tr>
                      <th>Import ID</th>
                      <th>File name</th>
                      <th>Uploaded by</th>
                      <th>Upload date</th>
                      <th style={{ textAlign: 'right' }}>Total rows</th>
                      <th style={{ textAlign: 'right' }}>Imported</th>
                      <th style={{ textAlign: 'right' }}>Updated</th>
                      <th style={{ textAlign: 'right' }}>Skipped</th>
                      <th style={{ textAlign: 'right' }}>Failed</th>
                      <th>Import status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {history.items.length === 0 && (
                      <tr><td colSpan={11} className="table-empty">No imports have been run yet.</td></tr>
                    )}
                    {history.items.map((row) => (
                      <tr key={row.id}>
                        <td className="cell-strong">#{row.id}</td>
                        <td>
                          <span className="cell-strong">{row.filename}</span>
                          <div className="cell-sub">{row.file_type.toUpperCase()} Â· {STRATEGY_LABELS[row.duplicate_strategy] || row.duplicate_strategy}</div>
                        </td>
                        <td>{row.uploaded_by_name || 'â€”'}</td>
                        <td>{formatDateTime(row.created_at)}</td>
                        <td style={{ textAlign: 'right' }}>{row.total_rows}</td>
                        <td style={{ textAlign: 'right' }}>{row.imported_count}</td>
                        <td style={{ textAlign: 'right' }}>{row.updated_count}</td>
                        <td style={{ textAlign: 'right' }}>{row.skipped_count}</td>
                        <td style={{ textAlign: 'right' }}>{row.failed_count}</td>
                        <td><span className={`badge ${STATUS_BADGE[row.status] || 'badge-neutral'}`}>{row.status_label}</span></td>
                        <td>
                          {row.has_errors ? (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadImportReport(row.id, `test-import-${row.id}-report.csv`)}>
                              <Download size={13} /> Report
                            </button>
                          ) : <span className="small-muted">â€”</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={history.pagination} onPageChange={setHistoryPage} />
            </>
          )}
        </div>
      </div>

      <div className="alert alert-info" style={{ marginTop: '1rem' }}>
        <Info size={16} style={{ flex: 'none', marginTop: 2 }} />
        <span>
          Import safety: rows are validated on the server, pricing is always recalculated by the pricing service (uploaded
          selling/discount values are ignored), every insert/update runs through the existing test services in its own
          transaction, and invalid rows are reported without touching existing tests.
        </span>
      </div>
    </>
  );
}

function mappingMatchesTemplate(preview) {
  const m = preview?.mapping || {};
  return preview?.fields?.every((f) => {
    const idx = m[f.key];
    if (idx === null || idx === undefined) return false;
    return (preview.headers[idx] || '').trim().toLowerCase() === f.label.toLowerCase();
  });
}
