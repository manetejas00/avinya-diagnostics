import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FlaskConical,
  Home,
  Info,
  MapPin,
  Package,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage, getFieldErrors, todayISO } from '../../lib/api';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';

const STEPS = ['Select Tests & Packages', 'Date, Slot & Collection', 'Payment & Confirm'];

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preloaded = useRef(false);

  const [step, setStep] = useState(1);
  const [itemSearch, setItemSearch] = useState('');
  const [testIds, setTestIds] = useState([]);
  const [packageIds, setPackageIds] = useState([]);
  const [date, setDate] = useState(todayISO());
  const [centerId, setCenterId] = useState('');
  const [slotId, setSlotId] = useState(null);
  const [method, setMethod] = useState('lab_visit');
  const [address, setAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pay_at_lab');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    data: testsData,
    loading: testsLoading,
    error: testsError,
    reload: reloadTests,
  } = useApi('/public/tests', { per_page: 100, sort: 'name' });
  const {
    data: packages,
    loading: packagesLoading,
    error: packagesError,
    reload: reloadPackages,
  } = useApi('/public/packages');
  const { data: meta } = useApi('/public/meta');
  const { data: profile } = useApi('/patient/profile');

  const slotsUrl = step >= 2 && date ? '/public/time-slots' : null;
  const {
    data: availability,
    loading: slotsLoading,
    error: slotsError,
    reload: reloadSlots,
  } = useApi(slotsUrl, { date, test_center_id: centerId || undefined });

  const tests = testsData?.items || [];
  const packageList = packages || [];
  const settings = meta?.settings || {};
  const centers = meta?.test_centers || [];
  const selectedCenter = centers.find((c) => Number(c.id) === Number(centerId));

  useEffect(() => {
    if (preloaded.current) return;
    const testId = Number(searchParams.get('test') || 0);
    const packageId = Number(searchParams.get('package') || 0);
    if (!testId && !packageId) {
      preloaded.current = true;
      return;
    }
    if (testsLoading || packagesLoading) return;
    if (testId && tests.some((t) => Number(t.id) === testId)) setTestIds([testId]);
    if (packageId && packageList.some((p) => Number(p.id) === packageId)) setPackageIds([packageId]);
    preloaded.current = true;
  }, [searchParams, tests, packageList, testsLoading, packagesLoading]);

  const selectedTests = useMemo(
    () => tests.filter((t) => testIds.includes(Number(t.id))),
    [tests, testIds]
  );
  const selectedPackages = useMemo(
    () => packageList.filter((p) => packageIds.includes(Number(p.id))),
    [packageList, packageIds]
  );

  const homeCollectionEnabled = settings.home_collection_enabled !== false;
  const itemsAllowHome =
    selectedTests.every((t) => Number(t.home_collection_available) === 1) &&
    selectedPackages.every((p) => Number(p.home_collection_available) === 1);
  const canHomeCollect = homeCollectionEnabled && itemsAllowHome && selectedTests.length + selectedPackages.length > 0;

  useEffect(() => {
    if (method === 'home_collection' && !canHomeCollect) {
      setMethod('lab_visit');
    }
  }, [method, canHomeCollect]);

  useEffect(() => {
    if (!availability) return;
    if (slotId && !availability.slots.some((s) => Number(s.id) === Number(slotId) && s.available)) {
      setSlotId(null);
    }
  }, [availability, slotId]);

  const itemsTotal =
    selectedTests.reduce((sum, t) => sum + Number(t.price), 0) +
    selectedPackages.reduce((sum, p) => sum + Number(p.price), 0);
  const homeCharge = method === 'home_collection' ? Number(settings.home_collection_charge || 0) : 0;
  const total = itemsTotal + homeCharge;
  const selectedCount = selectedTests.length + selectedPackages.length;

  const filteredTests = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        (t.category_name || '').toLowerCase().includes(q)
    );
  }, [tests, itemSearch]);

  const filteredPackages = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return packageList;
    return packageList.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
    );
  }, [packageList, itemSearch]);

  const toggleTest = (id) => {
    setTestIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setFieldErrors((prev) => ({ ...prev, items: undefined }));
    setFormError('');
  };

  const togglePackage = (id) => {
    setPackageIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setFieldErrors((prev) => ({ ...prev, items: undefined }));
    setFormError('');
  };

  const removeItem = (type, id) => {
    if (type === 'test') setTestIds((prev) => prev.filter((x) => x !== id));
    else setPackageIds((prev) => prev.filter((x) => x !== id));
  };

  const goToStep2 = () => {
    if (selectedCount === 0) {
      setFieldErrors({ items: 'Select at least one test or package to continue.' });
      return;
    }
    setFieldErrors({});
    setFormError('');
    setStep(2);
  };

  const goToStep3 = () => {
    const errors = {};
    if (!date) errors.appointment_date = 'Please choose an appointment date.';
    else if (date < todayISO()) errors.appointment_date = 'Choose today or a future date.';
    if (!centerId) errors.test_center_id = 'Please select a test center.';
    if (!slotId) errors.time_slot_id = 'Please choose an available time slot.';
    if (method === 'home_collection') {
      if (!homeCollectionEnabled) errors.collection_method = 'Home sample collection is currently unavailable.';
      else if (itemsAllowHome === false) errors.collection_method = 'One or more selected items are not available for home collection.';
      if (address.trim().length < 5) errors.collection_address = 'Enter the full address for home sample collection.';
    }
    if (instructions.length > 1000) errors.special_instructions = 'Special instructions cannot exceed 1000 characters.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setFormError('');
    setStep(3);
  };

  const submitBooking = async () => {
    setSubmitting(true);
    setFormError('');
    setFieldErrors({});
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
      };
      const { data } = await api.post('/patient/appointments', payload);
      toast.success('Appointment booked successfully.');
      navigate(`/account/appointments/${data.data.id}`, { state: { justBooked: true } });
    } catch (error) {
      const errs = getFieldErrors(error);
      setFieldErrors(errs);
      setFormError(getErrorMessage(error, 'Could not book the appointment.'));
      if (errs.time_slot_id || errs.appointment_date || errs.test_center_id) {
        reloadSlots();
        setStep(2);
      } else if (errs.items) {
        setStep(1);
      }
      toast.error(getErrorMessage(error, 'Could not book the appointment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSlot = availability?.slots?.find((s) => Number(s.id) === Number(slotId));

  return (
    <div>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Book Appointment</span></div>
          <h1>Book a laboratory appointment</h1>
          <p>Choose your tests, pick an available date and time slot, and confirm your collection and payment details.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="steps-bar" aria-label="Booking steps">
            {STEPS.map((label, idx) => {
              const n = idx + 1;
              return (
                <span key={label} className={`step-pill ${step === n ? 'active' : step > n ? 'done' : ''}`}>
                  {step > n ? <CheckCircle2 size={14} /> : <span>{n}</span>} {label}
                </span>
              );
            })}
          </div>

          <div className="detail-grid">
            <div className="stack">
              {formError && (
                <div className="alert alert-error" role="alert">
                  <span>{formError}</span>
                </div>
              )}

              {step === 1 && (
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>1. Select tests and packages</h2>
                      <div className="small-muted">Pick one or more individual tests, a package, or both.</div>
                    </div>
                    <span className="badge badge-teal">{selectedCount} selected</span>
                  </div>
                  <div className="panel-body">
                    {(testsLoading || packagesLoading) && <LoadingState label="Loading catalogue…" />}
                    {(testsError || packagesError) && (
                      <ErrorState
                        error={testsError || packagesError}
                        onRetry={() => {
                          if (testsError) reloadTests();
                          if (packagesError) reloadPackages();
                        }}
                      />
                    )}
                    {!testsLoading && !packagesLoading && !testsError && !packagesError && (
                      <>
                        <div className="search-box mb-2">
                          <Search size={16} />
                          <input
                            className="input"
                            type="search"
                            placeholder="Filter tests or packages by name, code or category…"
                            value={itemSearch}
                            onChange={(e) => setItemSearch(e.target.value)}
                            aria-label="Filter tests and packages"
                          />
                        </div>
                        {fieldErrors.items && <div className="alert alert-error">{fieldErrors.items}</div>}

                        <div className="form-section-title">
                          <Package size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                          Test Packages
                        </div>
                        {filteredPackages.length === 0 ? (
                          <p className="small-muted mb-2">No packages match your search.</p>
                        ) : (
                          <div className="select-list mb-2">
                            {filteredPackages.map((pkg) => {
                              const selected = packageIds.includes(Number(pkg.id));
                              return (
                                <label key={pkg.id} className={`select-item ${selected ? 'selected' : ''}`}>
                                  <input type="checkbox" checked={selected} onChange={() => togglePackage(Number(pkg.id))} />
                                  <div>
                                    <div className="si-title">{pkg.name}</div>
                                    <div className="si-meta">
                                      {pkg.test_count} tests · Report ~{pkg.report_turnaround_hours}h
                                      {Number(pkg.home_collection_available) === 1 ? ' · Home collection' : ''}
                                    </div>
                                    <div className="si-price">{formatCurrency(pkg.price)}</div>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        <div className="form-section-title">
                          <FlaskConical size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                          Individual Lab Tests
                        </div>
                        {filteredTests.length === 0 ? (
                          <p className="small-muted">No tests match your search.</p>
                        ) : (
                          <div className="select-list">
                            {filteredTests.map((test) => {
                              const selected = testIds.includes(Number(test.id));
                              return (
                                <label key={test.id} className={`select-item ${selected ? 'selected' : ''}`}>
                                  <input type="checkbox" checked={selected} onChange={() => toggleTest(Number(test.id))} />
                                  <div>
                                    <div className="si-title">{test.name}</div>
                                    <div className="si-meta">
                                      {test.category_name} · {test.sample_type} · ~{test.report_turnaround_hours}h
                                      {Number(test.home_collection_available) === 1 ? ' · Home collection' : ' · Lab visit only'}
                                    </div>
                                    <div className="si-price">{formatCurrency(test.price)}</div>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        <div className="form-actions" style={{ marginTop: '1rem' }}>
                          <button type="button" className="btn btn-primary" onClick={goToStep2}>
                            Next: Date, Slot &amp; Collection <ArrowRight size={15} />
                          </button>
                          <Link to="/tests" className="btn btn-ghost">Browse test catalogue</Link>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>2. Date, time slot &amp; collection</h2>
                      <div className="small-muted">Slots show live availability for your selected date.</div>
                    </div>
                    <span className="badge badge-teal">{selectedCount} items selected</span>
                  </div>
                  <div className="panel-body">
                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor="book-center">Test center *</label>
                        <select
                          id="book-center"
                          className={`select ${fieldErrors.test_center_id ? 'has-error' : ''}`}
                          value={centerId}
                          onChange={(e) => {
                            setCenterId(e.target.value);
                            setSlotId(null);
                            setFieldErrors((prev) => ({ ...prev, test_center_id: undefined, time_slot_id: undefined }));
                          }}
                        >
                          <option value="">Select a test center…</option>
                          {centers.map((center) => (
                            <option key={center.id} value={center.id}>
                              {center.name}{center.city ? ` — ${center.city}` : ''}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.test_center_id && <span className="field-error">{fieldErrors.test_center_id}</span>}
                        {centers.length === 0 && <span className="field-error">No test centers are currently available for booking.</span>}
                        {selectedCenter && (
                          <span className="hint">
                            {selectedCenter.address || selectedCenter.city || 'Selected center'}
                            {selectedCenter.phone ? ` · ${selectedCenter.phone}` : ''}
                          </span>
                        )}
                      </div>
                      <div className="field">
                        <label htmlFor="book-date"><CalendarDays size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Appointment date *</label>
                        <input
                          id="book-date"
                          type="date"
                          className={`input ${fieldErrors.appointment_date ? 'has-error' : ''}`}
                          min={todayISO()}
                          value={date}
                          onChange={(e) => {
                            setDate(e.target.value);
                            setSlotId(null);
                            setFieldErrors((prev) => ({ ...prev, appointment_date: undefined, time_slot_id: undefined }));
                          }}
                        />
                        {fieldErrors.appointment_date && <span className="field-error">{fieldErrors.appointment_date}</span>}
                      </div>
                      <div className="field">
                        <label>Collection method *</label>
                        <div className="radio-group">
                          <label className={`radio-card ${method === 'lab_visit' ? 'selected' : ''}`}>
                            <input
                              type="radio"
                              name="collection_method"
                              value="lab_visit"
                              checked={method === 'lab_visit'}
                              onChange={() => { setMethod('lab_visit'); setFieldErrors((prev) => ({ ...prev, collection_address: undefined, collection_method: undefined })); }}
                            />
                            <div>
                              <div className="rc-title">Lab visit</div>
                              <div className="rc-desc">Visit the laboratory at your selected time slot.</div>
                            </div>
                          </label>
                          <label className={`radio-card ${method === 'home_collection' ? 'selected' : ''} ${!canHomeCollect ? 'disabled' : ''}`}>
                            <input
                              type="radio"
                              name="collection_method"
                              value="home_collection"
                              checked={method === 'home_collection'}
                              disabled={!canHomeCollect}
                              onChange={() => { setMethod('home_collection'); setFieldErrors((prev) => ({ ...prev, collection_method: undefined })); }}
                            />
                            <div>
                              <div className="rc-title">Home sample collection</div>
                              <div className="rc-desc">
                                {!homeCollectionEnabled
                                  ? 'Currently unavailable — lab visit only.'
                                  : !itemsAllowHome
                                    ? 'One or more selected items are lab-visit only. Remove them to use home collection.'
                                    : 'A collection agent visits your address at the booked slot.'}
                              </div>
                            </div>
                          </label>
                        </div>
                        {fieldErrors.collection_method && <span className="field-error">{fieldErrors.collection_method}</span>}
                      </div>
                    </div>

                    {method === 'home_collection' && (
                      <div className="field">
                        <label htmlFor="book-address"><MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Home collection address *</label>
                        <textarea
                          id="book-address"
                          className={`textarea ${fieldErrors.collection_address ? 'has-error' : ''}`}
                          value={address}
                          onChange={(e) => { setAddress(e.target.value); setFieldErrors((prev) => ({ ...prev, collection_address: undefined })); }}
                          placeholder="House / flat, building, street area, city, state and pincode"
                          maxLength={500}
                        />
                        {fieldErrors.collection_address && <span className="field-error">{fieldErrors.collection_address}</span>}
                      </div>
                    )}

                    <div className="form-section-title" style={{ marginTop: '1rem' }}>
                      <Clock size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                      Available time slots for {formatDate(date)}
                    </div>
                    {slotsLoading && <LoadingState label="Checking slot availability…" />}
                    {slotsError && <ErrorState error={slotsError} onRetry={reloadSlots} />}
                    {availability && !slotsLoading && !slotsError && (
                      <>
                        {availability.is_past_date && (
                          <div className="alert alert-warn">Please choose today or a future date.</div>
                        )}
                        {availability.daily_remaining === 0 && (
                          <div className="alert alert-warn">No appointments are available on this date. Please choose another date.</div>
                        )}
                        <div className="slot-grid">
                          {availability.slots.map((slot) => (
                            <button
                              key={slot.id}
                              type="button"
                              className={`slot-btn ${Number(slotId) === Number(slot.id) ? 'selected' : ''}`}
                              disabled={!slot.available}
                              onClick={() => { setSlotId(slot.id); setFieldErrors((prev) => ({ ...prev, time_slot_id: undefined })); }}
                            >
                              {slot.label}
                              <span className="slot-note">
                                {slot.remaining > 0 ? `${slot.remaining} of ${slot.max_appointments} left` : 'Fully booked'}
                              </span>
                            </button>
                          ))}
                        </div>
                        {fieldErrors.time_slot_id && <span className="field-error" style={{ display: 'block', marginTop: '0.4rem' }}>{fieldErrors.time_slot_id}</span>}
                        <p className="small-muted" style={{ marginTop: '0.6rem' }}>
                          Daily capacity: {availability.daily_capacity} appointments · {availability.daily_remaining} remaining on {formatDate(date)}.
                        </p>
                      </>
                    )}

                    <div className="field" style={{ marginTop: '1rem' }}>
                      <label htmlFor="book-instructions">Special instructions (optional)</label>
                      <textarea
                        id="book-instructions"
                        className={`textarea ${fieldErrors.special_instructions ? 'has-error' : ''}`}
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Anything the laboratory or collection agent should know (e.g. accessibility notes, preferred callback)"
                        maxLength={1000}
                      />
                      {fieldErrors.special_instructions && <span className="field-error">{fieldErrors.special_instructions}</span>}
                    </div>

                    <div className="form-actions" style={{ marginTop: '1rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
                        <ArrowLeft size={15} /> Back
                      </button>
                      <button type="button" className="btn btn-primary" onClick={goToStep3}>
                        Next: Payment &amp; Review <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>3. Payment &amp; confirm</h2>
                      <div className="small-muted">Review your appointment details before confirming.</div>
                    </div>
                  </div>
                  <div className="panel-body">
                    <div className="form-section-title">Review</div>
                    <div className="info-list mb-2">
                      <div className="row"><dt>Patient</dt><dd>{profile?.full_name || '—'} {profile?.mobile ? `· ${profile.mobile}` : ''}</dd></div>
                      <div className="row"><dt>Appointment date</dt><dd>{formatDate(date)}</dd></div>
                      <div className="row"><dt>Time slot</dt><dd>{selectedSlot?.label || '—'}</dd></div>
                      <div className="row"><dt>Test center</dt><dd>{selectedCenter ? `${selectedCenter.name}${selectedCenter.city ? ` · ${selectedCenter.city}` : ''}` : '—'}</dd></div>
                      <div className="row"><dt>Collection method</dt><dd>{method === 'home_collection' ? 'Home sample collection' : 'Lab visit'}</dd></div>
                      {method === 'home_collection' && (
                        <div className="row"><dt>Collection address</dt><dd>{address.trim()}</dd></div>
                      )}
                      {instructions.trim() && (
                        <div className="row"><dt>Special instructions</dt><dd>{instructions.trim()}</dd></div>
                      )}
                    </div>

                    <div className="form-section-title">
                      <UserRound size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                      Payment method
                    </div>
                    <div className="radio-group mb-2">
                      {[
                        { value: 'pay_at_lab', title: 'Pay at Lab', desc: 'Pay when you visit the laboratory. Payment stays pending until recorded by staff.' },
                        { value: 'cash', title: 'Cash', desc: 'Pay in cash at the laboratory. Payment stays pending until recorded by staff.' },
                        { value: 'online', title: 'Online Payment (simulated)', desc: 'Demo online payment workflow — marks payment as paid immediately. No real payment gateway is used.' },
                      ].map((option) => (
                        <label key={option.value} className={`radio-card ${paymentMethod === option.value ? 'selected' : ''}`}>
                          <input
                            type="radio"
                            name="payment_method"
                            value={option.value}
                            checked={paymentMethod === option.value}
                            onChange={() => setPaymentMethod(option.value)}
                          />
                          <div>
                            <div className="rc-title">{option.title}</div>
                            <div className="rc-desc">{option.desc}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                    {fieldErrors.payment_method && <span className="field-error">{fieldErrors.payment_method}</span>}

                    {formError && <div className="alert alert-error mt-2" role="alert">{formError}</div>}
                    {Object.keys(fieldErrors).filter((k) => fieldErrors[k]).length > 0 && (
                      <div className="alert alert-error mt-2">
                        <ul>
                          {Object.entries(fieldErrors).filter(([, v]) => v).map(([k, v]) => (
                            <li key={k}>{v}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="alert alert-info" style={{ marginTop: '0.5rem' }}>
                      <Info size={16} style={{ flex: 'none', marginTop: 2 }} />
                      <span>Your slot is reserved only after you confirm. If the slot becomes full, you will be asked to choose another slot.</span>
                    </div>

                    <div className="form-actions" style={{ marginTop: '1rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => setStep(2)} disabled={submitting}>
                        <ArrowLeft size={15} /> Back
                      </button>
                      <button type="button" className="btn btn-primary" onClick={submitBooking} disabled={submitting}>
                        {submitting ? 'Confirming booking…' : `Confirm booking · ${formatCurrency(total)}`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <aside className="summary-panel">
              <div className="section-label">Booking summary</div>
              {selectedCount === 0 ? (
                <p className="small-muted mb-2">No tests or packages selected yet.</p>
              ) : (
                <div className="summary-items">
                  {selectedTests.map((test) => (
                    <div className="summary-item" key={`t-${test.id}`}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{test.name}</div>
                        <div className="small-muted">Test · ~{test.report_turnaround_hours}h</div>
                      </div>
                      <div className="flex-row" style={{ gap: '0.3rem' }}>
                        <span style={{ fontWeight: 700 }}>{formatCurrency(test.price)}</span>
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => removeItem('test', Number(test.id))} aria-label={`Remove ${test.name}`}>
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {selectedPackages.map((pkg) => (
                    <div className="summary-item" key={`p-${pkg.id}`}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{pkg.name}</div>
                        <div className="small-muted">Package · {pkg.test_count} tests</div>
                      </div>
                      <div className="flex-row" style={{ gap: '0.3rem' }}>
                        <span style={{ fontWeight: 700 }}>{formatCurrency(pkg.price)}</span>
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => removeItem('package', Number(pkg.id))} aria-label={`Remove ${pkg.name}`}>
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="summary-row"><span>Items total</span><span>{formatCurrency(itemsTotal)}</span></div>
              {homeCharge > 0 && (
                <div className="summary-row"><span>Home collection charge</span><span>{formatCurrency(homeCharge)}</span></div>
              )}
              <div className="summary-row summary-total"><span>Total</span><span>{formatCurrency(total)}</span></div>

              <div className="divider" />
              <div className="section-label">Patient</div>
              <div className="info-list">
                <div className="row"><dt>Name</dt><dd>{profile?.full_name || '—'}</dd></div>
                <div className="row"><dt>Mobile</dt><dd>{profile?.mobile || '—'}</dd></div>
                <div className="row"><dt>Email</dt><dd>{profile?.email || '—'}</dd></div>
              </div>
              <p className="small-muted" style={{ marginTop: '0.8rem' }}>
                Using the details saved in your patient profile. Update them from your{' '}
                <Link to="/account/profile">profile page</Link>.
              </p>
              <Link to="/track" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '0.7rem' }}>
                Already booked? Track an appointment
              </Link>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
