import React from 'react';
import { AlertCircle, Info, Send, Sparkles } from 'lucide-react';
import { SPECIALIZED_CARE_OPTIONS } from '../data/site';
import { ESTIMATE_POLICY } from '../data/policies';
import { formatHumanDate } from '../utils/calendarUtils';
import { formatPetTypeLabel } from '../utils/formatUtils';
import type { PricingBreakdown } from '../utils/pricingUtils';
import { EmailTrigger } from './EmailTrigger';
import { InfoTooltip } from './InfoTooltip';

interface BookingReceiptCardProps {
  startDate: string;
  endDate: string;
  effectiveDuration: number;
  dogCount: number;
  catCount: number;
  otherCount: number;
  pricing: PricingBreakdown;
  isRepeatClient: boolean;
  onRepeatClientChange: (checked: boolean) => void;
  submitError: string | null;
  isSubmitting: boolean;
  isFormValid: boolean;
  hasRequiredContact: boolean;
  isEmailValid: boolean;
}

export function BookingReceiptCard({
  startDate,
  endDate,
  effectiveDuration,
  dogCount,
  catCount,
  otherCount,
  pricing,
  isRepeatClient,
  onRepeatClientChange,
  submitError,
  isSubmitting,
  isFormValid,
  hasRequiredContact,
  isEmailValid,
}: BookingReceiptCardProps) {
  const totalPets = dogCount + catCount + otherCount;
  const nightLabel = effectiveDuration === 1 ? 'night' : 'nights';
  const petsSummary =
    totalPets === 0 ? 'No pets added' : formatPetTypeLabel({ dogCount, catCount, otherCount });

  return (
    <div className="bms-receipt-card bms-step-5">
      <div className="bms-receipt-header">
        <div className="bms-step-title bms-review-title">
          <span>Review & Submit</span>
        </div>
        <div className="bms-nights-pill">
          <span>
            {effectiveDuration} {nightLabel}
          </span>
        </div>
      </div>

      {/* Dynamic Dates Badge */}
      <div className="bms-receipt-dates">
        <div>
          <span className="bms-date-label">Check-in</span>
          <span className="bms-date-val">{startDate ? formatHumanDate(startDate) : '---'}</span>
        </div>
        <div className="bms-arrow-sep">➔</div>
        <div>
          <span className="bms-date-label">Check-out</span>
          <span className="bms-date-val">{endDate ? formatHumanDate(endDate) : '---'}</span>
        </div>
      </div>

      {/* Pets Summary Row */}
      <div className="bms-receipt-pets">
        <div>
          <span className="bms-pets-label">Selected Pets</span>
          <span className="bms-pets-val">{petsSummary}</span>
        </div>
      </div>

      {/* Line items */}
      <div className="bms-line-items">
        <div className="bms-line-item">
          <span className="bms-item-name">
            Base Rate ({effectiveDuration} {nightLabel})
          </span>
          <span className="bms-item-price">${pricing.baseRate}</span>
        </div>

        {pricing.petSurcharge > 0 && (
          <div className="bms-line-item">
            <span className="bms-item-name">
              Pet Surcharge
              <InfoTooltip
                content={
                  <span className="bms-tooltip-multiline">
                    <span>1st pet included in base rate</span>
                    <span>+$10/day per dog</span>
                    <span>+$5/day per cat or other</span>
                  </span>
                }
                iconSize={13}
                align="left"
                ariaLabel="Pet surcharge details"
              />
            </span>
            <span className="bms-item-price">+${pricing.petSurcharge}</span>
          </div>
        )}

        {pricing.seniorSurcharge > 0 && (
          <div className="bms-line-item">
            <span className="bms-item-name">{SPECIALIZED_CARE_OPTIONS.highEnergy.label}</span>
            <span className="bms-item-price">+${pricing.seniorSurcharge}</span>
          </div>
        )}

        {pricing.medsSurcharge > 0 && (
          <div className="bms-line-item">
            <span className="bms-item-name">{SPECIALIZED_CARE_OPTIONS.medications.label}</span>
            <span className="bms-item-price">+${pricing.medsSurcharge}</span>
          </div>
        )}

        {pricing.gardenSurcharge > 0 && (
          <div className="bms-line-item">
            <span className="bms-item-name">{SPECIALIZED_CARE_OPTIONS.garden.label}</span>
            <span className="bms-item-price">+${pricing.gardenSurcharge}</span>
          </div>
        )}

        {/* Repeat Client Discount (Combined Checkbox & Line Item) */}
        <label
          htmlFor="bms-repeat-client-toggle"
          className={`bms-line-item bms-repeat-client-line ${isRepeatClient ? 'is-active' : ''}`}
          id="bms-receipt-repeat-discount-row"
        >
          <span className="bms-item-name bms-repeat-item-name">
            <input
              id="bms-repeat-client-toggle"
              type="checkbox"
              checked={isRepeatClient}
              onChange={(e) => onRepeatClientChange(e.target.checked)}
              onClick={(e) => e.stopPropagation()}
              className="bms-checkbox"
            />
            <span>Repeat Client</span>
          </span>
          <span
            className={`bms-item-price bms-repeat-item-price ${
              isRepeatClient ? 'bms-discount-active' : 'bms-discount-dormant'
            }`}
          >
            {isRepeatClient && pricing.repeatClientDiscount > 0
              ? `-$${pricing.repeatClientDiscount}`
              : '10% off'}
          </span>
        </label>
      </div>

      {/* Bottom section (Total Estimate & Submit CTA) */}
      <div className="bms-receipt-bottom-group">
        <div className="bms-receipt-total">
          <div className="bms-total-row">
            <span className="bms-total-label">Total Estimate</span>
            <span className="bms-total-price">${pricing.total}</span>
          </div>
          <div className="bms-per-night">
            ~<span className="bms-per-night-amount">${pricing.perDay.toFixed(2)}</span>
            /night
          </div>
        </div>

        {/* Submission Error Banner */}
        {submitError && (
          <div className="bms-error-banner" id="bms-submit-error-alert" role="alert">
            <AlertCircle size={16} className="bms-error-banner-icon" aria-hidden="true" />
            <div className="bms-error-banner-content">
              <p className="bms-error-banner-text">{submitError}</p>
              <p className="bms-error-banner-fallback">
                You can also email me directly at{' '}
                <EmailTrigger
                  className="bms-error-fallback-link"
                  ariaLabel="Email Yulia directly"
                />
                .
              </p>
            </div>
          </div>
        )}

        {/* CTA submit button */}
        <button
          type="submit"
          disabled={isSubmitting || !isFormValid}
          className="btn btn-fill btn-block"
        >
          {isSubmitting ? (
            <>
              <Sparkles size={16} aria-hidden="true" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Send size={16} aria-hidden="true" />
              <span>Send Sit Request</span>
            </>
          )}
        </button>

        {/* Status note bar under button */}
        <div className="bms-cta-status-bar">
          {!hasRequiredContact ? (
            <span className="bms-status-hint bms-status-pending">
              * Please enter your name &amp; email
            </span>
          ) : !isEmailValid ? (
            <span className="bms-status-hint bms-status-error">
              * Please enter a valid email address
            </span>
          ) : (
            <span className="bms-status-hint bms-status-ready">
              ✓ All required fields complete
            </span>
          )}
        </div>

        {/* Non-binding Estimate Disclosure */}
        <div className="bms-estimate-disclosure" id="bms-receipt-estimate-disclosure">
          <Info size={13} className="bms-estimate-disclosure-icon" aria-hidden="true" />
          <span className="bms-estimate-disclosure-text">
            <strong>{ESTIMATE_POLICY.label}</strong> {ESTIMATE_POLICY.text}
          </span>
        </div>
      </div>
    </div>
  );
}
