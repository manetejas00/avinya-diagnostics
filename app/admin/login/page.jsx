'use client';

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from '@/lib/router-compat';
import toast from 'react-hot-toast';
import { CheckCircle2, LogIn } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage, getFieldErrors } from '@/lib/api';

/**
 * Staff sign-in for the laboratory admin console. Public patient login and
 * registration were removed from the website; this route only serves internal
 * administration (authentication is still enforced by the PHP API + RBAC).
 */
export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from');

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    setServerError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      const user = await login(form.email.trim(), form.password);
      if (user.role_name === 'patient') {
        await logout();
        setServerError('Patient accounts are no longer used on this website. Staff accounts only.');
        return;
      }
      toast.success(`Welcome back, ${user.name}.`);
      const hasDashboard = Array.isArray(user.permissions) && user.permissions.includes('dashboard.view');
      const landing = hasDashboard ? '/admin' : '/admin/appointments';
      if (from && from.startsWith('/admin') && from !== '/admin/login' && (from !== '/admin' || hasDashboard)) navigate(from, { replace: true });
      else navigate(landing, { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerError(getErrorMessage(error, 'Sign in failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="container">
        <div className="auth-card">
          <aside className="auth-aside">
            <div>
              <Link to="/" aria-label="Avinya Diagnostics home">
                <BrandLogo variant="light" />
              </Link>
              <p className="auth-aside-title">Laboratory portal</p>
              <p>Staff sign-in for the Avinya Diagnostics laboratory administration console.</p>
            </div>
            <ul>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Manage appointments, samples and reports</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Catalogue, pricing and packages</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Payments, invoices and audit logs</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Role-based access control</li>
            </ul>
          </aside>
          <div className="auth-form">
            <h1>Staff sign in</h1>
            <p className="sub">Use your laboratory staff account.</p>
            {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
            <form onSubmit={onSubmit} noValidate>
              <div className="field">
                <label htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  className={`input ${errors.email ? 'has-error' : ''}`}
                  value={form.email}
                  onChange={onChange}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                />
                {errors.email && <span id="login-email-error" className="field-error">{errors.email}</span>}
              </div>
              <div className="field">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`input ${errors.password ? 'has-error' : ''}`}
                    value={form.password}
                    onChange={onChange}
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                    style={{ paddingRight: '4.5rem' }}
                  />
                  <button
                    type="button"
                    className="link-btn password-visibility-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.password && <span id="login-password-error" className="field-error">{errors.password}</span>}
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                <LogIn size={16} /> {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
            <p className="auth-footer-note">
              Looking for tests or prices? <Link to="/tests">Search the public catalogue</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
