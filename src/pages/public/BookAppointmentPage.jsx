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
  Info,
  LocateFixed,
  MapPin,
  UserRound,
  X,
} from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage, getFieldErrors, todayISO } from '../../lib/api';
import { BRAND } from '../../lib/brand';
import useApi from '../../hooks/useApi';
import { ErrorState, LoadingState } from '../../components/common/States';
import PriceBlock from '../../components/common/PriceBlock';
import { useCart } from '../../context/CartContext';
import Seo from '../../components/common/Seo';

const STEPS = ['Your Selection', 'Date, Slot & Collection', 'Payment & Confirm'];

const PIN_REGEX = /^[1-9][0-9]{5}$/;
const MOBILE_REGEX = /^[0-9+\-\s]{7,20}$/;

/**
 * Booking pricing: Subtotal is the pre-discount value (standard amount when a
 * test has one, otherwise its price). Discount = standard - selling price for
 * discounted items. Total = subtotal - discount = the payable selling price.
 */
const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

function itemStandardAmount(item) {
  const standard = item.standard_amount != null && item.standard_amount !== '' ? Number(item.standard_amount) : null;
  return standard !== null && Number.isFinite(standard) && standard > 0 ? standard : null;
}

function itemDiscount(item) {
  const price = Number(item.price || 0);
  const standard = itemStandardAmount(item);
  if (standard === null || standard <= price) return 0;
  if (item.discount_available && item.discount_amount != null) {
    return Math.max(0, Math.min(standard - price, Number(item.discount_amount) || 0));
  }
  return standard - price;
}

function computeBookingPricing(items) {
  let subtotal = 0;
  let discount = 0;
  for (const item of items || []) {
    const price = Number(item.price || 0);
    const standard = itemStandardAmount(item);
    subtotal += standard !== null && standard > price ? standard : price;
    discount += itemDiscount(item);
  }
  subtotal = round2(subtotal);
  discount = round2(discount);
  return {
    subtotal,
    discount,
    discountPercent: subtotal > 0 ? round2((discount / subtotal) * 100) : 0,
    total: round2(subtotal - discount),
  };
}

