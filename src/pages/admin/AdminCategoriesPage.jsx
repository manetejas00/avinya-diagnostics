import { useState } from 'react';
import toast from 'react-hot-toast';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage, getFieldErrors } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { CatalogueTabs } from './AdminTestsPage';

const emptyCategory = { name: '', slug: '', description: '', status: 'active', sort_order: 0 };

export default function AdminCategoriesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('tests.manage');
  const { data: categories, loading, error, reload } = useApi('/admin/categories');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCategory);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(emptyCategory);
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      status: cat.status,
      sort_order: cat.sort_order,
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Category name is required.' });
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || undefined,
        status: form.status,
        sort_order: Number(form.sort_order) || 0,
      };
      if (editing) await api.put(`/admin/categories/${editing.id}`, payload);
      else await api.post('/admin/categories', payload);
      toast.success(editing ? 'Category updated.' : 'Category created.');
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
      await api.delete(`/admin/categories/${deleteTarget.id}`);
      toast.success('Category deleted.');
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
          <h1 className="page-title">Test categories</h1>
          <p className="page-sub">Organise the test catalogue into laboratory disciplines.</p>
        </div>
        <div className="head-actions">
          {canManage && <button type="button" className="btn btn-primary" onClick={openNew}><Plus size={15} /> New category</button>}
        </div>
      </div>

      <CatalogueTabs active="categories" />

      {loading && <LoadingState label="Loading categories…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && categories && (
        <>
          {categories.length === 0 ? (
            <EmptyState title="No categories yet" message="Create a category before adding tests." action={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>New category</button> : null} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Slug</th>
                    <th>Tests</th>
                    <th>Sort order</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <span className="cell-strong">{cat.name}</span>
                        {cat.description && <div className="cell-sub">{cat.description}</div>}
                      </td>
                      <td className="mono">{cat.slug}</td>
                      <td>{cat.test_count}</td>
                      <td>{cat.sort_order}</td>
                      <td><StatusBadge status={cat.status} /></td>
                      <td>
                        {canManage && (
                          <div className="table-actions">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(cat)}><Pencil size={13} /> Edit</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => { setDeleteError(''); setDeleteTarget(cat); }}><Trash2 size={13} /> Delete</button>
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
        title={editing ? 'Edit category' : 'New test category'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="category-form" className="btn btn-primary" disabled={saving}>
              <FolderTree size={15} /> {saving ? 'Saving…' : editing ? 'Save category' : 'Create category'}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={save} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="c-name">Name *</label>
              <input id="c-name" name="name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={onChange} maxLength={120} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="c-slug">Slug (optional)</label>
              <input id="c-slug" name="slug" className={`input ${errors.slug ? 'has-error' : ''}`} value={form.slug} onChange={onChange} maxLength={140} placeholder="Generated from name if blank" />
              {errors.slug && <span className="field-error">{errors.slug}</span>}
            </div>
            <div className="field">
              <label htmlFor="c-order">Sort order</label>
              <input id="c-order" name="sort_order" type="number" className={`input ${errors.sort_order ? 'has-error' : ''}`} value={form.sort_order} onChange={onChange} />
              {errors.sort_order && <span className="field-error">{errors.sort_order}</span>}
            </div>
            <div className="field span-2">
              <label htmlFor="c-desc">Description</label>
              <textarea id="c-desc" name="description" className="textarea" value={form.description} onChange={onChange} maxLength={2000} />
            </div>
            <div className="field">
              <label htmlFor="c-status">Status</label>
              <select id="c-status" name="status" className="select" value={form.status} onChange={onChange}>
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
        title="Delete category"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete category'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem' }}>Delete category <strong>{deleteTarget?.name}</strong>? Categories that still have tests cannot be deleted.</p>
        {deleteError && <div className="alert alert-error mt-2" role="alert">{deleteError}</div>}
      </Modal>
    </>
  );
}
