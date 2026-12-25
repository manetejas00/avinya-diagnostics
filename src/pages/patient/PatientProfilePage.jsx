import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Save, UserRound } from 'lucide-react';
import useApi from '../../hooks/useApi';
import api, { getErrorMessage, getFieldErrors } from '../../lib/api';
import { ErrorState, LoadingState } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';

const emptyProfile = {
  full_name: '',
  mobile: '',
  email: '',
  gender: '',
  date_of_birth: '',
  address_line: '',
  city: '',
  state: '',
  pincode: '',
};

export default function PatientProfilePage() {
  const { applyAuthPayload } = useAuth();
  const { data: profile, loading, error, reload } = useApi('/patient/profile');
  const [form, setForm] = useState(emptyProfile);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({ current_password: '', password: '', password_confirmation: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        mobile: profile.mobile || '',
        email: profile.email || '',
        gender: profile.gender || '',
        date_of_birth: profile.date_of_birth || '',
        address_line: profile.address_line || '',
        city: profile.city || '',
        state: profile.state || '',
        pincode: profile.pincode || '',
      });
    }
  }, [profile]);

  const onProfileChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.full_name.trim()) next.full_name = 'Full name is required.';
    if (!form.mobile.trim()) next.mobile = 'Mobile number is required.';
    else if (!/^[0-9+\-\s]{7,20}$/.test(form.mobile.trim())) next.mobile = 'Enter a valid mobile number.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        full_name: form.full_name.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        gender: form.gender || undefined,
        date_of_birth: form.date_of_birth || undefined,
      };
      const { data } = await api.put('/patient/profile', payload);
      toast.success('Profile updated successfully.');
      setForm({ ...emptyProfile, ...data.data });
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onPwChange = (e) => {
    setPwForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setPwErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const next = {};
    if (!pwForm.current_password) next.current_password = 'Current password is required.';
    if (!pwForm.password) next.password = 'New password is required.';
    else if (pwForm.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (pwForm.password !== pwForm.password_confirmation) next.password_confirmation = 'Passwords do not match.';
    setPwErrors(next);
    if (Object.keys(next).length > 0) return;
    setPwSaving(true);
    try {
      const { data } = await api.post('/auth/change-password', pwForm);
      applyAuthPayload(data.data);
      setPwForm({ current_password: '', password: '', password_confirmation: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      setPwErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Profile settings</h1>
          <p className="page-sub">Manage your contact details, address used for home collection, and account password.</p>
        </div>
      </div>

      {loading && <LoadingState label="Loading profile…" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && (
        <div className="detail-grid">
          <div className="panel">
            <div className="panel-head">
              <h2><UserRound size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Personal &amp; contact details</h2>
            </div>
            <div className="panel-body">
              <form onSubmit={saveProfile} noValidate>
                <div className="form-grid">
                  <div className="field span-2">
                    <label htmlFor="pf-name">Full name *</label>
                    <input id="pf-name" name="full_name" className={`input ${errors.full_name ? 'has-error' : ''}`} value={form.full_name} onChange={onProfileChange} maxLength={150} />
                    {errors.full_name && <span className="field-error">{errors.full_name}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pf-mobile">Mobile number *</label>
                    <input id="pf-mobile" name="mobile" className={`input ${errors.mobile ? 'has-error' : ''}`} value={form.mobile} onChange={onProfileChange} maxLength={20} inputMode="tel" />
                    {errors.mobile && <span className="field-error">{errors.mobile}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pf-email">Email address (used to sign in)</label>
                    <input id="pf-email" name="email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={onProfileChange} maxLength={190} />
                    {errors.email && <span className="field-error">{errors.email}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pf-gender">Gender</label>
                    <select id="pf-gender" name="gender" className={`select ${errors.gender ? 'has-error' : ''}`} value={form.gender} onChange={onProfileChange}>
                      <option value="">Not specified</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    {errors.gender && <span className="field-error">{errors.gender}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pf-dob">Date of birth</label>
                    <input id="pf-dob" name="date_of_birth" type="date" className={`input ${errors.date_of_birth ? 'has-error' : ''}`} max={new Date().toISOString().slice(0, 10)} value={form.date_of_birth} onChange={onProfileChange} />
                    {errors.date_of_birth && <span className="field-error">{errors.date_of_birth}</span>}
                  </div>
                  <div className="field span-2">
                    <label htmlFor="pf-address">Address line</label>
                    <input id="pf-address" name="address_line" className={`input ${errors.address_line ? 'has-error' : ''}`} value={form.address_line} onChange={onProfileChange} maxLength={255} placeholder="House / flat, building, street" />
                    {errors.address_line && <span className="field-error">{errors.address_line}</span>}
                    <span className="hint">Used as a reference for home sample collection.</span>
                  </div>
                  <div className="field">
                    <label htmlFor="pf-city">City</label>
                    <input id="pf-city" name="city" className={`input ${errors.city ? 'has-error' : ''}`} value={form.city} onChange={onProfileChange} maxLength={100} />
                    {errors.city && <span className="field-error">{errors.city}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pf-state">State</label>
                    <input id="pf-state" name="state" className={`input ${errors.state ? 'has-error' : ''}`} value={form.state} onChange={onProfileChange} maxLength={100} />
                    {errors.state && <span className="field-error">{errors.state}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pf-pincode">Pincode</label>
                    <input id="pf-pincode" name="pincode" className={`input ${errors.pincode ? 'has-error' : ''}`} value={form.pincode} onChange={onProfileChange} maxLength={10} inputMode="numeric" />
                    {errors.pincode && <span className="field-error">{errors.pincode}</span>}
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <Save size={15} /> {saving ? 'Saving…' : 'Save profile'}
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={reload} disabled={saving}>Reset</button>
                </div>
              </form>
            </div>
          </div>

          <div className="stack">
            <div className="panel">
              <div className="panel-head">
                <h2><KeyRound size={17} style={{ verticalAlign: '-3px', marginRight: 5 }} />Change password</h2>
              </div>
              <div className="panel-body">
                <form onSubmit={changePassword} noValidate>
                  <div className="field">
                    <label htmlFor="pw-current">Current password *</label>
                    <input id="pw-current" name="current_password" type="password" className={`input ${pwErrors.current_password ? 'has-error' : ''}`} value={pwForm.current_password} onChange={onPwChange} autoComplete="current-password" />
                    {pwErrors.current_password && <span className="field-error">{pwErrors.current_password}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pw-new">New password *</label>
                    <input id="pw-new" name="password" type="password" className={`input ${pwErrors.password ? 'has-error' : ''}`} value={pwForm.password} onChange={onPwChange} autoComplete="new-password" />
                    <span className="hint">Minimum 8 characters.</span>
                    {pwErrors.password && <span className="field-error">{pwErrors.password}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="pw-confirm">Confirm new password *</label>
                    <input id="pw-confirm" name="password_confirmation" type="password" className={`input ${pwErrors.password_confirmation ? 'has-error' : ''}`} value={pwForm.password_confirmation} onChange={onPwChange} autoComplete="new-password" />
                    {pwErrors.password_confirmation && <span className="field-error">{pwErrors.password_confirmation}</span>}
                  </div>
                  <button type="submit" className="btn btn-primary btn-block" disabled={pwSaving}>
                    {pwSaving ? 'Updating…' : 'Update password'}
                  </button>
                  <p className="small-muted" style={{ marginTop: '0.7rem' }}>
                    Changing your password signs out other active sessions.
                  </p>
                </form>
              </div>
            </div>
            <div className="panel">
              <div className="panel-body">
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  Your email address is used to sign in. If you change it here, use the new address next time you sign in.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