const EMPTY_ADDRESS = {
  contact_name: '',
  contact_mobile: '',
  alternate_mobile: '',
  address_flat: '',
  address_building: '',
  address_street: '',
  address_area: '',
  address_city: '',
  address_state: '',
  address_pincode: '',
};

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preloaded = useRef(false);
  const { items: cartItems, subtotal, testIds, packageIds, addItem, removeItem, clearCart, count } = useCart();

  const pricing = useMemo(() => computeBookingPricing(cartItems), [cartItems]);

  const [step, setStep] = useState(1);
  const [date, setDate] = useState(todayISO());
  const [slotId, setSlotId] = useState(null);
  const [method, setMethod] = useState('home_collection');
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [coordinates, setCoordinates] = useState({ latitude: null, longitude: null });
  const [locating, setLocating] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pay_at_lab');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [prefilling, setPrefilling] = useState(false);

  const { data: meta } = useApi('/public/meta');
  const { data: profile, error: profileError } = useApi('/patient/profile');

  const slotsUrl = step >= 2 && date ? '/public/time-slots' : null;
  const {
    data: availability,
    loading: slotsLoading,
    error: slotsError,
    reload: reloadSlots,
  } = useApi(slotsUrl, { date });

  const settings = meta?.settings || {};
  const paymentSimulation = meta?.payment_simulation === true;
  const paymentOptions = useMemo(() => (paymentSimulation ? [
    {
      value: 'cod',
      title: 'Cash on Delivery (COD)',
      desc: 'Pay cash when our team collects the sample. QA simulation: recorded as paid automatically — no real money is collected.',
    },
    {
      value: 'card',
      title: 'Card Payment',
      desc: 'Simulated card payment for testing. No card details are collected and no real charge is made.',
    },
    {
      value: 'online',
      title: 'Pay Now / Online Payment',
      desc: 'Simulated online payment for testing. No external gateway is contacted and no real charge is made.',
    },
  ] : [
    { value: 'pay_at_lab', title: 'Pay at Lab', desc: 'Pay when you visit the laboratory. Payment stays pending until recorded by staff.' },
    { value: 'cash', title: 'Cash', desc: 'Pay in cash at the laboratory. Payment stays pending until recorded by staff.' },
  ]), [paymentSimulation]);

  useEffect(() => {
    if (!meta) return;
    if (!paymentOptions.some((option) => option.value === paymentMethod)) {
      setPaymentMethod(paymentOptions[0].value);
    }
  }, [meta, paymentOptions, paymentMethod]);

  const selectedPaymentLabel = paymentOptions.find((option) => option.value === paymentMethod)?.title || paymentMethod;
  const homeCollectionEnabled = settings.home_collection_enabled !== false;
  const allItemsAllowHome =
    cartItems.length > 0 && cartItems.every((item) => Number(item.home_collection_available) === 1);
  const canHomeCollect = homeCollectionEnabled && allItemsAllowHome && cartItems.length > 0;
  const homeCharge = method === 'home_collection' ? Number(settings.home_collection_charge || 0) : 0;
  const total = round2(pricing.total + homeCharge);

  // Deep links: /book?test=12 or /book?package=3 add the item to the cart.
  useEffect(() => {
    if (preloaded.current) return;
    const testId = Number(searchParams.get('test') || 0);
    const packageId = Number(searchParams.get('package') || 0);
    if (!testId && !packageId) {
      preloaded.current = true;
      return;
    }
    preloaded.current = true;
    api
      .post('/public/cart/validate', { test_ids: testId ? [testId] : [], package_ids: packageId ? [packageId] : [] })
      .then(({ data }) => {
        const found = data?.data?.items?.[0];
        if (found) {
          addItem(found);
          toast.success(`${found.name} added to your cart.`);
        } else {
          toast.error('That test or package is not available right now.');
        }
      })
      .catch(() => toast.error('Could not load the selected item.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Prefill contact details from the patient profile once.
  useEffect(() => {
    if (!profile || prefilling) return;
    setPrefilling(true);
    setAddress((prev) => ({
      ...prev,
      contact_name: prev.contact_name || profile.full_name || '',
      contact_mobile: prev.contact_mobile || profile.mobile || '',
      address_street: prev.address_street || profile.address_line || '',
      address_city: prev.address_city || profile.city || '',
      address_state: prev.address_state || profile.state || '',
      address_pincode: prev.address_pincode || profile.pincode || '',
    }));
  }, [profile, prefilling]);

  useEffect(() => {
    if (!availability) return;
    if (slotId && !availability.slots.some((s) => Number(s.id) === Number(slotId) && s.available)) {
      setSlotId(null);
    }
  }, [availability, slotId]);

  const setAddressField = (key, value) => {
    setAddress((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not supported by this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        toast.success('Location added to your booking.');
      },
      () => {
        setLocating(false);
        toast.error('Could not get your location. You can still continue without it.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const goToStep2 = () => {
    if (cartItems.length === 0) {
      setFieldErrors({ items: 'Add at least one test or package to continue.' });
      return;
    }
    setFieldErrors({});
    setFormError('');
    setStep(2);
  };

  const validateStep2 = () => {
    const errors = {};
    if (!date) errors.appointment_date = 'Please choose a collection date.';
    else if (date < todayISO()) errors.appointment_date = 'Choose today or a future date.';
    if (!slotId) errors.time_slot_id = 'Please choose an available time slot.';
    if (method === 'home_collection') {
      if (!homeCollectionEnabled) errors.collection_method = 'Home sample collection is currently unavailable.';
      else if (!allItemsAllowHome) errors.collection_method = 'One or more selected items are not available for home collection.';
      if (!address.contact_mobile.trim()) errors.contact_mobile = 'Mobile number is required.';
      else if (!MOBILE_REGEX.test(address.contact_mobile.trim())) errors.contact_mobile = 'Enter a valid mobile number.';
      if (address.alternate_mobile.trim() && !MOBILE_REGEX.test(address.alternate_mobile.trim())) {
        errors.alternate_mobile = 'Enter a valid alternate contact number.';
      }
      if (!address.address_flat.trim()) errors.address_flat = 'Flat / house number is required.';
      if (!address.address_area.trim()) errors.address_area = 'Area / locality is required.';
      if (!address.address_city.trim()) errors.address_city = 'City is required.';
      if (!address.address_state.trim()) errors.address_state = 'State is required.';
      if (!address.address_pincode.trim()) errors.address_pincode = 'PIN code is required.';
      else if (!PIN_REGEX.test(address.address_pincode.trim())) errors.address_pincode = 'Enter a valid 6-digit PIN code.';
    }
    if (instructions.length > 1000) errors.special_instructions = 'Special instructions cannot exceed 1000 characters.';
    return errors;
  };

  const goToStep3 = () => {
    const errors = validateStep2();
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
        collection_method: method,
        special_instructions: instructions.trim() || undefined,
        payment_method: paymentMethod,
        test_ids: testIds,
        package_ids: packageIds,
      };
      if (method === 'home_collection') {
        Object.assign(payload, {
          contact_name: address.contact_name.trim() || undefined,
          contact_mobile: address.contact_mobile.trim(),
          alternate_mobile: address.alternate_mobile.trim() || undefined,
          address_flat: address.address_flat.trim(),
          address_building: address.address_building.trim() || undefined,
          address_street: address.address_street.trim() || undefined,
          address_area: address.address_area.trim(),
          address_city: address.address_city.trim(),
          address_state: address.address_state.trim(),
          address_pincode: address.address_pincode.trim(),
          latitude: coordinates.latitude ?? undefined,
          longitude: coordinates.longitude ?? undefined,
        });
      }
      const { data } = await api.post('/patient/appointments', payload);
      toast.success('Booking confirmed.');
      clearCart();
      navigate(`/account/appointments/${data.data.id}`, { state: { justBooked: true } });
    } catch (error) {
      const errs = getFieldErrors(error);
      setFieldErrors(errs);
      const message = getErrorMessage(error, 'Could not complete the booking.');
      const missingProfile =
        error?.response?.status === 404 && message.includes('Patient profile not found');
      setFormError(
        missingProfile
          ? `Your sign-in does not have a patient profile yet. Please sign out and use another account, or call ${BRAND.phone} for help.`
          : message
      );
      if (errs.time_slot_id || errs.appointment_date) {
        reloadSlots();
        setStep(2);
      } else if (errs.items) {
        setStep(1);
      } else if (Object.keys(errs).some((key) => key.startsWith('address_') || key === 'contact_mobile' || key === 'alternate_mobile')) {
        setStep(2);
      }
      if (!missingProfile) toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSlot = availability?.slots?.find((s) => Number(s.id) === Number(slotId));

  const formattedAddress = useMemo(() => {
    const parts = [
      address.address_flat,
      address.address_building,
      address.address_street,
      address.address_area,
      address.address_city,
      address.address_state,
      address.address_pincode ? `PIN ${address.address_pincode}` : '',
    ]
      .map((part) => part.trim())
      .filter(Boolean);
    return parts.join(', ');
  }, [address]);

  return (
    <div>
      <Seo title="Book an appointment" description="Book your Avinya Diagnostics lab tests: choose home sample collection, pick a date and time slot, and confirm your appointment." path="/book" noindex />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Book Appointment</span></div>
          <h1>Book your diagnostic tests</h1>
          <p>Review your cart, choose home sample collection, pick a collection date and time slot, and confirm your booking.</p>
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
                      <h2>1. Your selection</h2>
                      <div className="small-muted">These are the tests and packages in your cart.</div>
                    </div>
                    <span className="badge badge-teal">{count} {count === 1 ? 'item' : 'items'}</span>
                  </div>
                  <div className="panel-body">
                    {fieldErrors.items && <div className="alert alert-error">{fieldErrors.items}</div>}
                    {cartItems.length === 0 ? (
                      <div className="alert alert-info">
                        <Info size={16} style={{ flex: 'none', marginTop: 2 }} />
                        <span>Your cart is empty. Add tests or packages from the catalogue to continue.</span>
                      </div>
                    ) : (
                      <div className="cart-list">
                        {cartItems.map((item) => (
                          <div className="cart-item" key={`${item.type}-${item.id}`}>
                            <div className="cart-item-main">
                              <div className="card-meta">
                                <span className="badge badge-teal">{item.type === 'package' ? 'Package' : (item.category_name || 'Test')}</span>
                                {Number(item.home_collection_available) === 1 ? (
                                  <span className="badge badge-success">Home collection</span>
                                ) : (
                                  <span className="badge badge-muted">Home visit unavailable</span>
                                )}
                              </div>
                              <h3 className="cart-item-title">{item.name}</h3>
                              <div className="small-muted">
                                {item.code ? `Code: ${item.code} · ` : ''}
                                {item.sample_type || 'Multiple sample types'}
                                {item.report_turnaround_hours ? ` · Report in ~${item.report_turnaround_hours}h` : ''}
                              </div>
                            </div>
                            <div className="cart-item-side">
                              <PriceBlock
                                price={item.price}
                                standard_amount={item.standard_amount}
                                discount_percent={item.discount_percent}
                                discount_available={item.discount_available}
                                size="sm"
                              />
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ marginTop: '0.35rem' }}
                                onClick={() => removeItem(item.type, item.id)}
                                aria-label={`Remove ${item.name}`}
                              >
                                <X size={13} /> Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!homeCollectionEnabled && cartItems.length > 0 && (
                      <div className="alert alert-warn" style={{ marginTop: '0.8rem' }}>
                        Home sample collection is currently unavailable.
                      </div>
                    )}

                    <div className="form-actions" style={{ marginTop: '1rem' }}>
                      <Link to="/tests" className="btn btn-ghost"><FlaskConical size={15} /> Add more tests</Link>
                      <button type="button" className="btn btn-primary" onClick={goToStep2} disabled={cartItems.length === 0}>
                        Next: Date, Slot &amp; Collection <ArrowRight size={15} />
                      </button>
                    </div>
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
                    <span className="badge badge-teal">{count} items</span>
                  </div>
                  <div className="panel-body">
                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor="book-date"><CalendarDays size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Collection date *</label>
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
                        <div className="radio-group" aria-label="Collection method">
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
                                  ? 'Home sample collection is currently unavailable.'
                                  : !allItemsAllowHome
                                    ? 'One or more selected items are not available for home collection. Remove them to use home collection.'
                                    : 'Our trained sample collection staff visit your address at the booked slot.'}
                              </div>
                            </div>
                          </label>
                        </div>
                        {fieldErrors.collection_method && <span className="field-error">{fieldErrors.collection_method}</span>}
                      </div>
                    </div>

                    {method === 'home_collection' && (
                      <div className="address-block">
                        <div className="form-section-title" style={{ marginTop: '0.6rem' }}>
                          <MapPin size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                          Home collection details
                        </div>
                        <div className="form-grid">
                          <div className="field">
                            <label htmlFor="addr-contact-name">Customer name</label>
                            <input
                              id="addr-contact-name"
                              className={`input ${fieldErrors.contact_name ? 'has-error' : ''}`}
                              value={address.contact_name}
                              onChange={(e) => setAddressField('contact_name', e.target.value)}
                              maxLength={150}
                            />
                            {fieldErrors.contact_name && <span className="field-error">{fieldErrors.contact_name}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-contact-mobile">Mobile number *</label>
                            <input
                              id="addr-contact-mobile"
                              className={`input ${fieldErrors.contact_mobile ? 'has-error' : ''}`}
                              value={address.contact_mobile}
                              onChange={(e) => setAddressField('contact_mobile', e.target.value)}
                              inputMode="tel"
                              maxLength={20}
                            />
                            {fieldErrors.contact_mobile && <span className="field-error">{fieldErrors.contact_mobile}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-alt-mobile">Alternate contact number (optional)</label>
                            <input
                              id="addr-alt-mobile"
                              className={`input ${fieldErrors.alternate_mobile ? 'has-error' : ''}`}
                              value={address.alternate_mobile}
                              onChange={(e) => setAddressField('alternate_mobile', e.target.value)}
                              inputMode="tel"
                              maxLength={20}
                            />
                            {fieldErrors.alternate_mobile && <span className="field-error">{fieldErrors.alternate_mobile}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-flat">Flat / house number *</label>
                            <input
                              id="addr-flat"
                              className={`input ${fieldErrors.address_flat ? 'has-error' : ''}`}
                              value={address.address_flat}
                              onChange={(e) => setAddressField('address_flat', e.target.value)}
                              maxLength={100}
                            />
                            {fieldErrors.address_flat && <span className="field-error">{fieldErrors.address_flat}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-building">Building / society (optional)</label>
                            <input
                              id="addr-building"
                              className={`input ${fieldErrors.address_building ? 'has-error' : ''}`}
                              value={address.address_building}
                              onChange={(e) => setAddressField('address_building', e.target.value)}
                              maxLength={150}
                            />
                            {fieldErrors.address_building && <span className="field-error">{fieldErrors.address_building}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-street">Street (optional)</label>
                            <input
                              id="addr-street"
                              className={`input ${fieldErrors.address_street ? 'has-error' : ''}`}
                              value={address.address_street}
                              onChange={(e) => setAddressField('address_street', e.target.value)}
                              maxLength={190}
                            />
                            {fieldErrors.address_street && <span className="field-error">{fieldErrors.address_street}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-area">Area / locality *</label>
                            <input
                              id="addr-area"
                              className={`input ${fieldErrors.address_area ? 'has-error' : ''}`}
                              value={address.address_area}
                              onChange={(e) => setAddressField('address_area', e.target.value)}
                              maxLength={150}
                            />
                            {fieldErrors.address_area && <span className="field-error">{fieldErrors.address_area}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-city">City *</label>
                            <input
                              id="addr-city"
                              className={`input ${fieldErrors.address_city ? 'has-error' : ''}`}
                              value={address.address_city}
                              onChange={(e) => setAddressField('address_city', e.target.value)}
                              maxLength={100}
                            />
                            {fieldErrors.address_city && <span className="field-error">{fieldErrors.address_city}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-state">State *</label>
                            <input
                              id="addr-state"
                              className={`input ${fieldErrors.address_state ? 'has-error' : ''}`}
                              value={address.address_state}
                              onChange={(e) => setAddressField('address_state', e.target.value)}
                              maxLength={100}
                            />
                            {fieldErrors.address_state && <span className="field-error">{fieldErrors.address_state}</span>}
                          </div>
                          <div className="field">
                            <label htmlFor="addr-pincode">PIN code *</label>
                            <input
                              id="addr-pincode"
                              className={`input ${fieldErrors.address_pincode ? 'has-error' : ''}`}
                              value={address.address_pincode}
                              onChange={(e) => setAddressField('address_pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="6-digit PIN code"
                            />
                            {fieldErrors.address_pincode && <span className="field-error">{fieldErrors.address_pincode}</span>}
                          </div>
                        </div>
                        <div className="location-row">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={useMyLocation} disabled={locating}>
                            <LocateFixed size={14} /> {locating ? 'Getting location…' : 'Use my location (optional)'}
                          </button>
                          {coordinates.latitude !== null && (
                            <span className="small-muted">
                              Location added: {coordinates.latitude}, {coordinates.longitude}
                            </span>
                          )}
                        </div>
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
                        {availability.blocked && (
                          <div className="alert alert-warn">
                            No appointments are available on {formatDate(date)}
                            {availability.blocked_reason ? ` — ${availability.blocked_reason}` : ' (laboratory holiday)'}.
                            Please choose another date.
                          </div>
                        )}
                        {!availability.blocked && availability.daily_remaining === 0 && (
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
                        {availability.slots.length === 0 && !availability.blocked && availability.daily_remaining > 0 && (
                          <div className="alert alert-warn">
                            No time slots are available for {formatDate(date)}. Please choose another date or call {BRAND.phone}.
                          </div>
                        )}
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
                        placeholder="Anything the laboratory or collection staff should know (e.g. accessibility notes, preferred callback)"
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
                      <div className="small-muted">Review your booking details before confirming.</div>
                    </div>
                  </div>
                  <div className="panel-body">
                    <div className="form-section-title">Review</div>
                    <div className="info-list mb-2">
                      <div className="row"><dt>Patient</dt><dd>{profile?.full_name || '—'} {profile?.mobile ? `· ${profile.mobile}` : ''}</dd></div>
                      <div className="row"><dt>Collection date</dt><dd>{formatDate(date)}</dd></div>
                      <div className="row"><dt>Time slot</dt><dd>{selectedSlot?.label || '—'}</dd></div>
                      <div className="row"><dt>Subtotal</dt><dd>{formatCurrency(pricing.subtotal)}</dd></div>
                      <div className="row"><dt>Discount</dt><dd>− {formatCurrency(pricing.discount)} ({pricing.discountPercent}%)</dd></div>
                      {homeCharge > 0 && (
                        <div className="row"><dt>Home collection fee</dt><dd>{formatCurrency(homeCharge)}</dd></div>
                      )}
                      <div className="row"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
                      <div className="row"><dt>Collection method</dt><dd>Home sample collection</dd></div>
                      <div className="row"><dt>Payment method</dt><dd>{selectedPaymentLabel}</dd></div>
                      {method === 'home_collection' && (
                        <>
                          <div className="row"><dt>Contact</dt><dd>{address.contact_name || profile?.full_name || '—'} · {address.contact_mobile}</dd></div>
                          {address.alternate_mobile.trim() && (
                            <div className="row"><dt>Alternate contact</dt><dd>{address.alternate_mobile}</dd></div>
                          )}
                          <div className="row"><dt>Collection address</dt><dd>{formattedAddress || '—'}</dd></div>
                          {coordinates.latitude !== null && (
                            <div className="row"><dt>Location</dt><dd>{coordinates.latitude}, {coordinates.longitude}</dd></div>
                          )}
                        </>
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
                      {paymentOptions.map((option) => (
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
                    <p className="small-muted">
                      {paymentSimulation
                        ? 'Payment simulation mode is active for QA testing: every method is recorded as Paid automatically with a SIM- reference. No real money is collected and no card details are requested.'
                        : 'Online payment is not available. No payment is collected on this website.'}
                    </p>
                    {fieldErrors.payment_method && <span className="field-error">{fieldErrors.payment_method}</span>}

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
              {cartItems.length === 0 ? (
                <p className="small-muted mb-2">No tests or packages selected yet.</p>
              ) : (
                <div className="summary-items">
                  {cartItems.map((item) => (
                    <div className="summary-item" key={`${item.type}-${item.id}`}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{item.name}</div>
                        <div className="small-muted">{item.type === 'package' ? 'Package' : 'Test'} · ~{item.report_turnaround_hours}h</div>
                      </div>
                      <div className="flex-row" style={{ gap: '0.3rem' }}>
                        <PriceBlock
                          price={item.price}
                          standard_amount={item.standard_amount}
                          discount_percent={item.discount_percent}
                          discount_available={item.discount_available}
                          size="sm"
                        />
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => removeItem(item.type, item.id)} aria-label={`Remove ${item.name}`}>
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="summary-row"><span>Subtotal</span><span>{formatCurrency(pricing.subtotal)}</span></div>
              {pricing.discount > 0 && (
                <div className="summary-row"><span>Discount ({pricing.discountPercent}%)</span><span>− {formatCurrency(pricing.discount)}</span></div>
              )}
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
              {profileError && !profile ? (
                <p className="small-muted" style={{ marginTop: '0.8rem' }}>
                  Patient details will appear here once your patient profile is available. For help, call {BRAND.phone}.
                </p>
              ) : (
                <p className="small-muted" style={{ marginTop: '0.8rem' }}>
                  Using the details saved in your patient profile. Update them from your{' '}
                  <Link to="/account/profile">profile page</Link>.
                </p>
              )}
              <Link to="/cart" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '0.5rem' }}>
                Back to cart
              </Link>
              <Link to="/track" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '0.35rem' }}>
                Already booked? Track an appointment
              </Link>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
