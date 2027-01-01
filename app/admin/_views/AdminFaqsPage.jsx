'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { HelpCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/States';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/common/Modal';

const emptyFaq = { question: '', answer: '', category: '', sort_order: 0, status: 'active' };

export default function AdminFaqsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('settings.manage');
  const { data: faqs, loading, error, reload } = useApi('/admin/faqs');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyFaq);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyFaq, sort_order: (faqs?.length || 0) + 1 });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (faq) => {
    setEditing(faq);
    setForm({
      question: faq.question,
      answer: faq.answer,
      category: faq.category || '',
      sort_order: faq.sort_order,
      status: faq.status,
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.question.trim()) errs.question = 'Question is required.';
    if (!form.answer.trim()) errs.answer = 'Answer is required.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        question: form.question.trim(),
        answer: form.answer.trim(),
        category: form.category.trim() || undefined,
        sort_order: Number(form.sort_order) || 0,
        status: form.status,
      };
      if (editing) await api.put(`/admin/faqs/${editing.id}`, payload);
      else await api.post('/admin/faqs', payload);
      toast.success(editing ? 'FAQ updated.' : 'FAQ created.');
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
    try {
      await api.delete(`/admin/faqs/${deleteTarget.id}`);
      toast.success('FAQ deleted.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">FAQs</h1>
          <p className="page-sub">Manage the frequently asked questions shown on the public website.</p>
        </div>
        <div className="head-actions">
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New FAQ</button>}
        </div>
      </div>

      {loading && <LoadingState label="Loading FAQsâ€¦" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && faqs && (
        <>
          {faqs.length === 0 ? (
            <EmptyState title="No FAQs yet" message="Add questions and answers to help patients before they book." action={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>New FAQ</button> : null} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Question &amp; answer</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {faqs.map((faq) => (
                    <tr key={faq.id}>
                      <td>{faq.sort_order}</td>
                      <td style={{ maxWidth: 520 }}>
                        <span className="cell-strong">{faq.question}</span>
                        <div className="cell-sub">{faq.answer}</div>
                      </td>
                      <td>{faq.category ? <span className="badge badge-teal">{faq.category}</span> : 'â€”'}</td>
                      <td><StatusBadge status={faq.status} /></td>
                      <td>
                        {canManage && (
                          <div className="table-actions">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(faq)}><Pencil size={13} /> Edit</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(faq)}><Trash2 size={13} /> Delete</button>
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
        title={editing ? 'Edit FAQ' : 'New FAQ'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="faq-form" className="btn btn-primary" disabled={saving}>
              <HelpCircle size={15} /> {saving ? 'Savingâ€¦' : editing ? 'Save FAQ' : 'Create FAQ'}
            </button>
          </>
        }
      >
        <form id="faq-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="fq-q">Question *</label>
              <input id="fq-q" className={`input ${errors.question ? 'has-error' : ''}`} value={form.question} onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))} maxLength={255} />
              {errors.question && <span className="field-error">{errors.question}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="fq-a">Answer *</label>
              <textarea id="fq-a" className={`textarea ${errors.answer ? 'has-error' : ''}`} style={{ minHeight: 140 }} value={form.answer} onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))} maxLength={5000} />
              {errors.answer && <span className="field-error">{errors.answer}</span>}
            </div>
            <div className="field">
              <label htmlFor="fq-cat">Category</label>
              <input id="fq-cat" className="input" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} maxLength={100} placeholder="e.g. Booking, Reports, Payments" />
            </div>
            <div className="field">
              <label htmlFor="fq-order">Sort order</label>
              <input id="fq-order" type="number" className="input" value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="fq-status">Status</label>
              <select id="fq-status" className="select" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete FAQ"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deletingâ€¦' : 'Delete FAQ'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>Delete the FAQ <strong>â€œ{deleteTarget?.question}â€</strong>?</p>
      </Modal>
    </>
  );
}
