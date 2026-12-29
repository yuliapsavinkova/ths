import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { Send, Check, RotateCcw, AlertCircle, Sparkles, Mail, MessageSquare } from 'lucide-react';
import { PawIcon } from './Icons';
import { PawWatermark } from './PawWatermark';
import { EmailTrigger } from './EmailTrigger';
import { EMAIL_REGEX } from '../utils/emailUtils';

export const FeedbackSection: React.FC = () => {
  const [message, setMessage] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [hpTrap, setHpTrap] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationMeta, setConfirmationMeta] = useState<{
    emailConfigured?: boolean;
    emailSent?: boolean;
  }>({});

  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const handleContactFocus = (event: Event) => {
      const detail = (event as CustomEvent<{ preset?: string }>).detail;
      if (detail?.preset === 'flexible-arrangement') {
        setIsSuccess(false);
      }

      window.setTimeout(() => {
        messageInputRef.current?.focus({ preventScroll: true });
      }, 320);
    };

    window.addEventListener('contact:focus', handleContactFocus);
    return () => {
      window.removeEventListener('contact:focus', handleContactFocus);
    };
  }, []);

  const trimmedEmail = email.trim();
  const isEmailInvalid = Boolean(trimmedEmail && !EMAIL_REGEX.test(trimmedEmail));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setErrorMessage('Please write a short message before sending.');
      return;
    }

    if (!trimmedEmail || isEmailInvalid) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/submit-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: message.trim(),
          email: trimmedEmail,
          hpTrap,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || data.success === false) {
        throw new Error(data?.message || 'Failed to send your message. Please try again.');
      }

      setConfirmationMeta({
        emailConfigured: data.emailConfigured,
        emailSent: data.emailSent,
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      console.error('Contact form submit error:', err);
      const msg =
        err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setMessage('');
    setEmail('');
    setHpTrap('');
    setIsSuccess(false);
    setErrorMessage(null);
    setConfirmationMeta({});
  };

  const successDescription =
    confirmationMeta.emailConfigured === false
      ? 'Your message has been saved in local preview mode (email notifications are not configured in this environment).'
      : "Your message has been sent directly to my inbox — I'll get back to you soon.";

  return (
    <section
      id="feedback-section"
      className="feedback-section"
      aria-labelledby="feedback-section-title"
    >
      {/* Ambient background glows and decorative watermarks */}
      <div className="feedback-bg-glow" aria-hidden="true" />
      <PawWatermark position="left" size={160} />
      <PawWatermark position="right" size={190} />

      <div className="feedback-container" id="feedback-container-wrap">
        <div className="section-header text-center align-center" id="feedback-header-box">
          <span className="section-tag" id="feedback-badge-tag">
            <PawIcon size={14} /> Contact Me
          </span>
          <h2 className="section-title" id="feedback-section-title">
            Get in Touch
          </h2>
          <p className="section-subtitle" id="feedback-subtitle-desc">
            Ask about services, travel plans, or availability.
          </p>
        </div>

        <div className="feedback-card" id="feedback-main-card">
          {isSuccess ? (
            <div
              className="feedback-success-box"
              id="feedback-success-state"
              role="status"
              aria-live="polite"
            >
              <div className="feedback-success-icon" id="feedback-success-icon-el">
                <Check size={28} aria-hidden="true" />
              </div>
              <h3 className="feedback-success-title" id="feedback-success-heading">
                Message Sent!
              </h3>
              <p className="feedback-success-desc" id="feedback-success-message">
                {successDescription}
              </p>
              <button
                type="button"
                className="btn btn-fill"
                id="feedback-reset-action-btn"
                onClick={handleReset}
              >
                <RotateCcw size={14} aria-hidden="true" /> Send Another Message
              </button>
            </div>
          ) : (
            <form
              className="feedback-form"
              id="feedback-submission-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="hp-field" aria-hidden="true">
                <label htmlFor="feedback-hp-x9">Leave this field empty</label>
                <input
                  id="feedback-hp-x9"
                  name="hp_x9_confirm"
                  type="text"
                  value={hpTrap}
                  onChange={(e) => setHpTrap(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  data-1p-ignore="true"
                  data-lpignore="true"
                  data-bwignore="true"
                />
              </div>

              {/* Email field */}
              <div className="feedback-field" id="feedback-email-field-box">
                <label
                  htmlFor="feedback-email-input"
                  className="feedback-label"
                  id="feedback-email-label"
                >
                  <Mail size={12} aria-hidden="true" />
                  <span>Your Email</span>
                </label>
                <input
                  type="email"
                  id="feedback-email-input"
                  className="feedback-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  maxLength={150}
                  autoComplete="email"
                  required
                  aria-invalid={isEmailInvalid}
                  aria-describedby={isEmailInvalid ? 'feedback-email-error' : undefined}
                />
                {isEmailInvalid && (
                  <p className="feedback-status-error" id="feedback-email-error">
                    Please enter a valid email address.
                  </p>
                )}
              </div>

              {/* Message field */}
              <div className="feedback-field" id="feedback-message-field-box">
                <label htmlFor="feedback-message-input" className="feedback-label">
                  <MessageSquare size={12} aria-hidden="true" />
                  <span>Message</span>
                </label>
                <textarea
                  ref={messageInputRef}
                  id="feedback-message-input"
                  className="feedback-textarea"
                  placeholder="Share your destination, rough dates, or question..."
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  maxLength={3000}
                  rows={5}
                  required
                />
              </div>

              {/* Error banner if any */}
              {errorMessage && (
                <div className="feedback-error-banner" id="feedback-error-alert" role="alert">
                  <AlertCircle size={16} className="feedback-error-banner-icon" aria-hidden="true" />
                  <div className="feedback-error-banner-content">
                    <p className="feedback-error-banner-text">{errorMessage}</p>
                    <p className="feedback-error-banner-fallback">
                      If the issue persists, you can email me directly at{' '}
                      <EmailTrigger
                        subject="House & Pet Sitting Inquiry"
                        className="feedback-error-fallback-link"
                        ariaLabel="Email Yulia directly"
                      />
                      .
                    </p>
                  </div>
                </div>
              )}

              {/* Actions & Submit */}
              <div className="feedback-actions" id="feedback-actions-bar">
                <button
                  type="submit"
                  id="feedback-submit-btn"
                  className="btn btn-fill btn-auto-sm"
                  disabled={isSubmitting || !message.trim() || !trimmedEmail || isEmailInvalid}
                >
                  {isSubmitting ? (
                    <>
                      <Sparkles size={16} aria-hidden="true" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} aria-hidden="true" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
                <p className="feedback-direct-note">
                  Prefer email? Reach me at{' '}
                  <EmailTrigger
                    subject="House & Pet Sitting Inquiry"
                    className="feedback-direct-email-link"
                    ariaLabel="Email Yulia directly"
                  />
                  .
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default FeedbackSection;
