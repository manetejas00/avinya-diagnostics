import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, LogIn } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../lib/api';
import Seo from '../../components/common/Seo';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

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
      toast.success(`Welcome back, ${user.name}.`);
      if (user.role_name === 'patient') {
        if (from && (from.startsWith('/account') || from.startsWith('/book'))) navigate(from, { replace: true });
        else navigate('/account', { replace: true });
      } else {
        const hasDashboard = Array.isArray(user.permissions) && user.permissions.includes('dashboard.view');
        const landing = hasDashboard ? '/admin' : '/admin/appointments';
        if (from && from.startsWith('/admin') && (from !== '/admin' || hasDashboard)) navigate(from, { replace: true });
        else navigate(landing, { replace: true });
      }
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      setServerError(getErrorMessage(error, 'Sign in failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <Seo title="Sign in" description="Sign in to your Avinya Diagnostics patient account to manage appointments, view reports and invoices." path="/login" noindex />
      <div className="container">
        <div className="auth-card">
          <aside className="auth-aside">
            <div>
              <Link to="/" aria-label="Avinya Diagnostics home">
                <BrandLogo variant="light" />
              </Link>
              <p className="auth-aside-title">Welcome back</p>
              <p>Sign in to manage your laboratory appointments, track samples and download reports.</p>
            </div>
            <ul>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Book pathology tests and packages</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Track every appointment stage</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Download verified PDF reports</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> View invoices and payment records</li>
            </ul>
          </aside>
          <div className="auth-form">
            <h1>Sign in</h1>
            <p className="sub">Use your patient account, or your laboratory staff account.</p>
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
              New patient? <Link to="/register">Create a patient account</Link>.
            </p>
            <p className="auth-footer-note">
              Need to track without an account? <Link to="/track">Track an appointment</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
