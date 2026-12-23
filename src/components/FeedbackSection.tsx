import React, { useState, FormEvent } from 'react';
import { 
  Send, 
  Check, 
  RotateCcw, 
  AlertCircle,
  Sparkles,
  Mail,
} from 'lucide-react';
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

  const trimmedEmail = email.trim();
  const isEmailInvalid = Boolean(trimmedEmail && !EMAIL_REGEX.test(trimmedEmail));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setErrorMessage('Please type your feedback before sending.');
      return;
    }

    if (isEmailInvalid) {
      setErrorMessage('Please provide a valid email address or leave the field blank.');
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
          email: trimmedEmail || undefined,
          hpTrap,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || data.success === false) {
        throw new Error(data?.message || 'Failed to submit feedback. Please try again.');
      }

      setConfirmationMeta({
        emailConfigured: data.emailConfigured,
        emailSent: data.emailSent,
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      console.error('Feedback submit error:', err);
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
      ? 'Your feedback has been saved in local preview mode (email notifications are not configured in this environment).'
      : 'Your message has been sent directly to my inbox.';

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
        <div className="feedback-card" id="feedback-main-card">
          {/* Header */}
          <div className="feedback-header" id="feedback-header-box">
            <span className="feedback-badge" id="feedback-badge-tag">
              <PawIcon size={12} /> Thoughts?
            </span>
            <h2 className="feedback-title" id="feedback-section-title">
              Have a Question, Feedback, or Suggestions?
            </h2>
            <p className="feedback-subtitle" id="feedback-subtitle-desc">
              I'd love to hear from you.
            </p>
          </div>

          {isSuccess ? (
            <div
              className="feedback-success-box"
              id="feedback-success-state"
              role="status"
              aria-live="polite"
            >
              <div className="feedback-success-icon" id="feedback-success-icon-el">
                <Check size={28} />
              </div>
              <h3 className="feedback-success-title" id="feedback-success-heading">
                Thank You for Your Feedback!
              </h3>
              <p className="feedback-success-desc" id="feedback-success-message">
                {successDescription}
              </p>
              <button
                type="button"
                className="feedback-reset-btn"
                id="feedback-reset-action-btn"
                onClick={handleReset}
              >
                <RotateCcw size={14} /> Send Another Note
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
              {/* Optional Email field */}
              <div className="feedback-field" id="feedback-email-field-box">
                <label
                  htmlFor="feedback-email-input"
                  className="feedback-label"
                  id="feedback-email-label"
                >
                  <Mail size={12} /> Email (optional)
                </label>
                <input
                  type="email"
                  id="feedback-email-input"
                  className="feedback-input"
                  placeholder="e.g. john@mail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  maxLength={150}
                  autoComplete="email"
                  aria-label="Email (optional)"
                  aria-invalid={isEmailInvalid}
                  aria-describedby={isEmailInvalid ? 'feedback-email-error' : undefined}
                />
                {isEmailInvalid && (
                  <p className="feedback-status-error" id="feedback-email-error">
                    Please enter a valid email address or leave this field blank.
                  </p>
                )}
              </div>

              {/* Message field */}
              <div className="feedback-field" id="feedback-message-field-box">
                <label htmlFor="feedback-message-input" className="sr-only">
                  Your questions, thoughts, ideas, or suggestions...
                </label>
                <textarea
                  id="feedback-message-input"
                  className="feedback-textarea"
                  placeholder="Your questions, thoughts, ideas, or suggestions..."
                  aria-label="Your questions, thoughts, ideas, or suggestions..."
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  maxLength={3000}
                  rows={4}
                  required
                />
              </div>

              {/* Error banner if any */}
              {errorMessage && (
                <div className="feedback-error-banner" id="feedback-error-alert" role="alert">
                  <AlertCircle size={16} className="feedback-error-banner-icon" />
                  <div className="feedback-error-banner-content">
                    <p className="feedback-error-banner-text">{errorMessage}</p>
                    <p className="feedback-error-banner-fallback">
                      If the issue persists, you can email me directly at{' '}
                      <EmailTrigger
                        subject="Website Feedback"
                        className="feedback-error-fallback-link"
                        ariaLabel="Email Yulia with website feedback"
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
                  className="feedback-submit-btn"
                  disabled={isSubmitting || !message.trim()}
                >
                  {isSubmitting ? (
                    <>
                      <Sparkles size={16} />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>Submit Feedback</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default FeedbackSection;
