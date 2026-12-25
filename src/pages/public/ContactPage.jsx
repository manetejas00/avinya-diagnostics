import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Facebook, Instagram, Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../lib/api';
import { BRAND } from '../../lib/brand';
import useApi from '../../hooks/useApi';
import Seo from '../../components/common/Seo';
import { breadcrumbNode, webPageNode } from '../../lib/seo';

const initialForm = { name: '', email: '', phone: '', subject: '', message: '' };

export default function ContactPage() {
  const { data: meta } = useApi('/public/meta');
  const settings = meta?.settings || {};
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Name is required.';
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.subject.trim()) next.subject = 'Subject is required.';
    if (form.message.trim().length < 10) next.message = 'Message must be at least 10 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.post('/public/contact', form);
      toast.success('Your message has been sent.');
      setForm(initialForm);
      setSent(true);
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const phone = settings.contact_phone || BRAND.phone;
  const instagram = settings.instagram_url || BRAND.instagram;
  const facebook = settings.facebook_url || BRAND.facebook;

  return (
    <div>
      <Seo
        title="Contact Avinya Diagnostics"
        description="Contact Avinya Diagnostics by phone at +91 88888 87536, Instagram, Facebook, or send an enquiry through the contact form for booking and laboratory questions."
        path="/contact"
        jsonLd={[
          breadcrumbNode([
            { name: 'Home', path: '/' },
            { name: 'Contact Us', path: '/contact' },
          ]),
          webPageNode({
            path: '/contact',
            name: 'Contact Avinya Diagnostics',
            description: 'Contact channels and enquiry form for Avinya Diagnostics.',
            type: 'ContactPage',
          }),
        ]}
      />
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <span>Contact Us</span></div>
          <h1>Contact us</h1>
          <p>Questions about a booking, home collection or a report? Send us a message and the laboratory team will respond.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="contact-strip mb-2">
            <div className="contact-tile">
              <span className="feature-icon"><Phone size={18} /></span>
              <div>
                <h3>Phone</h3>
                <p><a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a></p>
              </div>
            </div>
            <div className="contact-tile">
              <span className="feature-icon"><Instagram size={18} /></span>
              <div>
                <h3>Instagram</h3>
                <p><a href={instagram} target="_blank" rel="noopener noreferrer">@avinya.diagnostics</a></p>
              </div>
            </div>
            <div className="contact-tile">
              <span className="feature-icon"><Facebook size={18} /></span>
              <div>
                <h3>Facebook</h3>
                <p><a href={facebook} target="_blank" rel="noopener noreferrer">Avinya Diagnostics</a></p>
              </div>
            </div>
          </div>

          {settings.lab_address && (
            <div className="contact-tile mb-2">
              <span className="feature-icon"><MapPin size={18} /></span>
              <div>
                <h3>Laboratory address</h3>
                <p>{settings.lab_address}</p>
              </div>
            </div>
          )}
          {settings.lab_email && (
            <div className="contact-tile mb-2">
              <span className="feature-icon"><Mail size={18} /></span>
              <div>
                <h3>Email</h3>
                <p><a href={`mailto:${settings.lab_email}`}>{settings.lab_email}</a></p>
              </div>
            </div>
          )}

          <div className="detail-grid">
            <div className="panel">
              <div className="panel-head">
                <h2>Send a message</h2>
              </div>
              <div className="panel-body">
                {sent && !submitting && (
                  <div className="alert alert-success">
                    Thank you — your enquiry has been received by the laboratory team.
                  </div>
                )}
                <form onSubmit={onSubmit} noValidate>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="contact-name">Your name *</label>
                      <input
                        id="contact-name"
                        name="name"
                        className={`input ${errors.name ? 'has-error' : ''}`}
                        value={form.name}
                        onChange={onChange}
                        maxLength={150}
                        aria-invalid={Boolean(errors.name)}
                      />
                      {errors.name && <span className="field-error">{errors.name}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="contact-email">Email address *</label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        className={`input ${errors.email ? 'has-error' : ''}`}
                        value={form.email}
                        onChange={onChange}
                        maxLength={190}
                        aria-invalid={Boolean(errors.email)}
                      />
                      {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="contact-phone">Phone (optional)</label>
                      <input
                        id="contact-phone"
                        name="phone"
                        className={`input ${errors.phone ? 'has-error' : ''}`}
                        value={form.phone}
                        onChange={onChange}
                        maxLength={20}
                      />
                      {errors.phone && <span className="field-error">{errors.phone}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="contact-subject">Subject *</label>
                      <input
                        id="contact-subject"
                        name="subject"
                        className={`input ${errors.subject ? 'has-error' : ''}`}
                        value={form.subject}
                        onChange={onChange}
                        maxLength={150}
                        aria-invalid={Boolean(errors.subject)}
                      />
                      {errors.subject && <span className="field-error">{errors.subject}</span>}
                    </div>
                    <div className="field span-2">
                      <label htmlFor="contact-message">Message *</label>
                      <textarea
                        id="contact-message"
                        name="message"
                        className={`textarea ${errors.message ? 'has-error' : ''}`}
                        value={form.message}
                        onChange={onChange}
                        maxLength={3000}
                        aria-invalid={Boolean(errors.message)}
                      />
                      {errors.message && <span className="field-error">{errors.message}</span>}
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      <Send size={15} /> {submitting ? 'Sending…' : 'Send message'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head"><h2>Before you write</h2></div>
              <div className="panel-body">
                <ul className="info-list">
                  <li className="row"><dt>Track an appointment</dt><dd><Link to="/track">Use the tracker</Link></dd></li>
                  <li className="row"><dt>Book a test</dt><dd><Link to="/book">Book appointment</Link></dd></li>
                  <li className="row"><dt>Read FAQs</dt><dd><Link to="/faqs">FAQs</Link></dd></li>
                </ul>
                <div className="alert alert-info mt-2">
                  For urgent medical concerns, please contact an appropriate healthcare facility.
                  This form is for appointment and laboratory enquiries.
                </div>
                <p className="small-muted" style={{ marginTop: '0.8rem' }}>
                  Contact details shown here are the confirmed contact channels for Avinya Diagnostics.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
