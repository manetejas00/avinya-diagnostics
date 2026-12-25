import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, UserPlus } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../lib/api';
import Seo from '../../components/common/Seo';

const initial = {
  name: '',
  email: '',
  mobile: '',
  gender: '',
  date_of_birth: '',
  password: '',
  password_confirmation: '',
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    setServerError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.mobile.trim()) next.mobile = 'Mobile number is required.';
    else if (!/^[0-9+\-\s]{7,20}$/.test(form.mobile.trim())) next.mobile = 'Enter a valid mobile number.';
    if (!form.password) next.password = 'Password is required.';
    else if (form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (form.password !== form.password_confirmation) next.password_confirmation = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      const payload = { ...form };
      if (!payload.gender) delete payload.gender;
      if (!payload.date_of_birth) delete payload.date_of_birth;
      await register(payload);
      toast.success('Your patient account is ready.');
      navigate('/account', { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerError(getErrorMessage(error, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <Seo title="Patient registration" description="Create a patient account at Avinya Diagnostics to book lab tests, manage appointments and access reports." path="/register" noindex />
      <div className="container">
        <div className="auth-card">
          <aside className="auth-aside">
            <div>
              <Link to="/" aria-label="Avinya Diagnostics home">
                <BrandLogo variant="light" />
              </Link>
              <p className="auth-aside-title">Create your patient account</p>
              <p>One account to book tests, manage family member details, track appointments and download reports.</p>
            </div>
            <ul>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Book individual tests or packages</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Choose lab visit or home collection</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Receive status notifications</li>
              <li><CheckCircle2 size={15} style={{ flex: 'none', marginTop: 2 }} /> Keep reports and invoices in one place</li>
            </ul>
          </aside>
          <div className="auth-form">
            <h1>Patient registration</h1>
            <p className="sub">Details marked with * are required.</p>
            {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
            <form onSubmit={onSubmit} noValidate>
              <div className="form-grid">
                <div className="field span-2">
                  <label htmlFor="reg-name">Full name *</label>
                  <input
                    id="reg-name"
                    name="name"
                    className={`input ${errors.name ? 'has-error' : ''}`}
                    value={form.name}
                    onChange={onChange}
                    maxLength={150}
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && <span className="field-error">{errors.name}</span>}
                </div>
                <div className="field">
                  <label htmlFor="reg-email">Email address *</label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    className={`input ${errors.email ? 'has-error' : ''}`}
                    value={form.email}
                    onChange={onChange}
                    maxLength={190}
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                  />
                  {errors.email && <span className="field-error">{errors.email}</span>}
                </div>
                <div className="field">
                  <label htmlFor="reg-mobile">Mobile number *</label>
                  <input
                    id="reg-mobile"
                    name="mobile"
                    className={`input ${errors.mobile ? 'has-error' : ''}`}
                    value={form.mobile}
                    onChange={onChange}
                    maxLength={20}
                    inputMode="tel"
                    autoComplete="tel"
                    aria-invalid={Boolean(errors.mobile)}
                  />
                  {errors.mobile && <span className="field-error">{errors.mobile}</span>}
                </div>
                <div className="field">
                  <label htmlFor="reg-gender">Gender (optional)</label>
                  <select id="reg-gender" name="gender" className={`select ${errors.gender ? 'has-error' : ''}`} value={form.gender} onChange={onChange}>
                    <option value="">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  {errors.gender && <span className="field-error">{errors.gender}</span>}
                </div>
                <div className="field">
                  <label htmlFor="reg-dob">Date of birth (optional)</label>
                  <input
                    id="reg-dob"
                    name="date_of_birth"
                    type="date"
                    className={`input ${errors.date_of_birth ? 'has-error' : ''}`}
                    value={form.date_of_birth}
                    onChange={onChange}
                    max={new Date().toISOString().slice(0, 10)}
                  />
                  {errors.date_of_birth && <span className="field-error">{errors.date_of_birth}</span>}
                </div>
                <div className="field">
                  <label htmlFor="reg-password">Password *</label>
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    className={`input ${errors.password ? 'has-error' : ''}`}
                    value={form.password}
                    onChange={onChange}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.password)}
                  />
                  <span className="hint">Minimum 8 characters.</span>
                  {errors.password && <span className="field-error">{errors.password}</span>}
                </div>
                <div className="field">
                  <label htmlFor="reg-confirm">Confirm password *</label>
                  <input
                    id="reg-confirm"
                    name="password_confirmation"
                    type="password"
                    className={`input ${errors.password_confirmation ? 'has-error' : ''}`}
                    value={form.password_confirmation}
                    onChange={onChange}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.password_confirmation)}
                  />
                  {errors.password_confirmation && <span className="field-error">{errors.password_confirmation}</span>}
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                <UserPlus size={16} /> {submitting ? 'Creating account…' : 'Create patient account'}
              </button>
            </form>
            <p className="auth-footer-note">
              Already registered? <Link to="/login">Sign in</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
