import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CalendarDays, Clock, FlaskConical, MapPin, Package, Search, UserRound } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage, getFieldErrors, todayISO } from '../../lib/api';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';

export default function AdminAppointmentNewPage() {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prePatientId = searchParams.get('patient_id');
  const preLeadId = searchParams.get('lead_id');
  const lockedCenter = user?.role_name === 'test_center';

  const [patientMode, setPatientMode] = useState('existing');
  const [patientSearch, setPatientSearch] = useState('');
  const [patientQuery, setPatientQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [newPatient, setNewPatient] = useState({ full_name: '', mobile: '', email: '', gender: '', date_of_birth: '' });

  const [itemSearch, setItemSearch] = useState('');
  const [testIds, setTestIds] = useState([]);
  const [packageIds, setPackageIds] = useState([]);

  const [date, setDate] = useState(todayISO());
  const [centerId, setCenterId] = useState(lockedCenter ? String(user?.test_center_id || '') : '');
  const [slotId, setSlotId] = useState(null);
  const [method, setMethod] = useState('lab_visit');
  const [address, setAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pay_at_lab');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: testsData, loading: testsLoading, error: testsError, reload: reloadTests } = useApi('/admin/tests', { per_page: 100 });
  const { data: packages, loading: packagesLoading, error: packagesError, reload: reloadPackages } = useApi('/admin/packages');
  const { data: meta } = useApi('/public/meta');
  const patientsSearchUrl = patientMode === 'existing' && patientQuery.trim() ? '/admin/patients' : null;
  const { data: patientResults, loading: patientsLoading } = useApi(patientsSearchUrl, { search: patientQuery.trim(), per_page: 10 });
  const slotsUrl = date ? '/public/time-slots' : null;
  const { data: availability, loading: slotsLoading, error: slotsError, reload: reloadSlots } = useApi(slotsUrl, { date, test_center_id: centerId || undefined });
  const centers = meta?.test_centers || [];

  // Only active tests (admin tests endpoint includes inactive)
  const tests = useMemo(() => (testsData?.items || []).filter((t) => t.status === 'active'), [testsData]);
  const packageList = useMemo(() => (packages || []).filter((p) => p.status === 'active'), [packages]);

  useEffect(() => {
    if (!prePatientId || selectedPatient) return undefined;
    let active = true;
    api.get(`/admin/patients/${prePatientId}`)
      .then(({ data }) => {
        if (active && data?.data) setSelectedPatient(data.data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [prePatientId, selectedPatient]);

  useEffect(() => {
    if (lockedCenter && !centerId && user?.test_center_id) {
      setCenterId(String(user.test_center_id));
    }
  }, [lockedCenter, centerId, user?.test_center_id]);

  useEffect(() => {
    if (!availability) return;
    if (slotId && !availability.slots.some((s) => Number(s.id) === Number(slotId) && s.available)) {
      setSlotId(null);
    }
  }, [availability, slotId]);

  const selectedTests = tests.filter((t) => testIds.includes(Number(t.id)));
  const selectedPackages = packageList.filter((p) => packageIds.includes(Number(p.id)));
  const settings = meta?.settings || {};
  const homeEnabled = settings.home_collection_enabled !== false;
  const itemsAllowHome =
    selectedTests.every((t) => Number(t.home_collection_available) === 1) &&
    selectedPackages.every((p) => Number(p.home_collection_available) === 1);
  const canHome = homeEnabled && itemsAllowHome && selectedTests.length + selectedPackages.length > 0;

  useEffect(() => {
    if (method === 'home_collection' && !canHome) setMethod('lab_visit');
  }, [method, canHome]);

  const itemsTotal =
    selectedTests.reduce((sum, t) => sum + Number(t.price), 0) +
    selectedPackages.reduce((sum, p) => sum + Number(p.price), 0);
  const homeCharge = method === 'home_collection' ? Number(settings.home_collection_charge || 0) : 0;
  const total = itemsTotal + homeCharge;

  const filteredTests = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter((t) => t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q));
  }, [tests, itemSearch]);
  const filteredPackages = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return packageList;
    return packageList.filter((p) => p.name.toLowerCase().includes(q));
  }, [packageList, itemSearch]);

  const toggleTest = (id) => setTestIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const togglePackage = (id) => setPackageIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const next = {};
    if (patientMode === 'existing') {
      if (!selectedPatient) next.patient_id = 'Select a patient, or add a new patient.';
    } else {
      if (!newPatient.full_name.trim()) next.full_name = 'Patient full name is required.';
      if (!newPatient.mobile.trim()) next.mobile = 'Patient mobile number is required.';
      else if (!/^[0-9+\-\s]{7,20}$/.test(newPatient.mobile.trim())) next.mobile = 'Enter a valid mobile number.';
    }
    if (testIds.length + packageIds.length === 0) next.items = 'Select at least one test or package.';
    if (!centerId) next.test_center_id = 'Select a test center.';
    if (!date) next.appointment_date = 'Appointment date is required.';
    if (!slotId) next.time_slot_id = 'Select an available time slot.';
    if (method === 'home_collection' && address.trim().length < 5) next.collection_address = 'Enter the collection address.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        appointment_date: date,
        time_slot_id: Number(slotId),
        test_center_id: Number(centerId),
        collection_method: method,
        collection_address: method === 'home_collection' ? address.trim() : undefined,
        special_instructions: instructions.trim() || undefined,
        payment_method: paymentMethod,
        test_ids: testIds.map(Number),
        package_ids: packageIds.map(Number),
        lead_id: preLeadId ? Number(preLeadId) : undefined,
      };
      if (patientMode === 'existing') {
        payload.patient_id = Number(selectedPatient.id);
      } else {
        payload.patient = {
          full_name: newPatient.full_name.trim(),
          mobile: newPatient.mobile.trim(),
          email: newPatient.email.trim() || undefined,
          gender: newPatient.gender || undefined,
          date_of_birth: newPatient.date_of_birth || undefined,
        };
      }
      const { data } = await api.post('/admin/appointments', payload);
      toast.success(`Appointment ${data.data.appointment_ref} created.`);
      navigate(`/admin/appointments/${data.data.id}`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err, 'Could not create the appointment.'));
      if (getFieldErrors(err).time_slot_id) reloadSlots();
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSlot = availability?.slots?.find((s) => Number(s.id) === Number(slotId));

  return (
    <>
      <div className="breadcrumb-dark">
        <Link to="/admin/appointments">Appointments</Link> / <span>New appointment</span>
      </div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Create appointment</h1>
          <p className="page-sub">Book an appointment on behalf of a patient (walk-in, phone or counter booking).</p>
        </div>
        <Link to="/admin/appointments" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> Back to appointments</Link>
      </div>

      {formError && <div className="alert alert-error" role="alert">{formError}</div>}
      {preLeadId && (
        <div className="alert alert-info">
          <span>
            Booking linked to CRM lead #{preLeadId} — the lead&apos;s pipeline stage will update when this appointment is created.
            <Link to={`/admin/crm/leads/${preLeadId}`} style={{ marginLeft: 6, fontWeight: 700 }}>Open lead</Link>
          </span>
        </div>
      )}

      <form onSubmit={submit} noValidate>
        <div className="detail-grid">
          <div className="stack">
            <div className="panel">
              <div className="panel-head"><h2>1. Patient</h2></div>
              <div className="panel-body">
                <div className="tabs" style={{ marginBottom: '0.8rem' }}>
                  <button type="button" className={`tab ${patientMode === 'existing' ? 'active' : ''}`} onClick={() => setPatientMode('existing')}>Existing patient</button>
                  {hasPermission('patients.manage') && (
                    <button type="button" className={`tab ${patientMode === 'new' ? 'active' : ''}`} onClick={() => setPatientMode('new')}>New patient</button>
                  )}
                </div>
                {patientMode === 'existing' ? (
                  <>
                    <div className="search-box mb-2">
                      <Search size={16} />
                      <input
                        className="input"
                        type="search"
                        placeholder="Search patient by name, mobile or email…"
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                      />
                    </div>
                    <div className="form-actions" style={{ marginTop: 0, marginBottom: '0.8rem' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPatientQuery(patientSearch)}>
                        Search patients
                      </button>
                    </div>
                    {patientsLoading && <LoadingState label="Searching patients…" />}
                    {patientResults?.items?.length > 0 && (
                      <div className="select-list" style={{ maxHeight: 240 }}>
                        {patientResults.items.map((p) => (
                          <label key={p.id} className={`select-item ${selectedPatient?.id === p.id ? 'selected' : ''}`}>
                            <input type="radio" name="patient_choice" checked={selectedPatient?.id === p.id} onChange={() => { setSelectedPatient(p); setErrors((prev) => ({ ...prev, patient_id: undefined })); }} />
                            <div>
                              <div className="si-title">{p.full_name}</div>
                              <div className="si-meta">{p.mobile} {p.email ? `· ${p.email}` : ''}</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                    {!patientsLoading && patientQuery && patientResults?.items?.length === 0 && (
                      <p className="small-muted">No patients match “{patientQuery}”. {hasPermission('patients.manage') ? 'Switch to “New patient” to create one.' : ''}</p>
                    )}
                    {selectedPatient && (
                      <div className="alert alert-info" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
                        Selected patient: <strong>{selectedPatient.full_name}</strong> · {selectedPatient.mobile}
                      </div>
                    )}
                    {errors.patient_id && <span className="field-error">{errors.patient_id}</span>}
                  </>
                ) : (
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="np-name">Full name *</label>
                      <input id="np-name" className={`input ${errors.full_name ? 'has-error' : ''}`} value={newPatient.full_name} onChange={(e) => setNewPatient((p) => ({ ...p, full_name: e.target.value }))} maxLength={150} />
                      {errors.full_name && <span className="field-error">{errors.full_name}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="np-mobile">Mobile number *</label>
                      <input id="np-mobile" className={`input ${errors.mobile ? 'has-error' : ''}`} value={newPatient.mobile} onChange={(e) => setNewPatient((p) => ({ ...p, mobile: e.target.value }))} maxLength={20} inputMode="tel" />
                      {errors.mobile && <span className="field-error">{errors.mobile}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="np-email">Email (optional)</label>
                      <input id="np-email" type="email" className={`input ${errors.email ? 'has-error' : ''}`} value={newPatient.email} onChange={(e) => setNewPatient((p) => ({ ...p, email: e.target.value }))} maxLength={190} />
                      {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="np-gender">Gender (optional)</label>
                      <select id="np-gender" className="select" value={newPatient.gender} onChange={(e) => setNewPatient((p) => ({ ...p, gender: e.target.value }))}>
                        <option value="">Not specified</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="np-dob">Date of birth (optional)</label>
                      <input id="np-dob" type="date" className="input" max={todayISO()} value={newPatient.date_of_birth} onChange={(e) => setNewPatient((p) => ({ ...p, date_of_birth: e.target.value }))} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>2. Tests &amp; packages</h2>
                <span className="badge badge-teal">{testIds.length + packageIds.length} selected</span>
              </div>
              <div className="panel-body">
                {(testsLoading || packagesLoading) && <LoadingState label="Loading catalogue…" />}
                {(testsError || packagesError) && (
                  <ErrorState error={testsError || packagesError} onRetry={() => { if (testsError) reloadTests(); if (packagesError) reloadPackages(); }} />
                )}
                {!testsLoading && !packagesLoading && !testsError && !packagesError && (
                  <>
                    <div className="search-box mb-2">
                      <Search size={16} />
                      <input className="input" type="search" placeholder="Filter tests or packages…" value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} />
                    </div>
                    {errors.items && <div className="alert alert-error">{errors.items}</div>}
                    <div className="form-section-title"><Package size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Test packages</div>
                    <div className="select-list mb-2">
                      {filteredPackages.map((pkg) => {
                        const selected = packageIds.includes(Number(pkg.id));
                        return (
                          <label key={pkg.id} className={`select-item ${selected ? 'selected' : ''}`}>
                            <input type="checkbox" checked={selected} onChange={() => togglePackage(Number(pkg.id))} />
                            <div>
                              <div className="si-title">{pkg.name}</div>
                              <div className="si-meta">{pkg.test_count} tests · ~{pkg.report_turnaround_hours}h</div>
                              <div className="si-price">{formatCurrency(pkg.price)}</div>
                            </div>
                          </label>
                        );
                      })}
                      {filteredPackages.length === 0 && <p className="small-muted">No packages match.</p>}
                    </div>
                    <div className="form-section-title"><FlaskConical size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Individual lab tests</div>
                    <div className="select-list">
                      {filteredTests.map((test) => {
                        const selected = testIds.includes(Number(test.id));
                        return (
                          <label key={test.id} className={`select-item ${selected ? 'selected' : ''}`}>
                            <input type="checkbox" checked={selected} onChange={() => toggleTest(Number(test.id))} />
                            <div>
                              <div className="si-title">{test.name}</div>
                              <div className="si-meta">{test.code} · {test.sample_type} · ~{test.report_turnaround_hours}h</div>
                              <div className="si-price">{formatCurrency(test.price)}</div>
                            </div>
                          </label>
                        );
                      })}
                      {filteredTests.length === 0 && <p className="small-muted">No tests match.</p>}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head"><h2>3. Date, slot &amp; collection</h2></div>
              <div className="panel-body">
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="aa-center">Test center *</label>
                    <select
                      id="aa-center"
                      className={`select ${errors.test_center_id ? 'has-error' : ''}`}
                      value={centerId}
                      disabled={lockedCenter}
                      onChange={(e) => {
                        setCenterId(e.target.value);
                        setSlotId(null);
                        setErrors((prev) => ({ ...prev, test_center_id: undefined, time_slot_id: undefined }));
                      }}
                    >
                      <option value="">Select a test center…</option>
                      {centers.map((center) => (
                        <option key={center.id} value={center.id}>
                          {center.name}{center.city ? ` — ${center.city}` : ''}
                        </option>
                      ))}
                      {lockedCenter && centerId && !centers.some((c) => Number(c.id) === Number(centerId)) && (
                        <option value={centerId}>{user?.test_center_name || `Test center #${centerId}`}</option>
                      )}
                    </select>
                    {errors.test_center_id && <span className="field-error">{errors.test_center_id}</span>}
                    {lockedCenter && <span className="hint">Appointments are always created for your own test center.</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="aa-date"><CalendarDays size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Appointment date *</label>
                    <input id="aa-date" type="date" className={`input ${errors.appointment_date ? 'has-error' : ''}`} min={todayISO()} value={date} onChange={(e) => { setDate(e.target.value); setSlotId(null); setErrors((prev) => ({ ...prev, appointment_date: undefined })); }} />
                    {errors.appointment_date && <span className="field-error">{errors.appointment_date}</span>}
                  </div>
                  <div className="field">
                    <label>Collection method *</label>
                    <div className="radio-group">
                      <label className={`radio-card ${method === 'lab_visit' ? 'selected' : ''}`}>
                        <input type="radio" name="aa_method" checked={method === 'lab_visit'} onChange={() => setMethod('lab_visit')} />
                        <div><div className="rc-title">Lab visit</div><div className="rc-desc">Patient visits the laboratory.</div></div>
                      </label>
                      <label className={`radio-card ${method === 'home_collection' ? 'selected' : ''} ${!canHome ? 'disabled' : ''}`}>
                        <input type="radio" name="aa_method" checked={method === 'home_collection'} disabled={!canHome} onChange={() => setMethod('home_collection')} />
                        <div><div className="rc-title">Home sample collection</div><div className="rc-desc">{!homeEnabled ? 'Currently unavailable.' : !itemsAllowHome ? 'Selected items are lab-visit only.' : 'Collection agent visits the patient address.'}</div></div>
                      </label>
                    </div>
                  </div>
                </div>
                {method === 'home_collection' && (
                  <div className="field">
                    <label htmlFor="aa-address"><MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Collection address *</label>
                    <textarea id="aa-address" className={`textarea ${errors.collection_address ? 'has-error' : ''}`} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={500} placeholder="House / flat, building, area, city, state, pincode" />
                    {errors.collection_address && <span className="field-error">{errors.collection_address}</span>}
                  </div>
                )}
                <div className="form-section-title"><Clock size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />Available time slots</div>
                {slotsLoading && <LoadingState label="Checking slots…" />}
                {slotsError && <ErrorState error={slotsError} onRetry={reloadSlots} />}
                {availability && !slotsLoading && !slotsError && (
                  <>
                    {availability.daily_remaining === 0 && <div className="alert alert-warn">Daily capacity is full for this date.</div>}
                    <div className="slot-grid">
                      {availability.slots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          className={`slot-btn ${Number(slotId) === Number(slot.id) ? 'selected' : ''}`}
                          disabled={!slot.available}
                          onClick={() => { setSlotId(slot.id); setErrors((prev) => ({ ...prev, time_slot_id: undefined })); }}
                        >
                          {slot.label}
                          <span className="slot-note">{slot.remaining > 0 ? `${slot.remaining} left` : 'Fully booked'}</span>
                        </button>
                      ))}
                    </div>
                    {errors.time_slot_id && <span className="field-error" style={{ display: 'block', marginTop: '0.4rem' }}>{errors.time_slot_id}</span>}
                  </>
                )}
                <div className="field" style={{ marginTop: '1rem' }}>
                  <label htmlFor="aa-instructions">Special instructions (optional)</label>
                  <textarea id="aa-instructions" className={`textarea ${errors.special_instructions ? 'has-error' : ''}`} value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={1000} />
                  {errors.special_instructions && <span className="field-error">{errors.special_instructions}</span>}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head"><h2>4. Payment</h2></div>
              <div className="panel-body">
                <div className="radio-group">
                  {[
                    { value: 'pay_at_lab', title: 'Pay at Lab', desc: 'Payment pending until recorded by staff.' },
                    { value: 'cash', title: 'Cash', desc: 'Payment pending until recorded by staff.' },
                    { value: 'online', title: 'Online Payment (simulated)', desc: 'Demo online workflow — marks payment as paid immediately.' },
                  ].map((opt) => (
                    <label key={opt.value} className={`radio-card ${paymentMethod === opt.value ? 'selected' : ''}`}>
                      <input type="radio" name="aa_payment" checked={paymentMethod === opt.value} onChange={() => setPaymentMethod(opt.value)} />
                      <div><div className="rc-title">{opt.title}</div><div className="rc-desc">{opt.desc}</div></div>
                    </label>
                  ))}
                </div>
                {errors.payment_method && <span className="field-error">{errors.payment_method}</span>}
              </div>
            </div>
          </div>

          <aside className="summary-panel">
            <div className="section-label">Appointment summary</div>
            {testIds.length + packageIds.length === 0 ? (
              <p className="small-muted mb-2">No tests or packages selected.</p>
            ) : (
              <div className="summary-items">
                {selectedTests.map((t) => (
                  <div className="summary-item" key={`t-${t.id}`}>
                    <div><div style={{ fontWeight: 700 }}>{t.name}</div><div className="small-muted">Test</div></div>
                    <span style={{ fontWeight: 700 }}>{formatCurrency(t.price)}</span>
                  </div>
                ))}
                {selectedPackages.map((p) => (
                  <div className="summary-item" key={`p-${p.id}`}>
                    <div><div style={{ fontWeight: 700 }}>{p.name}</div><div className="small-muted">Package</div></div>
                    <span style={{ fontWeight: 700 }}>{formatCurrency(p.price)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="summary-row"><span>Items total</span><span>{formatCurrency(itemsTotal)}</span></div>
            {homeCharge > 0 && <div className="summary-row"><span>Home collection charge</span><span>{formatCurrency(homeCharge)}</span></div>}
            <div className="summary-row summary-total"><span>Total</span><span>{formatCurrency(total)}</span></div>
            <div className="divider" />
            <div className="info-list">
              <div className="row"><dt><UserRound size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Patient</dt><dd>{patientMode === 'existing' ? (selectedPatient?.full_name || 'Not selected') : (newPatient.full_name || 'New patient')}</dd></div>
              <div className="row"><dt>Date</dt><dd>{formatDate(date)}</dd></div>
              <div className="row"><dt>Time slot</dt><dd>{selectedSlot?.label || 'Not selected'}</dd></div>
            </div>
            <div className="form-actions" style={{ marginTop: '0.9rem' }}>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Creating appointment…' : 'Create appointment'}
              </button>
              <Link to="/admin/appointments" className="btn btn-ghost btn-block">Cancel</Link>
            </div>
          </aside>
        </div>
      </form>
    </>
  );
}
