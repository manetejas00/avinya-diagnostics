import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, getFieldErrors } from '../../lib/api';
import Seo from '../../components/common/Seo';

const initialForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  password_confirmation: '',
  bootstrap_secret: '',
};

export default function BootstrapSuperAdminPage() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [complete, setComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: undefined }));
    setServerError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Enter the administrator name.';
    if (!form.email.trim()) next.email = 'Enter an email address.';
    if (!form.password) next.password = 'Enter a password.';
    else if (form.password.length < 12) next.password = 'Use at least 12 characters.';
    else if (new Blob([form.password]).size > 72) next.password = 'Use a password no longer than 72 UTF-8 bytes.';
    if (!form.password_confirmation) next.password_confirmation = 'Confirm the password.';
    else if (form.password !== form.password_confirmation) next.password_confirmation = 'Passwords do not match.';
    if (!form.bootstrap_secret) next.bootstrap_secret = 'Enter the setup secret provided by your server administrator.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setServerError('');
    try {
      await api.post('/auth/bootstrap-super-admin', {
        bootstrap_secret: form.bootstrap_secret,
        name: form.name.trim(),
        email: form.email.trim(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        password: form.password,
        password_confirmation: form.password_confirmation,
      });
      setForm(initialForm);
      setErrors({});
      setComplete(true);
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerError(getErrorMessage(error, 'Setup could not be completed. Check the details and try again.'));
      setForm((current) => ({
        ...current,
        password: '',
        password_confirmation: '',
        bootstrap_secret: '',
      }));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name, label, type, autocomplete, optional = false) => (
    <div className="field" key={name}>
      <label htmlFor={`bootstrap-${name}`}>{label}{optional ? ' (optional)' : ''}</label>
      <input
        id={`bootstrap-${name}`}
        name={name}
        type={type}
        className={`input${errors[name] ? ' has-error' : ''}`}
        value={form[name]}
        onChange={onChange}
        autoComplete={autocomplete}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `bootstrap-${name}-error` : undefined}
        required={!optional}
      />
      {errors[name] && <span className="field-error" id={`bootstrap-${name}-error`}>{Array.isArray(errors[name]) ? errors[name][0] : errors[name]}</span>}
    </div>
  );

  return (
    <div className="auth-wrap">
      <Seo title="Initial Super Admin setup" description="One-time initial administrator setup." path="/setup/super-admin" noindex />
      <div className="container">
        <section className="auth-card" aria-labelledby="bootstrap-title">
          <aside className="auth-aside">
            <div>
              <h2>Initial access setup</h2>
              <p>This one-time setup is only available before an active Super Admin exists and when the server has been configured for bootstrap.</p>
              <p><strong>Never share your setup secret.</strong> It is sent only to the server and is not saved by this page.</p>
            </div>
          </aside>
          <div className="auth-form">
            <h1 id="bootstrap-title">Create the first Super Admin</h1>
            <p className="sub">This screen is for initial setup only—not for managing users or editing records.</p>
            {complete ? (
              <div role="status">
                <p className="alert alert-success">Setup complete. The initial Super Admin was created.</p>
                <Link className="btn btn-primary" to="/login">Continue to sign in</Link>
              </div>
            ) : (
              <>
                {(serverError || Object.keys(errors).length > 0) && (
                  <div className="alert alert-error" role="alert">
                    {serverError || 'Some fields need attention. Review the errors below.'}
                  </div>
                )}
                <form onSubmit={onSubmit} noValidate>
                  {field('name', 'Full name', 'text', 'name')}
                  {field('email', 'Email address', 'email', 'email')}
                  {field('phone', 'Phone number', 'tel', 'tel', true)}
                  {field('password', 'Password', 'password', 'new-password')}
                  {field('password_confirmation', 'Confirm password', 'password', 'new-password')}
                  {field('bootstrap_secret', 'Server setup secret', 'password', 'off')}
                  <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                    {submitting ? 'Creating Super Admin…' : 'Create Super Admin'}
                  </button>
                </form>
              </>
            )}
            <p className="auth-footer-note"><Link to="/login">Return to sign in</Link></p>
          </div>
        </section>
      </div>
    </div>
  );
}
