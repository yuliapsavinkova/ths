import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { PrivacyDisclosure } from './PrivacyDisclosure';
import { InfoTooltip } from './InfoTooltip';
import { BookingConfirmation } from './BookingConfirmation';
import ReferralPerkCard from './ReferralPerkCard';
import { PawIcon } from './Icons';
import { SPECIALIZED_CARE_OPTIONS } from '../data';
import {
  getDatesDiff,
  calculateEndDateStr,
  calculateEndDateWithMonths,
  formatHumanDate,
} from '../utils/calendarUtils';
import { calculateBookingPricing, PricingBreakdown } from '../utils/pricingUtils';
import { BookingRequest } from '../types';
import {
  Calendar,
  Plus,
  Minus,
  User,
  Mail,
  Phone,
  MapPin,
  MessageSquare,
  Info,
  AlertCircle,
} from 'lucide-react';

interface MilestonePreset {
  days?: number;
  months?: number;
  label: string;
  sublabel: string;
  price: string;
}

const MILESTONE_PRESETS: MilestonePreset[] = [
  { days: 7, label: '1 Week', sublabel: '7 Nights', price: '$299' },
  { days: 30, months: 1, label: '1 Month', sublabel: '30 Nights', price: '$999' },
];

interface BookMySitProps {
  initialDuration?: number;
  initialPetType?: 'dog' | 'cat' | 'mixed' | 'other' | 'none';
  initialPetCount?: number;
  initialHasMedications?: boolean;
  initialHasSeniorPets?: boolean;
  initialStartDate?: string;
  initialEndDate?: string;
}

