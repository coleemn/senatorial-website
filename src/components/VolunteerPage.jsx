import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { candidate } from '../data/campaignData';
import {
  DEFAULT_COUNTY,
  isValidClientEmail,
  KENYA_COUNTIES,
  normalizeClientWhatsApp,
  VOLUNTEER_AVAILABILITY,
  VOLUNTEER_INTERESTS,
} from '../data/volunteerOptions';
import { convexApi, getConvexClient, isConvexConfigured } from '../lib/convexClient';

const INITIAL_FORM = {
  fullName: '',
  whatsappNumber: '+254 ',
  email: '',
  county: DEFAULT_COUNTY,
  constituency: '',
  subCounty: '',
  ward: '',
  areasOfInterest: [],
  otherInterest: '',
  availability: [],
  skills: '',
  comments: '',
  consent: false,
};

export default function VolunteerPage({ onBackToHome }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleBackClick = (e) => {
    if (onBackToHome) {
      e.preventDefault();
      onBackToHome();
    }
  };

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError('');
  };

  const toggleMulti = (field, option) => {
    setForm((prev) => {
      const exists = prev[field].includes(option);
      const next = exists
        ? prev[field].filter((item) => item !== option)
        : [...prev[field], option];
      return {
        ...prev,
        [field]: next,
        ...(field === 'areasOfInterest' && option === 'Other' && exists
          ? { otherInterest: '' }
          : {}),
      };
    });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError('');
  };

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!normalizeClientWhatsApp(form.whatsappNumber)) {
      next.whatsappNumber =
        'Enter a valid Kenyan WhatsApp number (e.g., 0712345678, 712345678, or +254712345678).';
    }
    if (!isValidClientEmail(form.email)) {
      next.email = 'Please enter a valid email address or leave this field blank.';
    }
    if (!form.county.trim()) {
      next.county = 'Please select your county.';
    }
    if (!form.constituency.trim()) {
      next.constituency = 'Please enter your constituency.';
    }
    if (!form.subCounty.trim()) {
      next.subCounty = 'Please enter your sub-county.';
    }
    if (!form.ward.trim()) {
      next.ward = 'Please enter your ward.';
    }
    if (form.areasOfInterest.length === 0) {
      next.areasOfInterest = 'Please select at least one area of interest.';
    }
    if (form.availability.length === 0) {
      next.availability = 'Please select at least one availability option.';
    }
    if (!form.consent) {
      next.consent =
        'Please confirm you agree to be contacted regarding your volunteer application.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');

    if (!validate()) {
      setSubmitError('Please review the highlighted fields before submitting.');
      return;
    }

    const client = getConvexClient();
    if (!client || !isConvexConfigured) {
      setSubmitError(
        'The registration service is currently unavailable. Please try again later.'
      );
      return;
    }

    const normalizedWhatsApp = normalizeClientWhatsApp(form.whatsappNumber);
    setSubmitting(true);
    try {
      const res = await client.mutation(convexApi.volunteers.submit, {
        fullName: form.fullName.trim(),
        whatsappNumber: normalizedWhatsApp,
        email: form.email.trim() || undefined,
        county: form.county.trim(),
        constituency: form.constituency.trim(),
        subCounty: form.subCounty.trim(),
        ward: form.ward.trim(),
        areasOfInterest: form.areasOfInterest,
        otherInterest: form.areasOfInterest.includes('Other')
          ? form.otherInterest.trim() || undefined
          : undefined,
        availability: form.availability,
        skills: form.skills.trim() || undefined,
        comments: form.comments.trim() || undefined,
        consent: form.consent,
      });

      if (!res?.ok) {
        throw new Error('We could not confirm your submission. Please try again.');
      }

      setSubmitted(true);
      setForm(INITIAL_FORM);
      setErrors({});
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setSubmitError(
        err?.message || 'We could not submit your volunteer application. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="volunteer-shell">
      <header className="site-header site-header--scrolled">
        <div className="container site-header__bar">
          <a
            href="/"
            className="brand-link personal-brand"
            aria-label={`${candidate.fullName} — Back to Homepage`}
            onClick={handleBackClick}
          >
            <span className="personal-brand__monogram" aria-hidden="true">
              <img
                src={candidate.iconPath}
                alt=""
                width={42}
                height={42}
                className="personal-brand__avatar"
              />
            </span>
            <span className="personal-brand__text">
              <span className="personal-brand__name">{candidate.fullName}</span>
              <span className="personal-brand__role">Murang&apos;a Senate 2027</span>
            </span>
          </a>

          <a
            href="/"
            className="btn btn--outline-dark volunteer-back-btn"
            onClick={handleBackClick}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Homepage</span>
          </a>
        </div>
      </header>

      <main id="main-content" className="volunteer-main">
        <section className="volunteer-hero" aria-labelledby="volunteer-heading">
          <div className="container volunteer-hero__inner">
            <span className="eyebrow eyebrow--light">Get Involved &bull; {candidate.county}</span>
            <h1 id="volunteer-heading" className="volunteer-hero__title">
              Be Part of the Change
            </h1>
            <p className="volunteer-hero__lead">
              Join the team working towards a better future for Murang&rsquo;a. Register your
              interest in volunteering and help us connect with communities, organise activities,
              and spread the message.
            </p>
          </div>
        </section>

        <section className="section volunteer-body">
          <div className="container volunteer-layout">
            <aside className="volunteer-info" aria-label="How volunteering works">
              <div className="volunteer-info-card">
                <h2 className="volunteer-info-card__title">How It Works</h2>
                <p className="volunteer-info-card__text">
                  Complete the registration form with your contact details, location, and how you
                  would like to help. Our campaign team will review your application and reach out
                  to you directly on WhatsApp.
                </p>

                <ul className="volunteer-highlights">
                  <li>
                    <Users size={18} aria-hidden="true" />
                    <div>
                      <strong>Community-Led</strong>
                      <span>Connect neighbours across constituencies, sub-counties, and wards.</span>
                    </div>
                  </li>
                  <li>
                    <MessageCircle size={18} aria-hidden="true" />
                    <div>
                      <strong>WhatsApp Coordination</strong>
                      <span>Fast, direct follow-up from the campaign coordination team.</span>
                    </div>
                  </li>
                  <li>
                    <MapPin size={18} aria-hidden="true" />
                    <div>
                      <strong>Local Impact</strong>
                      <span>Contribute in the areas that match your skills and schedule.</span>
                    </div>
                  </li>
                  <li>
                    <ShieldCheck size={18} aria-hidden="true" />
                    <div>
                      <strong>Authorised Access</strong>
                      <span>
                        Submitted details are accessed only by authorised campaign team members to
                        review and follow up on volunteer applications.
                      </span>
                    </div>
                  </li>
                </ul>
              </div>
            </aside>

            <div className="volunteer-form-card">
              {submitted ? (
                <div className="volunteer-success" role="status" aria-live="polite">
                  <div className="volunteer-success__icon" aria-hidden="true">
                    <CheckCircle2 size={38} />
                  </div>
                  <h2>Application Received</h2>
                  <p>
                    Thank you for volunteering! Your details have been received. Our campaign team
                    will contact you through WhatsApp.
                  </p>
                  <div className="volunteer-success__actions">
                    <a
                      href="/"
                      className="btn btn--forest"
                      onClick={handleBackClick}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      <span>Return to Homepage</span>
                    </a>
                    <button
                      type="button"
                      className="btn btn--outline-dark"
                      onClick={() => setSubmitted(false)}
                    >
                      Submit Another Application
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="volunteer-form" noValidate>
                  <div className="volunteer-form__intro">
                    <h2>Volunteer Registration Form</h2>
                    <p>
                      Fields marked with <span className="req-mark">*</span> are required.
                    </p>
                  </div>

                  {/* A. Personal Information */}
                  <fieldset className="volunteer-fieldset">
                    <legend className="volunteer-legend">Personal Information</legend>

                    <div className="form-group">
                      <label htmlFor="vol-fullname" className="form-label">
                        Full Name <span className="req-mark">*</span>
                      </label>
                      <input
                        id="vol-fullname"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        className={`form-input ${errors.fullName ? 'form-input--error' : ''}`}
                        placeholder="Enter your full name"
                        value={form.fullName}
                        onChange={(e) => setField('fullName', e.target.value)}
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? 'err-fullname' : undefined}
                        required
                      />
                      {errors.fullName && (
                        <span id="err-fullname" className="field-error" role="alert">
                          {errors.fullName}
                        </span>
                      )}
                    </div>

                    <div className="volunteer-row-2">
                      <div className="form-group">
                        <label htmlFor="vol-whatsapp" className="form-label">
                          WhatsApp Number <span className="req-mark">*</span>
                        </label>
                        <input
                          id="vol-whatsapp"
                          name="whatsappNumber"
                          type="tel"
                          autoComplete="tel"
                          className={`form-input ${errors.whatsappNumber ? 'form-input--error' : ''}`}
                          placeholder="+254 712 345 678"
                          value={form.whatsappNumber}
                          onChange={(e) => setField('whatsappNumber', e.target.value)}
                          aria-invalid={Boolean(errors.whatsappNumber)}
                          aria-describedby={
                            errors.whatsappNumber
                              ? 'hint-whatsapp err-whatsapp'
                              : 'hint-whatsapp'
                          }
                          required
                        />
                        <span id="hint-whatsapp" className="field-hint">
                          Please provide an active WhatsApp number so the campaign team can contact
                          you.
                        </span>
                        {errors.whatsappNumber && (
                          <span id="err-whatsapp" className="field-error" role="alert">
                            {errors.whatsappNumber}
                          </span>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor="vol-email" className="form-label">
                          Email Address <span className="optional">(Optional)</span>
                        </label>
                        <input
                          id="vol-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          className={`form-input ${errors.email ? 'form-input--error' : ''}`}
                          placeholder="you@example.com"
                          value={form.email}
                          onChange={(e) => setField('email', e.target.value)}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'err-email' : undefined}
                        />
                        {errors.email && (
                          <span id="err-email" className="field-error" role="alert">
                            {errors.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </fieldset>

                  {/* B. Location Information */}
                  <fieldset className="volunteer-fieldset">
                    <legend className="volunteer-legend">Location Information</legend>
                    <p className="volunteer-fieldset__hint">
                      Enter your county, constituency, sub-county, and ward accurately so we can
                      connect you with your local team.
                    </p>

                    <div className="volunteer-row-2">
                      <div className="form-group">
                        <label htmlFor="vol-county" className="form-label">
                          County <span className="req-mark">*</span>
                        </label>
                        <select
                          id="vol-county"
                          name="county"
                          className={`form-input ${errors.county ? 'form-input--error' : ''}`}
                          value={form.county}
                          onChange={(e) => setField('county', e.target.value)}
                          aria-invalid={Boolean(errors.county)}
                          aria-describedby={errors.county ? 'err-county' : undefined}
                          required
                        >
                          {KENYA_COUNTIES.map((county) => (
                            <option key={county} value={county}>
                              {county}
                            </option>
                          ))}
                        </select>
                        {errors.county && (
                          <span id="err-county" className="field-error" role="alert">
                            {errors.county}
                          </span>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor="vol-constituency" className="form-label">
                          Constituency <span className="req-mark">*</span>
                        </label>
                        <input
                          id="vol-constituency"
                          name="constituency"
                          type="text"
                          className={`form-input ${errors.constituency ? 'form-input--error' : ''}`}
                          placeholder="Enter your constituency"
                          value={form.constituency}
                          onChange={(e) => setField('constituency', e.target.value)}
                          aria-invalid={Boolean(errors.constituency)}
                          aria-describedby={errors.constituency ? 'err-constituency' : undefined}
                          required
                        />
                        {errors.constituency && (
                          <span id="err-constituency" className="field-error" role="alert">
                            {errors.constituency}
                          </span>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor="vol-subcounty" className="form-label">
                          Sub-County <span className="req-mark">*</span>
                        </label>
                        <input
                          id="vol-subcounty"
                          name="subCounty"
                          type="text"
                          className={`form-input ${errors.subCounty ? 'form-input--error' : ''}`}
                          placeholder="Enter your sub-county"
                          value={form.subCounty}
                          onChange={(e) => setField('subCounty', e.target.value)}
                          aria-invalid={Boolean(errors.subCounty)}
                          aria-describedby={errors.subCounty ? 'err-subcounty' : undefined}
                          required
                        />
                        {errors.subCounty && (
                          <span id="err-subcounty" className="field-error" role="alert">
                            {errors.subCounty}
                          </span>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor="vol-ward" className="form-label">
                          Ward <span className="req-mark">*</span>
                        </label>
                        <input
                          id="vol-ward"
                          name="ward"
                          type="text"
                          className={`form-input ${errors.ward ? 'form-input--error' : ''}`}
                          placeholder="Enter your ward"
                          value={form.ward}
                          onChange={(e) => setField('ward', e.target.value)}
                          aria-invalid={Boolean(errors.ward)}
                          aria-describedby={errors.ward ? 'err-ward' : undefined}
                          required
                        />
                        {errors.ward && (
                          <span id="err-ward" className="field-error" role="alert">
                            {errors.ward}
                          </span>
                        )}
                      </div>
                    </div>
                  </fieldset>

                  {/* C. Areas of Interest */}
                  <fieldset className="volunteer-fieldset">
                    <legend className="volunteer-legend">
                      Areas of Interest <span className="req-mark">*</span>
                    </legend>
                    <p className="volunteer-fieldset__hint">Select all that apply.</p>

                    <div className="volunteer-check-grid">
                      {VOLUNTEER_INTERESTS.map((interest) => {
                        const checked = form.areasOfInterest.includes(interest);
                        return (
                          <label
                            key={interest}
                            className={`volunteer-check ${
                              checked ? 'volunteer-check--checked' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMulti('areasOfInterest', interest)}
                            />
                            <span>{interest}</span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.areasOfInterest && (
                      <span className="field-error" role="alert">
                        {errors.areasOfInterest}
                      </span>
                    )}

                    {form.areasOfInterest.includes('Other') && (
                      <div className="form-group" style={{ marginTop: '12px' }}>
                        <label htmlFor="vol-other-interest" className="form-label">
                          Describe Other Area of Interest{' '}
                          <span className="optional">(Optional)</span>
                        </label>
                        <input
                          id="vol-other-interest"
                          name="otherInterest"
                          type="text"
                          className="form-input"
                          placeholder="Tell us how you would like to contribute"
                          value={form.otherInterest}
                          onChange={(e) => setField('otherInterest', e.target.value)}
                          maxLength={240}
                        />
                      </div>
                    )}
                  </fieldset>

                  {/* D. Availability */}
                  <fieldset className="volunteer-fieldset">
                    <legend className="volunteer-legend">
                      Availability <span className="req-mark">*</span>
                    </legend>
                    <p className="volunteer-fieldset__hint">Select all that apply.</p>

                    <div className="volunteer-check-grid volunteer-check-grid--3">
                      {VOLUNTEER_AVAILABILITY.map((slot) => {
                        const checked = form.availability.includes(slot);
                        return (
                          <label
                            key={slot}
                            className={`volunteer-check ${
                              checked ? 'volunteer-check--checked' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMulti('availability', slot)}
                            />
                            <span>{slot}</span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.availability && (
                      <span className="field-error" role="alert">
                        {errors.availability}
                      </span>
                    )}
                  </fieldset>

                  {/* E. Additional Information */}
                  <fieldset className="volunteer-fieldset">
                    <legend className="volunteer-legend">Additional Information</legend>

                    <div className="form-group">
                      <label htmlFor="vol-skills" className="form-label">
                        Skills or Previous Volunteering Experience{' '}
                        <span className="optional">(Optional)</span>
                      </label>
                      <textarea
                        id="vol-skills"
                        name="skills"
                        rows={3}
                        className="form-input form-textarea"
                        placeholder="Share any relevant skills, leadership roles, or volunteering experience"
                        value={form.skills}
                        onChange={(e) => setField('skills', e.target.value)}
                        maxLength={1500}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="vol-comments" className="form-label">
                        Additional Comments <span className="optional">(Optional)</span>
                      </label>
                      <textarea
                        id="vol-comments"
                        name="comments"
                        rows={3}
                        className="form-input form-textarea"
                        placeholder="Anything else you would like our campaign team to know"
                        value={form.comments}
                        onChange={(e) => setField('comments', e.target.value)}
                        maxLength={1500}
                      />
                    </div>
                  </fieldset>

                  {/* F. Consent */}
                  <div className="volunteer-consent">
                    <label
                      className={`volunteer-consent__label ${
                        errors.consent ? 'volunteer-consent__label--error' : ''
                      }`}
                    >
                      <input
                        id="vol-consent"
                        name="consent"
                        type="checkbox"
                        checked={form.consent}
                        onChange={(e) => setField('consent', e.target.checked)}
                        aria-invalid={Boolean(errors.consent)}
                        aria-describedby={errors.consent ? 'err-consent' : undefined}
                        required
                      />
                      <span>
                        I agree to be contacted by the Mburu Njoroge campaign team regarding my
                        volunteer application. <span className="req-mark">*</span>
                      </span>
                    </label>
                    {errors.consent && (
                      <span id="err-consent" className="field-error" role="alert">
                        {errors.consent}
                      </span>
                    )}
                  </div>

                  {submitError && (
                    <div className="tx-banner tx-banner--error" role="alert">
                      <AlertCircle size={18} aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="volunteer-submit-row">
                    <button
                      type="submit"
                      className="btn btn--forest volunteer-submit-btn"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="spin" aria-hidden="true" />
                          <span>Submitting Application…</span>
                        </>
                      ) : (
                        <span>Submit Volunteer Application</span>
                      )}
                    </button>

                    <a
                      href="/"
                      className="link-btn"
                      onClick={handleBackClick}
                    >
                      Cancel &amp; Return Home
                    </a>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="volunteer-footer">
        <div className="container volunteer-footer__inner">
          <span>
            &copy; {new Date().getFullYear()} {candidate.fullName}. All rights reserved.
          </span>
          <a href="/" onClick={handleBackClick}>
            Return to Homepage
          </a>
        </div>
      </footer>
    </div>
  );
}