export default function BookMySit({
  initialDuration = 30,
  initialPetType = 'none',
  initialPetCount = 0,
  initialHasMedications = false,
  initialHasSeniorPets = false,
  initialStartDate = '',
  initialEndDate = '',
}: BookMySitProps) {
  // System date anchor for min picker limits
  const todayStr = new Date().toISOString().split('T')[0];

  // ─── DATE & DURATION STATE ───
  const [startDate, setStartDate] = useState<string>(() => {
    if (initialStartDate) return initialStartDate;
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    if (initialEndDate) return initialEndDate;
    if (initialStartDate && initialDuration) {
      return calculateEndDateStr(initialStartDate, initialDuration);
    }
    const defaultEnd = new Date();
    defaultEnd.setDate(defaultEnd.getDate() + initialDuration);
    return defaultEnd.toISOString().split('T')[0];
  });
  const [duration, setDuration] = useState<number>(initialDuration);

  // ─── PET PROFILE STATE ───
  const [dogCount, setDogCount] = useState<number>(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'dog') return safeCount;
    if (initialPetType === 'mixed') return Math.max(1, Math.floor(safeCount / 2));
    return 0;
  });
  const [catCount, setCatCount] = useState<number>(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'cat') return safeCount;
    if (initialPetType === 'mixed') return Math.max(1, Math.ceil(safeCount / 2));
    return 0;
  });
  const [otherCount, setOtherCount] = useState<number>(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'other') return safeCount;
    return 0;
  });

  // ─── CARE OPTIONS ───
  const [hasMedications, setHasMedications] = useState<boolean>(initialHasMedications);
  const [hasSeniorPets, setHasSeniorPets] = useState<boolean>(initialHasSeniorPets);
  const [largeGarden, setLargeGarden] = useState<boolean>(false);

  // ─── CONTACT & CLIENT PERKS ───
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [isRepeatClient, setIsRepeatClient] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');
  const [hpTrap, setHpTrap] = useState<string>('');

  // ─── SYSTEM STATUS ───
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationMeta, setConfirmationMeta] = useState<{
    clientConfirmationSent?: boolean;
    emailConfigured?: boolean;
  }>({});
  const [submittedBooking, setSubmittedBooking] = useState<BookingRequest | null>(null);

  // DOM Refs for smooth viewport alignment across mobile / iOS Safari
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const successPanelRef = useRef<HTMLDivElement | null>(null);

  // Reliable scroll helper to ensure the booking header and active content stay in view
  const scrollToBookingTop = () => {
    // Unfocus any active inputs or submit buttons to dismiss mobile keyboards
    if (document.activeElement && 'blur' in document.activeElement) {
      (document.activeElement as HTMLElement).blur();
    }

    const targetElement =
      document.getElementById('booking-section-header') ||
      document.getElementById('booking-form-section') ||
      widgetRef.current;

    if (targetElement) {
      const headerOffset = 90; // Clearance for mobile/desktop sticky header
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = targetElement.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = Math.max(0, elementPosition - headerOffset);

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  // Scroll to success panel immediately and after DOM reflow
  useEffect(() => {
    if (isSuccess) {
      scrollToBookingTop();
      const timer = setTimeout(() => {
        scrollToBookingTop();
        if (successPanelRef.current) {
          successPanelRef.current.focus({ preventScroll: true });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isSuccess]);

  // ─── PRICING BREAKDOWN ───
  const [pricing, setPricing] = useState<PricingBreakdown>({
    baseRate: 999,
    petSurcharge: 0,
    petSurchargePerNight: 0,
    seniorSurcharge: 0,
    medsSurcharge: 0,
    gardenSurcharge: 0,
    durationDiscount: 0,
    homeOnlyDiscount: 0,
    repeatClientDiscount: 0,
    total: 999,
    perDay: 33.3,
  });

  // Synchronize internal state with changes to props
  useEffect(() => {
    if (initialStartDate) setStartDate(initialStartDate);
    if (initialEndDate) setEndDate(initialEndDate);
    if (initialDuration) setDuration(initialDuration);
  }, [initialStartDate, initialEndDate, initialDuration]);

  useEffect(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'dog') {
      setDogCount(safeCount);
      setCatCount(0);
      setOtherCount(0);
    } else if (initialPetType === 'cat') {
      setDogCount(0);
      setCatCount(safeCount);
      setOtherCount(0);
    } else if (initialPetType === 'mixed') {
      setDogCount(Math.max(1, Math.floor(safeCount / 2)));
      setCatCount(Math.max(1, Math.ceil(safeCount / 2)));
      setOtherCount(0);
    } else if (initialPetType === 'other') {
      setDogCount(0);
      setCatCount(0);
      setOtherCount(safeCount);
    } else {
      setDogCount(0);
      setCatCount(0);
      setOtherCount(0);
    }
  }, [initialPetType, initialPetCount]);

  useEffect(() => {
    setHasMedications(initialHasMedications);
  }, [initialHasMedications]);

  useEffect(() => {
    setHasSeniorPets(initialHasSeniorPets);
  }, [initialHasSeniorPets]);

  // Sync dates & duration
  useEffect(() => {
    if (startDate && endDate) {
      const computedNights = getDatesDiff(startDate, endDate);
      if (computedNights !== duration) {
        setDuration(computedNights);
      }
    }
  }, [startDate, endDate]);

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val) {
      if (!endDate || endDate <= val) {
        const computedEnd = calculateEndDateStr(val, Math.max(1, duration));
        setEndDate(computedEnd);
      } else {
        const computedNights = getDatesDiff(val, endDate);
        setDuration(Math.max(1, computedNights));
      }
    }
  };

  const handleEndDateChange = (val: string) => {
    if (!val) {
      setEndDate('');
      return;
    }
    const currentStart = startDate || todayStr;
    if (val <= currentStart) {
      // Enforce at least 1 night
      const adjustedEnd = calculateEndDateStr(currentStart, 1);
      setEndDate(adjustedEnd);
      setDuration(1);
    } else {
      setEndDate(val);
      const computedNights = getDatesDiff(currentStart, val);
      setDuration(Math.max(1, computedNights));
    }
  };

  const handleMilestoneSelect = (item: MilestonePreset) => {
    const start = startDate || todayStr;
    if (!startDate) {
      setStartDate(start);
    }
    let end = '';
    let nightsCount = 1;
    if (item.months) {
      end = calculateEndDateWithMonths(start, item.months);
      nightsCount = getDatesDiff(start, end);
    } else if (item.days) {
      end = calculateEndDateStr(start, item.days);
      nightsCount = item.days;
    }
    setEndDate(end);
    setDuration(Math.max(1, nightsCount));
  };

  // Listen for milestone selections from hero rate badge circle
  useEffect(() => {
    const applyMilestoneDetail = (detail?: { type?: 'week' | 'month'; days?: number }) => {
      if (detail?.type === 'week' || detail?.days === 7) {
        handleMilestoneSelect(MILESTONE_PRESETS[0]);
      } else if (detail?.type === 'month' || detail?.days === 30) {
        handleMilestoneSelect(MILESTONE_PRESETS[1]);
      }
    };

    const win = window as Window & {
      __bmsPendingMilestone?: { type?: 'week' | 'month'; days?: number };
    };
    if (win.__bmsPendingMilestone) {
      applyMilestoneDetail(win.__bmsPendingMilestone);
      delete win.__bmsPendingMilestone;
    }

    const handleMilestoneEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ type?: 'week' | 'month'; days?: number }>;
      delete win.__bmsPendingMilestone;
      applyMilestoneDetail(customEvent.detail);
    };
    window.addEventListener('bms-select-milestone', handleMilestoneEvent);
    return () => {
      window.removeEventListener('bms-select-milestone', handleMilestoneEvent);
    };
  }, [startDate]);

  // Pricing Engine (ensuring line items and totals add up with 100% mathematical consistency)
  useEffect(() => {
    const computedPricing = calculateBookingPricing({
      duration,
      dogCount,
      catCount,
      otherCount,
      hasSeniorPets,
      hasMedications,
      largeGarden,
      isRepeatClient,
    });
    setPricing(computedPricing);
  }, [
    duration,
    dogCount,
    catCount,
    otherCount,
    hasMedications,
    hasSeniorPets,
    largeGarden,
    isRepeatClient,
  ]);

  const handleReset = () => {
    const today = new Date();
    const defaultEnd = new Date();
    defaultEnd.setDate(defaultEnd.getDate() + 30);

    setStartDate(today.toISOString().split('T')[0]);
    setEndDate(defaultEnd.toISOString().split('T')[0]);
    setDuration(30);

    setDogCount(0);
    setCatCount(0);
    setOtherCount(0);

    setHasMedications(false);
    setHasSeniorPets(false);
    setLargeGarden(false);

    setName('');
    setEmail('');
    setPhone('');
    setLocation('');
    setIsRepeatClient(false);
    setNotes('');
    setHpTrap('');
    setSubmittedBooking(null);
    setSubmitError(null);
    setConfirmationMeta({});
    setIsSuccess(false);

    // Scroll to the start of the form immediately and after DOM expansion
    scrollToBookingTop();
    setTimeout(() => {
      scrollToBookingTop();
    }, 60);
  };

  const trimmedEmail = email.trim();
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

  const isFormValid =
    name.trim().length > 0 &&
    isEmailValid &&
    duration >= 1 &&
    Boolean(startDate) &&
    Boolean(endDate) &&
    dogCount + catCount + otherCount <= 4;

  const getCurrentBookingData = (): BookingRequest => {
    const derivedPetType =
      (dogCount > 0 && catCount > 0) ||
      (dogCount > 0 && otherCount > 0) ||
      (catCount > 0 && otherCount > 0)
        ? 'mixed'
        : dogCount > 0
          ? 'dog'
          : catCount > 0
            ? 'cat'
            : otherCount > 0
              ? 'other'
              : 'none';

    return {
      name,
      email,
      phone,
      location,
      isRepeatClient,
      startDate,
      endDate,
      duration: Math.max(1, duration),
      petCount: dogCount + catCount + otherCount,
      petType: derivedPetType,
      dogCount,
      catCount,
      otherCount,
      hasMedications,
      hasSeniorPets,
      largeGarden,
      notes,
      pricing,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!name.trim()) {
      setSubmitError('Please enter your name before submitting.');
      return;
    }

    if (!isEmailValid) {
      setSubmitError('Please enter a valid email address so I can follow up with you.');
      return;
    }

    if (!isFormValid) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const bookingPayload = getCurrentBookingData();

    try {
      const response = await fetch('/api/submit-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...bookingPayload, hpTrap, source: 'bookmysit_v2' }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || data.success === false) {
        throw new Error(
          data?.message ||
            'Unable to submit your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
        );
      }

      setSubmittedBooking(bookingPayload);
      setConfirmationMeta({
        clientConfirmationSent: data.clientConfirmationSent,
        emailConfigured: data.emailConfigured,
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      console.error('Booking submit error:', err);
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit your booking request right now. Please try again or email sitterjourney@gmail.com directly.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="booking-form-section">
      <div className="wrap" id="booking-section-wrap">
        <div className="section-header" id="booking-section-header">
          <span className="section-tag">
            <PawIcon size={14} /> Book A Sit
          </span>
          <h2 className="section-title">Your Trip Details</h2>
          <p className="section-subtitle">
            Tell me about your travel dates, location, pets, and any special needs.
          </p>
        </div>

        <div id="bookmysit-app-widget" ref={widgetRef} className="bms-flex-outer-container">
      {isSuccess ? (
        <BookingConfirmation
          booking={submittedBooking || getCurrentBookingData()}
          onReset={handleReset}
          panelRef={successPanelRef}
          clientConfirmationSent={confirmationMeta.clientConfirmationSent}
          emailConfigured={confirmationMeta.emailConfigured}
        />
      ) : (
        <form onSubmit={handleSubmit} className="bms-form">
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="bms-hp-x9">Leave this field empty</label>
            <input
              id="bms-hp-x9"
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
          <div className="bms-form-flex-container">
            <div className="bms-flex-col bms-col-left">
              {/* STEP 1: DATES & STAY LENGTH */}
              <div className="bms-step-group bms-step-1">
                <div className="bms-step-title">
                  <span className="bms-number">1</span>
                  Travel Dates
                </div>

                <div className="bms-dates-row">
                  <div className="bms-input-wrapper">
                    <label htmlFor="bms-start-date-input" className="bms-input-icon-label">
                      <Calendar size={12} /> Start Date
                    </label>
                    <input
                      id="bms-start-date-input"
                      type="date"
                      required
                      min={todayStr}
                      value={startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="bms-date-input"
                      aria-label="Start date"
                    />
                  </div>
                  <div className="bms-input-wrapper">
                    <label htmlFor="bms-end-date-input" className="bms-input-icon-label">
                      <Calendar size={12} /> End Date
                    </label>
                    <input
                      id="bms-end-date-input"
                      type="date"
                      required
                      min={calculateEndDateStr(startDate || todayStr, 1)}
                      value={endDate}
                      onChange={(e) => handleEndDateChange(e.target.value)}
                      className="bms-date-input"
                      aria-label="End date"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 2: PET COUNTS (Horizontal compact counter) */}
              <div className="bms-step-group bms-step-2">
                <div className="bms-step-title">
                  <span className="bms-number">2</span>
                  Pets (4 max)
                </div>

                <div className="bms-pet-counters-container">
                  {/* Dog */}
                  <div className={`bms-pet-row ${dogCount > 0 ? 'has-pets' : ''}`}>
                    <div className="bms-pet-label-group">
                      <span className="bms-pet-emoji">🐶</span>
                      <span className="bms-pet-name">Dogs</span>
                    </div>
                    <div className="bms-pet-stepper">
                      <button
                        type="button"
                        disabled={dogCount <= 0}
                        onClick={() => setDogCount((p) => Math.max(0, p - 1))}
                        className="bms-circle-btn"
                        aria-label="Decrease dog count"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="bms-counter-value">{dogCount}</span>
                      <button
                        type="button"
                        disabled={dogCount + catCount + otherCount >= 4}
                        onClick={() => setDogCount((p) => Math.min(4, p + 1))}
                        className="bms-circle-btn"
                        aria-label="Increase dog count"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Cat */}
                  <div className={`bms-pet-row ${catCount > 0 ? 'has-pets' : ''}`}>
                    <div className="bms-pet-label-group">
                      <span className="bms-pet-emoji">🐱</span>
                      <span className="bms-pet-name">Cats</span>
                    </div>
                    <div className="bms-pet-stepper">
                      <button
                        type="button"
                        disabled={catCount <= 0}
                        onClick={() => setCatCount((p) => Math.max(0, p - 1))}
                        className="bms-circle-btn"
                        aria-label="Decrease cat count"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="bms-counter-value">{catCount}</span>
                      <button
                        type="button"
                        disabled={dogCount + catCount + otherCount >= 4}
                        onClick={() => setCatCount((p) => Math.min(4, p + 1))}
                        className="bms-circle-btn"
                        aria-label="Increase cat count"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Other */}
                  <div className={`bms-pet-row ${otherCount > 0 ? 'has-pets' : ''}`}>
                    <div className="bms-pet-label-group">
                      <span className="bms-pet-emoji">🦜</span>
                      <span className="bms-pet-name">Other</span>
                    </div>
                    <div className="bms-pet-stepper">
                      <button
                        type="button"
                        disabled={otherCount <= 0}
                        onClick={() => setOtherCount((p) => Math.max(0, p - 1))}
                        className="bms-circle-btn"
                        aria-label="Decrease other pet count"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="bms-counter-value">{otherCount}</span>
                      <button
                        type="button"
                        disabled={dogCount + catCount + otherCount >= 4}
                        onClick={() => setOtherCount((p) => Math.min(4, p + 1))}
                        className="bms-circle-btn"
                        aria-label="Increase other pet count"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Home Only */}
                  <button
                    type="button"
                    onClick={() => {
                      setDogCount(0);
                      setCatCount(0);
                      setOtherCount(0);
                    }}
                    className={`bms-pet-row bms-home-only-tile ${
                      dogCount === 0 && catCount === 0 && otherCount === 0 ? 'active' : ''
                    }`}
                  >
                    <div className="bms-pet-label-group">
                      <span className="bms-pet-emoji">🏡</span>
                      <span className="bms-pet-name">Home Only</span>
                    </div>
                    <span className="bms-toggle-indicator">
                      {dogCount === 0 && catCount === 0 && otherCount === 0 ? '✓' : ''}
                    </span>
                  </button>
                </div>
              </div>

              {/* 
              TEMPORARILY COMMENTED OUT - DO NOT DELETE:
              Step 3 (Specialized Care) is hidden for now and will be added back later.
            */}
              {/* 
            <div className="bms-step-group bms-step-3">
              <div className="bms-step-title">
                <span className="bms-number">3</span>
                Specialized Care
              </div>
              <div className="bms-care-rows-list">
                <label className={`bms-care-row-card ${hasSeniorPets ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={hasSeniorPets}
                    onChange={(e) => setHasSeniorPets(e.target.checked)}
                    className="bms-checkbox"
                  />
                  <div className="bms-care-info">
                    <span className="bms-care-label">{SPECIALIZED_CARE_OPTIONS.highEnergy.label}</span>
                    <span className="bms-care-desc">
                      {SPECIALIZED_CARE_OPTIONS.highEnergy.description}
                    </span>
                  </div>
                </label>

                <label className={`bms-care-row-card ${hasMedications ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={hasMedications}
                    onChange={(e) => setHasMedications(e.target.checked)}
                    className="bms-checkbox"
                  />
                  <div className="bms-care-info">
                    <span className="bms-care-label">{SPECIALIZED_CARE_OPTIONS.medications.label}</span>
                    <span className="bms-care-desc">
                      {SPECIALIZED_CARE_OPTIONS.medications.description}
                    </span>
                  </div>
                </label>

                <label className={`bms-care-row-card ${largeGarden ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={largeGarden}
                    onChange={(e) => setLargeGarden(e.target.checked)}
                    className="bms-checkbox"
                  />
                  <div className="bms-care-info">
                    <span className="bms-care-label">{SPECIALIZED_CARE_OPTIONS.garden.label}</span>
                    <span className="bms-care-desc">
                      {SPECIALIZED_CARE_OPTIONS.garden.description}
                    </span>
                  </div>
                </label>
              </div>
            </div>
            */}

              {/* STEP 3 (formerly STEP 4): CONTACT DETAILS */}
              <div className="bms-step-group bms-step-4">
                <div className="bms-step-title">
                  <span className="bms-number">3</span>
                  Contact Details
                </div>

                <div className="bms-fields-grid">
                  <div className="bms-field">
                    <label htmlFor="bms-name-input" className="bms-field-label">
                      <User size={12} /> Name
                    </label>
                    <input
                      id="bms-name-input"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g. John Smith"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={150}
                      className="bms-text-input"
                      aria-label="Your full name"
                    />
                  </div>

                  <div className="bms-field">
                    <label htmlFor="bms-email-input" className="bms-field-label">
                      <Mail size={12} /> Email
                    </label>
                    <input
                      id="bms-email-input"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="e.g. john@mail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      maxLength={150}
                      className="bms-text-input"
                      aria-label="Your email address"
                    />
                  </div>

                  <div className="bms-field">
                    <label htmlFor="bms-phone-input" className="bms-field-label">
                      <Phone size={12} /> Phone
                    </label>
                    <input
                      id="bms-phone-input"
                      type="tel"
                      autoComplete="tel"
                      placeholder="e.g. (555) 234-5678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={50}
                      className="bms-text-input"
                      aria-label="Your phone number"
                    />
                  </div>

                  <div className="bms-field">
                    <label htmlFor="bms-location-input" className="bms-field-label">
                      <MapPin size={12} /> Location
                    </label>
                    <input
                      id="bms-location-input"
                      type="text"
                      placeholder="e.g. San Francisco"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      maxLength={150}
                      className="bms-text-input"
                      aria-label="Your location or neighborhood"
                    />
                  </div>

                  <div className="bms-field col-span-2">
                    <label htmlFor="bms-notes-input" className="bms-field-label">
                      <MessageSquare size={12} />
                      Message
                    </label>
                    <textarea
                      id="bms-notes-input"
                      placeholder="Tell me about your trip, pet's routine, or any special needs..."
                      rows={5}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      maxLength={3000}
                      className="bms-textarea"
                      aria-label="Additional notes or details about your sit"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bms-flex-col bms-col-right">
              {/* STEP 5: REVIEW AND SUBMIT */}
              <div className="bms-receipt-card bms-step-5">
                <div className="bms-receipt-header">
                  <div className="bms-step-title bms-review-title">
                    <span>Review & Submit</span>
                  </div>
                  <div className="bms-nights-pill">
                    <span>
                      {duration} {duration === 1 ? 'night' : 'nights'}
                    </span>
                  </div>
                </div>

                {/* Dynamic Dates Badge */}
                <div className="bms-receipt-dates">
                  <div>
                    <span className="bms-date-label">Check-in</span>
                    <span className="bms-date-val">
                      {startDate ? formatHumanDate(startDate) : '---'}
                    </span>
                  </div>
                  <div className="bms-arrow-sep">➔</div>
                  <div>
                    <span className="bms-date-label">Check-out</span>
                    <span className="bms-date-val">
                      {endDate ? formatHumanDate(endDate) : '---'}
                    </span>
                  </div>
                </div>

                {/* Pets Summary Row */}
                <div className="bms-receipt-pets">
                  <div>
                    <span className="bms-pets-label">Selected Pets</span>
                    <span className="bms-pets-val">
                      {dogCount + catCount + otherCount === 0
                        ? 'No pets added'
                        : [
                            dogCount > 0 ? `${dogCount} ${dogCount === 1 ? 'Dog' : 'Dogs'}` : '',
                            catCount > 0 ? `${catCount} ${catCount === 1 ? 'Cat' : 'Cats'}` : '',
                            otherCount > 0
                              ? `${otherCount} ${otherCount === 1 ? 'Other' : 'Others'}`
                              : '',
                          ]
                            .filter(Boolean)
                            .join(', ')}
                    </span>
                  </div>
                </div>

                {/* Line items */}
                <div className="bms-line-items">
                  <div className="bms-line-item">
                    <span className="bms-item-name">
                      Base Rate ({duration} {duration === 1 ? 'night' : 'nights'})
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
                      <span className="bms-item-name">
                        {SPECIALIZED_CARE_OPTIONS.highEnergy.label}
                      </span>
                      <span className="bms-item-price">+${pricing.seniorSurcharge}</span>
                    </div>
                  )}

                  {pricing.medsSurcharge > 0 && (
                    <div className="bms-line-item">
                      <span className="bms-item-name">
                        {SPECIALIZED_CARE_OPTIONS.medications.label}
                      </span>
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
                        onChange={(e) => setIsRepeatClient(e.target.checked)}
                        onClick={(e) => e.stopPropagation()}
                        className="bms-checkbox"
                      />
                      <span>Repeat Client</span>
                    </span>
                    <span
                      className={`bms-item-price bms-repeat-item-price ${isRepeatClient ? 'bms-discount-active' : 'bms-discount-dormant'}`}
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
                      <AlertCircle
                        size={16}
                        className="bms-error-banner-icon"
                        aria-hidden="true"
                      />
                      <div className="bms-error-banner-content">
                        <p className="bms-error-banner-text">{submitError}</p>
                        <p className="bms-error-banner-fallback">
                          You can also email me directly at{' '}
                          <a
                            href="mailto:sitterjourney@gmail.com"
                            className="bms-error-fallback-link"
                          >
                            sitterjourney@gmail.com
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  {/* CTA submit button */}
                  <button
                    type="submit"
                    disabled={isSubmitting || !isFormValid}
                    className={`bms-submit-cta ${!isFormValid ? 'bms-submit-cta-disabled' : ''}`}
                  >
                    {isSubmitting ? (
                      <span>Submitting Request...</span>
                    ) : (
                      <span>Submit Your Booking</span>
                    )}
                  </button>

                  {/* Status note bar under button */}
                  <div className="bms-cta-status-bar">
                    {!name.trim() || !trimmedEmail ? (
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
                      <strong>Estimate only:</strong> Final rates confirmed during our intro call.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Friend & Neighbor Referral Reward Card */}
          <ReferralPerkCard id="bms-form-referral-perk" />

          <PrivacyDisclosure type="booking" align="center" />
        </form>
      )}
        </div>
      </div>
    </section>
  );
}
